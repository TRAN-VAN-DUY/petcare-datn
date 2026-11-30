import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { ChatService } from '../services/chatService.js';
import { GUEST_COOKIE } from '../sockets/index.js';
import { ok } from '../utils/response.js';

export const GUEST_HEADER = 'x-guest-key';
const GUEST_KEY_REGEX = /^[0-9a-f-]{36}$/i;
// Mã khách vãng lai từ header X-Guest-Key (frontend khác tên miền tự lưu mã) hoặc cookie chatGuestKey.
const guestKeyFromRequest = (req) => {
  const h = req.get(GUEST_HEADER);
  return h && GUEST_KEY_REGEX.test(h) ? h : req.cookies?.[GUEST_COOKIE] || null;
};

// Khách vãng lai được nhận diện bằng mã khách để giữ hội thoại khi tải lại trang.
function guestKeyOf(req, res) {
  let key = guestKeyFromRequest(req);
  if (!key) {
    key = crypto.randomUUID();
    res.cookie(GUEST_COOKIE, key, {
      httpOnly: true,
      path: '/',
      sameSite: env.cookieSameSite.toLowerCase(),
      secure: env.cookieSecure,
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
  }
  return key;
}

// Hội thoại trong đường dẫn phải thuộc về người gọi (kiểm tra ở ChatService).
const loadOwnConversation = (req) =>
  ChatService.loadOwnConversation(Number(req.params.id), { user: req.user, guestKey: guestKeyFromRequest(req) });

export const ChatController = {
  // POST /api/chat/conversations: lấy hội thoại đang mở hoặc tạo mới
  async open(req, res) {
    const guestKey = req.user ? null : guestKeyOf(req, res);
    const conv = await ChatService.getOrCreate({ user: req.user, guestKey });
    // guestKey: frontend khác tên miền lưu lại và gửi kèm header X-Guest-Key ở các lần gọi sau.
    ok(res, { conversation: conv, messages: await ChatService.messages(conv.id), guestKey });
  },

  // GET /api/chat/conversations: lịch sử chat của chính người gọi (tài khoản hoặc mã khách vãng lai)
  history: async (req, res) =>
    ok(res, await ChatService.ownerHistory({ user: req.user, guestKey: req.user ? null : guestKeyFromRequest(req) })),

  // GET /api/chat/conversations/:id/messages: xem lại tin nhắn của một cuộc trò chuyện (phải thuộc về người gọi)
  async conversationMessages(req, res) {
    const conv = await loadOwnConversation(req);
    ok(res, { conversation: conv, messages: await ChatService.messages(conv.id) });
  },

  async send(req, res) {
    const conv = await loadOwnConversation(req);
    ok(res, await ChatService.sendFromCustomer(conv, req.user, req.body.content));
  },

  // POST /api/chat/conversations/:id/actions  body: { action, ...giá trị }  → khách bấm nút trên thẻ đặt lịch
  async bookingAction(req, res) {
    const conv = await loadOwnConversation(req);
    ok(res, await ChatService.bookingAction(conv, req.user, req.body || {}));
  },

  async requestStaff(req, res) {
    const conv = await loadOwnConversation(req);
    ok(res, await ChatService.requestStaff(conv, req.user, req.body), 'Đang kết nối nhân viên');
  },

  async close(req, res) {
    const conv = await loadOwnConversation(req);
    ok(res, await ChatService.closeByCustomer(conv));
  },
};
