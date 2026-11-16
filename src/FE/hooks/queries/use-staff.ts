import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  staffService,
  type StaffChatAction,
  type StaffConversation,
  type StaffProfileInput,
} from "@/FE/services/staff.service";
import type { AppointmentRow, ConversationStatus } from "@/FE/types";

export type { StaffConversation, StaffChatAction };

// Hook dữ liệu của cổng y tá. Toast và điều hướng do component tự xử lý qua callback.

/** Khoá cache của cổng y tá */
export const staffKeys = {
  profile: ["staff", "profile"] as const,
  notifications: ["staff", "notifications"] as const,
  appointments: ["staff-appointments"] as const,
  appointment: (id: number) => ["staff", "appointment", id] as const,
  week: (weekStart: string) => ["staff-week", weekStart] as const,
  weekAppointmentsAll: ["staff-week-appointments"] as const,
  weekAppointments: (weekStart: string) => ["staff-week-appointments", weekStart] as const,
  records: (keyword: string, doctor: string, payment: string) =>
    ["staff-records", keyword, doctor, payment] as const,
  chatsAll: ["staff", "chats"] as const,
  chats: (status: ConversationStatus) => ["staff", "chats", status] as const,
  chatMessages: (id: number | undefined) => ["staff", "chat-messages", id] as const,
};

/* ---------- Đọc ---------- */

/** Mọi lịch hẹn của phòng khám */
export function useStaffAppointments(enabled: boolean) {
  return useQuery({
    queryKey: staffKeys.appointments,
    enabled,
    queryFn: () => staffService.appointments(),
  });
}

/** Thông báo của y tá, tự làm mới mỗi 30 giây (chuông vẫn có thông báo khi y tá vừa đăng nhập lại) */
export function useStaffNotifications(enabled = true) {
  return useQuery({
    queryKey: staffKeys.notifications,
    enabled,
    queryFn: staffService.notifications,
    refetchInterval: 30_000,
  });
}

/** Đánh dấu một thông báo đã đọc, làm mới danh sách */
export function useMarkStaffNotificationReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => staffService.markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: staffKeys.notifications }),
  });
}

/** Đánh dấu tất cả thông báo đã đọc, làm mới danh sách */
export function useMarkAllStaffNotificationsReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => staffService.markAllNotificationsRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: staffKeys.notifications }),
  });
}

/** Thông tin cá nhân của y tá đang đăng nhập */
export function useStaffProfile(enabled = true) {
  return useQuery({
    queryKey: staffKeys.profile,
    enabled,
    queryFn: staffService.profile,
  });
}

/** Lưu thông tin cá nhân; xong thì làm mới hồ sơ */
export function useUpdateStaffProfileMutation(callbacks: Callbacks<StaffProfileInput> = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: staffService.updateProfile,
    onSuccess: async (_data, input) => {
      await queryClient.invalidateQueries({ queryKey: staffKeys.profile });
      await callbacks.onSuccess?.(_data, input);
    },
    onError: (error) => callbacks.onError?.(error),
  });
}

/** Chi tiết một lịch hẹn. refetchInterval để hỏi lại trạng thái thanh toán khi đang hiện mã QR */
export function useStaffAppointment(id: number | null, refetchInterval: number | false = false) {
  return useQuery({
    queryKey: staffKeys.appointment(id ?? 0),
    enabled: id !== null,
    refetchInterval,
    queryFn: () => staffService.appointment(id!),
  });
}

/** Lịch làm việc của mọi bác sĩ trong tuần bắt đầu từ weekStart */
export function useStaffWeek(weekStart: string, enabled: boolean) {
  return useQuery({
    queryKey: staffKeys.week(weekStart),
    enabled,
    queryFn: () => staffService.doctorSchedules(weekStart),
  });
}

/** Lịch hẹn trong một tuần, để vẽ thời khoá biểu */
export function useStaffWeekAppointments(weekStart: string, weekEnd: string, enabled: boolean) {
  return useQuery({
    queryKey: staffKeys.weekAppointments(weekStart),
    enabled,
    queryFn: () => staffService.appointments({ from: weekStart, to: weekEnd }),
  });
}

