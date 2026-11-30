import { env } from '../config/env.js';
import { ChatModel } from '../models/chatModel.js';
import { UserModel } from '../models/userModel.js';
import { ChatbotService, isEmergency, smallTalkReply } from './chatbotService.js';
import { MailService } from './mailService.js';
import { customerOnline, canAccessConversation } from '../sockets/index.js';
import { PHONE_REGEX } from './appointmentService.js';
import { ChatBookingService } from './chatBookingService.js';
import { toMessage, post, broadcastConversation } from './chatMessaging.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/httpError.js';

// Bỏ guest_key (mã bí mật của khách vãng lai) khỏi dữ liệu trả về, parse booking_draft.
const toConversation = ({ guest_key, ...c }) => ({
  ...c,
  booking_draft: typeof c.booking_draft === 'string' ? JSON.parse(c.booking_draft) : c.booking_draft,
});

// Giờ làm việc của nhân viên tư vấn: thứ Hai đến thứ Bảy, 08:00–17:00.
function isWorkingHours(d = new Date()) {
  const minutes = d.getHours() * 60 + d.getMinutes();
  return d.getDay() !== 0 && minutes >= 8 * 60 && minutes < 17 * 60;
}

// Gửi email báo tin nhắn mới tối đa 10 phút một lần cho mỗi hội thoại.
const lastNotified = new Map();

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

  // ---- Lịch sử hội thoại (khách xem của mình; y tá/admin xem tất cả) ----
  // query: status, staffId, keyword, from, to (YYYY-MM-DD), page (từ 1), pageSize (tối đa 100).
  async history(query = {}, { userId } = {}) {
    const STATUSES = ['BOT', 'WAITING_STAFF', 'WITH_STAFF', 'CLOSED'];
    const DATE = /^\d{4}-\d{2}-\d{2}$/;
    if (query.status && !STATUSES.includes(query.status)) throw badRequest('Trạng thái không hợp lệ');
    if ((query.from && !DATE.test(query.from)) || (query.to && !DATE.test(query.to))) throw badRequest('Ngày phải có dạng YYYY-MM-DD');
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(query.pageSize, 10) || 20));
    const { items, total } = await ChatModel.listHistory({
      userId,
      status: query.status,
      staffId: userId ? undefined : Number(query.staffId) || undefined,
      keyword: (query.keyword || '').trim() || undefined,
      from: query.from,
      to: query.to,
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    return { items: items.map(toConversation), page, pageSize, total, totalPages: Math.ceil(total / pageSize) };
  },

  // Chi tiết một hội thoại kèm toàn bộ tin nhắn. userId: khách chỉ xem được hội thoại của mình.
  async detail(conversationId, { userId } = {}) {
    const conv = await ChatModel.findConversation(conversationId);
    if (!conv || (userId && conv.user_id !== userId)) throw notFound('Không tìm thấy hội thoại');
    const messages = (await ChatModel.messages(conv.id, 5000)).map(toMessage);
    return { conversation: toConversation(conv), messages };
  },

  // Lịch sử chat của chính người gọi. Khách vãng lai chưa có mã khách (chưa chat lần nào) thì danh sách rỗng.
  async ownerHistory({ user, guestKey }) {
    if (!user && !guestKey) return [];
    const rows = await ChatModel.listForOwner({ userId: user?.id, guestKey });
    return rows.map((r) => ({ ...r, message_count: Number(r.message_count) }));
  },

  // Khách gửi tin. Ở chế độ BOT thì chatbot trả lời; ở chế độ nhân viên thì chỉ chuyển tin.
  async sendFromCustomer(conv, user, content) {
    const text = (content || '').trim();
    if (!text) throw badRequest('Tin nhắn trống');
    if (text.length > 2000) throw badRequest('Tin nhắn quá dài');
    if (conv.status === 'CLOSED') throw badRequest('Hội thoại đã kết thúc');

    const userMsg = await post(conv.id, 'USER', text, { senderId: user?.id });
    if (conv.status === 'BOT') await ChatService.botReply(conv, user, text);
    // Trả luôn tin của khách và câu trả lời (kèm thẻ đặt lịch nếu có) để giao diện không phải gọi thêm request tải lại
    return {
      conversation: await ChatModel.findConversation(conv.id),
      messages: (await ChatModel.messagesAfter(conv.id, userMsg.id - 1)).map(toMessage),
    };
  },

  async botReply(conv, user, text) {
    if (isEmergency(text)) {
      await post(conv.id, 'BOT', `Đây có thể là tình huống khẩn cấp. Vui lòng gọi ngay hotline ${env.clinicHotline}. Mình đang chuyển bạn sang nhân viên.`);
      return ChatService.handover(conv.id, 'Dấu hiệu cấp cứu');
    }

    // Chào hỏi, cảm ơn, tạm biệt: trả lời ngay, không chờ Gemini
    const quick = smallTalkReply(text);
    if (quick) return post(conv.id, 'BOT', quick);

    // Đang đặt lịch dở: gửi kèm mô tả bản nháp để Gemini hiểu các câu như "đổi sang 3h chiều", "thêm cắt móng".
    const fresh = await ChatModel.findConversation(conv.id);
    const draft = user?.role === 'CUSTOMER' ? ChatBookingService.readDraft(fresh) : null;
    let result;
    try {
      result = await ChatbotService.answer(text, await ChatModel.messages(conv.id, 12), {
        user,
        bookingDraft: draft ? await ChatBookingService.describeDraft(fresh) : null,
      });
    } catch (err) {
      console.error('[chatbot]', err.message);
      // Không tự chuyển nhân viên (ngoài giờ khách sẽ bị kẹt ở trạng thái chờ) và không đoán câu bằng quy tắc:
      // hội thoại vẫn ở chế độ bot, khách thử lại sau, dùng nút "Đặt lịch" hoặc tự bấm "Gặp nhân viên tư vấn".
      const tips = [
        'Trợ lý AI đang bận, bạn thử hỏi lại sau ít phút nhé.',
        draft ? 'Lịch bạn đang đặt dở vẫn được giữ, bạn tiếp tục chọn ở thẻ phía trên.' : null,
        !draft && user?.role === 'CUSTOMER' ? 'Bạn vẫn có thể bấm "Đặt lịch" bên dưới để đặt lịch.' : null,
        !user || user.role === 'CUSTOMER' ? `Nếu cần gấp, bạn gọi hotline ${env.clinicHotline}.` : null,
      ];
      return post(conv.id, 'BOT', tips.filter(Boolean).join(' '), { meta: { botUnavailable: true } });
    }

    // Đặt lịch: server điều khiển từng bước (chatBookingService), Gemini chỉ cung cấp thông tin rút từ câu chữ.
    if (result.type === 'booking') return ChatBookingService.handleIntent(conv, user, result.booking);
    // Hủy lịch đã đặt: hiện thẻ để khách bấm xác nhận.
    if (result.type === 'cancel') return ChatBookingService.handleCancelIntent(conv, user, result.cancel);

    if (result.type === 'handover') {
      await post(conv.id, 'BOT', result.text || 'Câu hỏi này cần nhân viên tư vấn hỗ trợ, mình đang chuyển bạn sang nhân viên nhé.');
      return ChatService.handover(conv.id, result.reason);
    }

    return post(conv.id, 'BOT', result.text, { meta: result.serviceIds.length ? { serviceIds: result.serviceIds } : undefined });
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

  // Khách bấm nút trên thẻ đặt lịch trong khung chat (chọn giờ, bác sĩ, thanh toán, xác nhận...).
  bookingAction: (conv, user, body) => ChatBookingService.handleAction(conv, user, body),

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
