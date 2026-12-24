import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/FE/hooks/useAuth";
import { customerKeys } from "@/FE/hooks/queries/use-customer";
import { doctorKeys } from "@/FE/hooks/queries/use-doctor";
import { staffKeys } from "@/FE/hooks/queries/use-staff";
import { getSocket, joinConversation, refreshSocketIdentity } from "@/FE/services/socket-client";
import type { Conversation, Message, Notification } from "@/FE/types";

/**
 * Khung chat: vào phòng conv:<id> để tin nhắn mới (tin bot, thẻ đặt lịch, thanh toán xong)
 * và trạng thái hội thoại (đã đóng) được backend đẩy về ngay (backend/src/services/chatMessaging.js).
 * Hai hàm gọi lại nên ổn định (useCallback / setState) để không vào lại phòng sau mỗi lần render.
 */
export function useChatRealtime(
  conversationId: number | undefined,
  onMessage: (m: Message) => void,
  onConversation: (c: Conversation) => void,
) {
  useEffect(() => {
    if (!conversationId) return;
    const socket = getSocket();
    const handleMessage = (m: Message) => {
      if (m.conversation_id === conversationId) onMessage(m);
    };
    const handleConversation = (c: Conversation) => {
      if (c.id === conversationId) onConversation(c);
    };
    socket.on("chat:message", handleMessage);
    socket.on("chat:conversation", handleConversation);
    const leave = joinConversation(conversationId);
    return () => {
      socket.off("chat:message", handleMessage);
      socket.off("chat:conversation", handleConversation);
      leave();
    };
  }, [conversationId, onMessage, onConversation]);
}

/**
 * Nhận thông báo thời gian thực qua Socket.IO (gắn một lần ở __root, trong AuthProvider).
 * Backend gửi "notification:new" vào phòng user:<id> ngay khi lưu thông báo
 * (backend/src/services/notificationService.js, hàm notify). Ở đây:
 * - hiện toast tiêu đề thông báo;
 * - làm mới chuông (khách, bác sĩ, y tá) và danh sách lịch hẹn vì thông báo thường đi kèm
 *   lịch hẹn vừa đặt, đổi, hủy hoặc thanh toán. Chỉ truy vấn đang hiện trên màn hình mới tải lại.
 */
export function useRealtime() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  // Đăng nhập, đăng xuất hoặc đổi tài khoản: kết nối lại với token mới để vào đúng phòng
  useEffect(() => {
    refreshSocketIdentity();
  }, [userId]);

  useEffect(() => {
    const socket = getSocket();
    const onNotification = (n: Notification) => {
      toast.info(n.title, { description: n.body });
      const keys = [
        customerKeys.allNotifications,
        customerKeys.allAppointments,
        doctorKeys.notifications,
        doctorKeys.appointments,
        staffKeys.notifications,
        staffKeys.appointments,
      ];
      for (const queryKey of keys) void queryClient.invalidateQueries({ queryKey });
    };
    socket.on("notification:new", onNotification);
    return () => {
      socket.off("notification:new", onNotification);
    };
  }, [queryClient]);
}
