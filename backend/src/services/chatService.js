import { env } from '../config/env.js';
import { ChatModel } from '../models/chatModel.js';
import { UserModel } from '../models/userModel.js';
import { AppointmentModel } from '../models/appointmentModel.js';
import { ChatbotService, isEmergency } from './chatbotService.js';
import { MailService } from './mailService.js';
import { emitToConversation, emitToStaff, customerOnline, canAccessConversation } from '../sockets/index.js';
import { PHONE_REGEX } from './appointmentService.js';
import { badRequest, conflict, forbidden } from '../utils/httpError.js';

const toMessage = (m) => ({ ...m, meta: typeof m.meta === 'string' ? JSON.parse(m.meta) : m.meta });

async function post(conversationId, senderType, content, { senderId, meta } = {}) {
  const msg = toMessage(await ChatModel.addMessage({ conversationId, senderType, senderId, content, meta }));
  emitToConversation(conversationId, 'chat:message', msg);
  emitToStaff('chat:message', msg);
  return msg;
}

async function broadcastConversation(id) {
  const conv = await ChatModel.findConversation(id);
  emitToConversation(id, 'chat:conversation', conv);
  emitToStaff('chat:conversation', conv);
  return conv;
}

// Giờ làm việc của nhân viên tư vấn: thứ Hai đến thứ Bảy, 08:00–17:00.
function isWorkingHours(d = new Date()) {
  const minutes = d.getHours() * 60 + d.getMinutes();
  return d.getDay() !== 0 && minutes >= 8 * 60 && minutes < 17 * 60;
}

// Gửi email báo tin nhắn mới tối đa 10 phút một lần cho mỗi hội thoại.
const lastNotified = new Map();

// Lịch hẹn sắp tới của khách: trả lời trực tiếp từ DB, không gửi dữ liệu cá nhân cho Gemini.
async function personalAnswer(user) {
  const appts = (await AppointmentModel.list({ userId: user.id, limit: 20 })).filter(
    (a) => ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS'].includes(a.status),
  );
  if (!appts.length) return 'Bạn chưa có lịch hẹn nào sắp tới. Bạn có thể đặt lịch ở trang Dịch vụ.';
  const lines = appts.map(
    (a) => `• #${a.id} – ${a.pet_name}, ${a.start_at.slice(0, 16)}, BS ${a.doctor_name}, ${a.payment_status === 'PAID' ? 'đã thanh toán' : 'chưa thanh toán'}`,
  );
  return `Lịch hẹn sắp tới của bạn:\n${lines.join('\n')}\nXem chi tiết ở mục Lịch hẹn của tôi.`;
}

