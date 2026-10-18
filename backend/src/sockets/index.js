import { Server } from 'socket.io';
import { parseCookie } from 'cookie';
import { env } from '../config/env.js';
import { AuthService } from '../services/authService.js';
import { ChatModel } from '../models/chatModel.js';
import { SESSION_COOKIE } from '../middlewares/auth.js';

export const GUEST_COOKIE = 'chatGuestKey';
const STAFF_ROLES = ['NURSE', 'ADMIN'];

let io = null;

// Người dùng/khách có quyền xem hội thoại này không.
export function canAccessConversation(conv, { user, guestKey }) {
  if (!conv) return false;
  if (user && STAFF_ROLES.includes(user.role)) return true;
  if (user) return conv.user_id === user.id;
  return !conv.user_id && conv.guest_key === guestKey;
}

export function initSocket(httpServer) {
  io = new Server(httpServer, { cors: { origin: env.corsOrigins, credentials: true } });

  // Xác định người kết nối bằng cookie phiên (hoặc mã khách vãng lai).
  // Frontend khác tên miền gửi qua io(url, { auth: { token, guestKey } }).
  io.use(async (socket, next) => {
    const cookies = parseCookie(socket.handshake.headers.cookie || '');
    const auth = socket.handshake.auth || {};
    socket.data.guestKey = auth.guestKey || cookies[GUEST_COOKIE] || null;
    socket.data.user = null;
    const token = auth.token || cookies[SESSION_COOKIE];
    if (token) {
      try {
        socket.data.user = await AuthService.checkLogin(token);
      } catch {
        socket.data.user = null;
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    const { user } = socket.data;
    if (user && STAFF_ROLES.includes(user.role)) socket.join('staff');
    // Phòng riêng của từng tài khoản: nhận thông báo (chuông).
    if (user) socket.join(`user:${user.id}`);

    socket.on('conversation:join', async (conversationId, ack) => {
      const conv = await ChatModel.findConversation(Number(conversationId));
      if (!canAccessConversation(conv, socket.data)) return ack?.({ ok: false });
      socket.join(`conv:${conv.id}`);
      ack?.({ ok: true });
    });

    socket.on('conversation:leave', (conversationId) => socket.leave(`conv:${conversationId}`));
  });
  return io;
}

export const emitToConversation = (conversationId, event, payload) => io?.to(`conv:${conversationId}`).emit(event, payload);
export const emitToStaff = (event, payload) => io?.to('staff').emit(event, payload);
export const emitToUser = (userId, event, payload) => io?.to(`user:${userId}`).emit(event, payload);

// Khách có đang mở khung chat không (có socket không phải nhân viên trong phòng hội thoại).
export async function customerOnline(conversationId) {
  if (!io) return false;
  const sockets = await io.in(`conv:${conversationId}`).fetchSockets();
  return sockets.some((s) => !s.data.user || !STAFF_ROLES.includes(s.data.user.role));
}
