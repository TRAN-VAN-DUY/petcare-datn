import { ChatModel } from '../models/chatModel.js';
import { emitToConversation, emitToStaff } from '../sockets/index.js';

// Dùng chung cho chatService và chatBookingService.
export const toMessage = (m) => ({ ...m, meta: typeof m.meta === 'string' ? JSON.parse(m.meta) : m.meta });

// Lưu tin nhắn và đẩy qua socket cho khách và nhân viên.
export async function post(conversationId, senderType, content, { senderId, meta } = {}) {
  const msg = toMessage(await ChatModel.addMessage({ conversationId, senderType, senderId, content, meta }));
  emitToConversation(conversationId, 'chat:message', msg);
  emitToStaff('chat:message', msg);
  return msg;
}

export async function broadcastConversation(id) {
  const conv = await ChatModel.findConversation(id);
  emitToConversation(id, 'chat:conversation', conv);
  emitToStaff('chat:conversation', conv);
  return conv;
}