/** Hồ sơ bệnh án; doctor, payment là "all" khi không lọc */
export function useStaffRecords(
  filters: { keyword: string; doctor: string; payment: string },
  enabled: boolean,
) {
  const keyword = filters.keyword.trim();
  return useQuery({
    queryKey: staffKeys.records(keyword, filters.doctor, filters.payment),
    enabled,
    queryFn: () =>
      staffService.records({
        keyword: keyword || undefined,
        doctorId: filters.doctor === "all" ? undefined : filters.doctor,
        paymentStatus: filters.payment === "all" ? undefined : filters.payment,
      }),
  });
}

/** Hội thoại theo trạng thái; không dùng Socket.IO nên gọi lại mỗi 5 giây */
export function useStaffChats(status: ConversationStatus) {
  return useQuery({
    queryKey: staffKeys.chats(status),
    queryFn: () => staffService.chats(status),
    refetchInterval: 5000,
  });
}

/** Tin nhắn của hội thoại đang mở; hội thoại đã đóng thì thôi gọi lại */
export function useStaffChatMessages(conversation: StaffConversation | null) {
  return useQuery({
    queryKey: staffKeys.chatMessages(conversation?.id),
    queryFn: () => staffService.chatMessages(conversation!.id),
    enabled: !!conversation,
    refetchInterval: conversation?.status === "CLOSED" ? false : 5000,
  });
}

/* ---------- Ghi ---------- */

type Callbacks<TVars, TData = unknown> = {
  onSuccess?: (data: TData, variables: TVars) => void;
  onError?: (error: Error) => void;
};

/** Check-in cho lịch hẹn, xong thì làm mới danh sách lịch hẹn */
export function useCheckInMutation(callbacks: Callbacks<AppointmentRow> = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (appointment: AppointmentRow) => staffService.checkIn(appointment.id),
    onSuccess: async (data, appointment) => {
      await queryClient.invalidateQueries({ queryKey: staffKeys.appointments });
      await queryClient.invalidateQueries({ queryKey: staffKeys.weekAppointmentsAll });
      await queryClient.invalidateQueries({ queryKey: ["staff", "appointment"] });
      callbacks.onSuccess?.(data, appointment);
    },
    onError: (error) => callbacks.onError?.(error),
  });
}

/** Ghi nhận khách đã thanh toán tại quầy */
export function useConfirmPaymentMutation(callbacks: Callbacks<AppointmentRow> = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (appointment: AppointmentRow) => staffService.confirmPayment(appointment.id),
    onSuccess: async (data, appointment) => {
      await queryClient.invalidateQueries({ queryKey: staffKeys.appointments });
      await queryClient.invalidateQueries({ queryKey: staffKeys.weekAppointmentsAll });
      await queryClient.invalidateQueries({ queryKey: ["staff", "appointment"] });
      callbacks.onSuccess?.(data, appointment);
    },
    onError: (error) => callbacks.onError?.(error),
  });
}

/** Tạo mã QR chuyển khoản để khách trả tiền tại quầy */
export function useCreateCounterQrMutation() {
  return useMutation({
    mutationFn: (appointmentId: number) => staffService.createPaymentQr(appointmentId),
  });
}

/** Nhận, kết thúc hoặc trả hội thoại cho chatbot; xong thì tải lại danh sách hội thoại */
export function useChatActionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: number; action: StaffChatAction }) =>
      staffService.chatAction(id, action),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: staffKeys.chatsAll });
    },
  });
}

/** Nhân viên gửi tin nhắn trả lời khách */
export function useSendChatMessageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, content }: { id: number; content: string }) =>
      staffService.sendChatMessage(id, content),
    onSuccess: (_data, { id }) => {
      void queryClient.invalidateQueries({ queryKey: staffKeys.chatMessages(id) });
    },
  });
}