export const ChatService = {
  async getOrCreate({ user, guestKey }) {
    const open = user ? await ChatModel.findOpenForUser(user.id) : await ChatModel.findOpenForGuest(guestKey);
    return open || ChatModel.createConversation({ userId: user?.id, guestKey });
  },

  // Hội thoại phải thuộc về người gọi (tài khoản đăng nhập hoặc mã khách vãng lai); nhân viên xem được mọi hội thoại.
  async loadOwnConversation(conversationId, { user, guestKey }) {
    const conv = await ChatModel.findConversation(conversationId);
    if (!canAccessConversation(conv, { user, guestKey })) throw forbidden();
    return conv;
  },

  messages: async (conversationId) => (await ChatModel.messages(conversationId)).map(toMessage),

  // Khách gửi tin. Ở chế độ BOT thì chatbot trả lời; ở chế độ nhân viên thì chỉ chuyển tin.
  async sendFromCustomer(conv, user, content) {
    const text = (content || '').trim();
    if (!text) throw badRequest('Tin nhắn trống');
    if (text.length > 2000) throw badRequest('Tin nhắn quá dài');
    if (conv.status === 'CLOSED') throw badRequest('Hội thoại đã kết thúc');

    const userMsg = await post(conv.id, 'USER', text, { senderId: user?.id });
    if (conv.status === 'BOT') await ChatService.botReply(conv, user, text);
    return userMsg;
  },

  async botReply(conv, user, text) {
    if (isEmergency(text)) {
      await post(conv.id, 'BOT', `Đây có thể là tình huống khẩn cấp. Vui lòng gọi ngay hotline ${env.clinicHotline}. Mình đang chuyển bạn sang nhân viên.`);
      return ChatService.handover(conv.id, 'Dấu hiệu cấp cứu');
    }

    let result;
    try {
      result = await ChatbotService.answer(text, await ChatModel.messages(conv.id, 12));
    } catch (err) {
      console.error('[chatbot]', err.message);
      await post(conv.id, 'SYSTEM', 'Chatbot tạm thời không phản hồi được. Mình đang chuyển bạn sang nhân viên tư vấn.');
      return ChatService.handover(conv.id, 'Chatbot lỗi hoặc phản hồi chậm');
    }

    if (result.intent === 'PERSONAL' && !result.needHuman) {
      if (!user) {
        return post(conv.id, 'BOT', 'Để xem lịch hẹn hoặc hồ sơ của bạn, vui lòng đăng nhập rồi hỏi lại nhé.', {
          meta: { requireLogin: true },
        });
      }
      return post(conv.id, 'BOT', await personalAnswer(user));
    }

    await post(conv.id, 'BOT', result.answer, { meta: { serviceIds: result.serviceIds } });

    if (result.needHuman) return ChatService.handover(conv.id, result.reason || 'Cần tư vấn chuyên sâu');
    if (!result.found) {
      const fails = conv.bot_fail_count + 1;
      await ChatModel.update(conv.id, { bot_fail_count: fails });
      if (fails >= 2) return ChatService.handover(conv.id, 'Chatbot không tìm thấy thông tin hai lần liên tiếp');
    } else if (conv.bot_fail_count) {
      await ChatModel.update(conv.id, { bot_fail_count: 0 });
    }
    return null;
  },

  // Chuyển sang nhân viên. Khách vãng lai cần để lại tên và số điện thoại (hỏi ở giao diện).
  async handover(conversationId, reason) {
    const conv = await ChatModel.findConversation(conversationId);
    if (conv.status !== 'BOT') return conv;
    await ChatModel.update(conversationId, {
      status: 'WAITING_STAFF',
      handover_reason: reason.slice(0, 255),
      waiting_since: new Date(),
      bot_fail_count: 0,
    });
    await post(conversationId, 'SYSTEM', 'Đang kết nối nhân viên tư vấn, bạn vui lòng chờ trong giây lát.');

    if (!isWorkingHours()) {
      await post(conversationId, 'SYSTEM', 'Hiện ngoài giờ làm việc. Nhân viên sẽ phản hồi sớm nhất trong giờ làm việc (thứ Hai – thứ Bảy, 08:00–17:00).');
    } else {
      setTimeout(async () => {
        const c = await ChatModel.findConversation(conversationId);
        if (c?.status === 'WAITING_STAFF') {
          await post(conversationId, 'SYSTEM', 'Hiện các nhân viên đang bận. Nhân viên sẽ phản hồi bạn sớm nhất có thể, tin nhắn vẫn được lưu lại.');
        }
      }, env.chatStaffWaitMs).unref();
    }
    return broadcastConversation(conversationId);
  },

  // Khách bấm "Gặp nhân viên tư vấn".
  async requestStaff(conv, user, { guestName, guestPhone } = {}) {
    if (!user) {
      const name = (guestName || conv.guest_name || '').trim();
      const phone = (guestPhone || conv.guest_phone || '').trim();
      if (!name || !phone) throw badRequest('Vui lòng nhập họ tên và số điện thoại');
      if (!PHONE_REGEX.test(phone)) throw badRequest('Số điện thoại không đúng định dạng');
      await ChatModel.update(conv.id, { guest_name: name.slice(0, 150), guest_phone: phone });
    }
    if (conv.status !== 'BOT') return broadcastConversation(conv.id);
    return ChatService.handover(conv.id, 'Khách yêu cầu gặp nhân viên');
  },

  async closeByCustomer(conv) {
    if (conv.status === 'CLOSED') return conv;
    await ChatModel.update(conv.id, { status: 'CLOSED', closed_at: new Date() });
    await post(conv.id, 'SYSTEM', 'Hội thoại đã kết thúc.');
    return broadcastConversation(conv.id);
  },

  // ---- Phía nhân viên ----
  listForStaff: (status) => ChatModel.listForStaff({ status }),

  async claim(conversationId, staff) {
    if (!(await ChatModel.claim(conversationId, staff.id))) throw conflict('Hội thoại đã có người nhận hoặc không còn chờ');
    await post(conversationId, 'SYSTEM', `Nhân viên ${staff.full_name} đã tham gia hội thoại.`);
    return broadcastConversation(conversationId);
  },

  async sendFromStaff(conversationId, staff, content) {
    const text = (content || '').trim();
    if (!text) throw badRequest('Tin nhắn trống');
    const conv = await ChatModel.findConversation(conversationId);
    if (conv?.status !== 'WITH_STAFF' || conv.assigned_staff_id !== staff.id) throw forbidden('Bạn chưa nhận hội thoại này');
    const msg = await post(conversationId, 'STAFF', text, { senderId: staff.id, meta: { staffName: staff.full_name } });

    // Khách đã đăng nhập nhưng không mở khung chat: gửi email báo tin nhắn mới.
    if (conv.user_id && !(await customerOnline(conversationId))) {
      const last = lastNotified.get(conversationId) || 0;
      if (Date.now() - last > 10 * 60 * 1000) {
        lastNotified.set(conversationId, Date.now());
        const customer = await UserModel.findById(conv.user_id);
        MailService.newChatMessage(customer.email, customer.full_name);
      }
    }
    return msg;
  },

  async closeByStaff(conversationId, staff) {
    const conv = await ChatModel.findConversation(conversationId);
    if (conv?.assigned_staff_id !== staff.id && staff.role !== 'ADMIN') throw forbidden('Bạn chưa nhận hội thoại này');
    await ChatModel.update(conversationId, { status: 'CLOSED', closed_at: new Date() });
    await post(conversationId, 'SYSTEM', 'Nhân viên đã kết thúc hội thoại. Cảm ơn bạn!');
    return broadcastConversation(conversationId);
  },

  async returnToBot(conversationId, staff) {
    const conv = await ChatModel.findConversation(conversationId);
    if (conv?.assigned_staff_id !== staff.id && staff.role !== 'ADMIN') throw forbidden('Bạn chưa nhận hội thoại này');
    await ChatModel.update(conversationId, { status: 'BOT', assigned_staff_id: null, bot_fail_count: 0, waiting_since: null });
    await post(conversationId, 'SYSTEM', 'Hội thoại đã được chuyển lại cho chatbot. Bạn có thể tiếp tục đặt câu hỏi.');
    return broadcastConversation(conversationId);
  },
};
