import { http, guestKeyStore } from "./http-client";
import type { ChatBookingAction, ChatBookingResult, Conversation, Message } from "@/FE/types";

export type ChatData = {
  conversation: Conversation;
  messages: Message[];
  guestKey?: string | null;
};

/** Gửi tin có thể trả cả hội thoại kèm tin mới, hoặc chỉ một tin */
export type SendMessageResult = { conversation?: Conversation; messages?: Message[] } | Message;

/** Một cuộc trò chuyện trong lịch sử chat (GET /chat/conversations) */
export type ChatHistoryItem = {
  id: number;
  status: Conversation["status"];
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  /** Câu đầu tiên khách gõ, dùng làm tiêu đề */
  title: string | null;
  last_message: string | null;
  message_count: number;
};

export type GuestContact = { guestName: string; guestPhone: string };

/** Khách vãng lai gửi kèm mã khách để backend nhận ra hội thoại cũ */
function guestHeaders(): Record<string, string> | undefined {
  const key = guestKeyStore.get();
  return key ? { "X-Guest-Key": key } : undefined;
}

/** Khung chat tư vấn (/chat/*), dùng cho cả khách vãng lai và tài khoản đã đăng nhập */
export const chatService = {
  /** Lấy hội thoại đang mở (hoặc tạo mới) kèm toàn bộ tin nhắn; lưu mã khách vãng lai nếu có */
  openConversation: async () => {
    const data = await http.post<ChatData>("/chat/conversations", {}, guestHeaders());
    if (data.guestKey) guestKeyStore.set(data.guestKey);
    return data;
  },
  sendMessage: (conversationId: number, content: string) =>
    http.post<SendMessageResult>(
      `/chat/conversations/${conversationId}/messages`,
      { content },
      guestHeaders(),
    ),
  requestStaff: (conversationId: number, guest?: GuestContact) =>
    http.post<Conversation | null>(
      `/chat/conversations/${conversationId}/request-staff`,
      guest ?? {},
      guestHeaders(),
    ),
  /** Khách bấm nút trên thẻ đặt lịch của chatbot; trả các tin mới (thẻ bước tiếp theo) */
  bookingAction: (conversationId: number, body: ChatBookingAction) =>
    http.post<ChatBookingResult>(
      `/chat/conversations/${conversationId}/actions`,
      body,
      guestHeaders(),
    ),
  /** Lịch sử chat của chính người dùng (tài khoản hoặc khách vãng lai trên trình duyệt này), mới nhất trước */
  history: () => http.get<ChatHistoryItem[]>("/chat/conversations", undefined, guestHeaders()),
  /** Xem lại tin nhắn của một cuộc trò chuyện cũ */
  conversationMessages: (conversationId: number) =>
    http.get<ChatData>(`/chat/conversations/${conversationId}/messages`, undefined, guestHeaders()),
  close: (conversationId: number) =>
    http.post(`/chat/conversations/${conversationId}/close`, {}, guestHeaders()),
};
