import { env } from '../config/env.js';
import { ChatModel } from '../models/chatModel.js';
import { ChatbotService, isEmergency, smallTalkReply } from './chatbotService.js';
import { canAccessConversation } from '../sockets/index.js';
import { ChatBookingService } from './chatBookingService.js';
import { toMessage, post, broadcastConversation } from './chatMessaging.js';
import { badRequest, forbidden, notFound } from '../utils/httpError.js';

// Bỏ guest_key (mã bí mật của khách vãng lai) khỏi dữ liệu trả về, parse booking_draft.
const toConversation = ({ guest_key, ...c }) => ({
  ...c,
  booking_draft: typeof c.booking_draft === 'string' ? JSON.parse(c.booking_draft) : c.booking_draft,
});

export const ChatService = {
  async getOrCreate({ user, guestKey }) {
    const open = user ? await ChatModel.findOpenForUser(user.id) : await ChatModel.findOpenForGuest(guestKey);
    return open || ChatModel.createConversation({ userId: user?.id, guestKey });
  },

  // Hội thoại phải thuộc về người gọi (tài khoản đăng nhập hoặc mã khách vãng lai).
  async loadOwnConversation(conversationId, { user, guestKey }) {
    const conv = await ChatModel.findConversation(conversationId);
    if (!canAccessConversation(conv, { user, guestKey })) throw forbidden();
    return conv;
  },

  messages: async (conversationId) => (await ChatModel.messages(conversationId)).map(toMessage),

  // ---- Lịch sử hội thoại của khách (trang tài khoản) ----
  // query: status, keyword, from, to (YYYY-MM-DD), page (từ 1), pageSize (tối đa 100).
  async history(query = {}, { userId } = {}) {
    const STATUSES = ['BOT', 'CLOSED'];
    const DATE = /^\d{4}-\d{2}-\d{2}$/;
    if (query.status && !STATUSES.includes(query.status)) throw badRequest('Trạng thái không hợp lệ');
    if ((query.from && !DATE.test(query.from)) || (query.to && !DATE.test(query.to))) throw badRequest('Ngày phải có dạng YYYY-MM-DD');
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(query.pageSize, 10) || 20));
    const { items, total } = await ChatModel.listHistory({
      userId,
      status: query.status,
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

  // Khách gửi tin, chatbot trả lời.
  async sendFromCustomer(conv, user, content) {
    const text = (content || '').trim();
    if (!text) throw badRequest('Tin nhắn trống');
    if (text.length > 2000) throw badRequest('Tin nhắn quá dài');
    if (conv.status === 'CLOSED') throw badRequest('Hội thoại đã kết thúc');

    const userMsg = await post(conv.id, 'USER', text, { senderId: user?.id });
    await ChatService.botReply(conv, user, text);
    // Trả luôn tin của khách và câu trả lời (kèm thẻ đặt lịch nếu có) để giao diện không phải gọi thêm request tải lại
    return {
      conversation: await ChatModel.findConversation(conv.id),
      messages: (await ChatModel.messagesAfter(conv.id, userMsg.id - 1)).map(toMessage),
    };
  },

  async botReply(conv, user, text) {
    if (isEmergency(text)) {
      return post(conv.id, 'BOT', `Đây có thể là tình huống khẩn cấp. Vui lòng gọi ngay hotline ${env.clinicHotline} hoặc đưa bé cưng tới phòng khám.`);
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
      // Không đoán câu bằng quy tắc: khách thử lại sau, dùng nút "Đặt lịch" hoặc gọi hotline.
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
    // Hủy lịch đã đặt: khớp đúng một lịch thì hủy ngay, nhiều lịch thì liệt kê để khách chọn.
    if (result.type === 'cancel') return ChatBookingService.handleCancelIntent(conv, user, result.cancel);

    return post(conv.id, 'BOT', result.text, { meta: result.serviceIds.length ? { serviceIds: result.serviceIds } : undefined });
  },

  // Khách bấm nút trên thẻ đặt lịch trong khung chat (chọn giờ, bác sĩ, thanh toán, xác nhận...).
  bookingAction: (conv, user, body) => ChatBookingService.handleAction(conv, user, body),

  async closeByCustomer(conv) {
    if (conv.status === 'CLOSED') return conv;
    await ChatModel.update(conv.id, { status: 'CLOSED', closed_at: new Date() });
    await post(conv.id, 'SYSTEM', 'Hội thoại đã kết thúc.');
    return broadcastConversation(conv.id);
  },
};
