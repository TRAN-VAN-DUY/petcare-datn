import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  customerService,
  type AppointmentFilters,
  type CreateAppointmentInput,
  type NotificationList,
  type PetDetail,
  type PetHistoryItem,
  type ProfileInput,
  type ReviewInput,
} from "@/FE/services/customer.service";
import { chatService } from "@/FE/services/chat.service";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { publicKeys } from "@/FE/hooks/queries/use-public";
import { ApiError } from "@/FE/lib/errors";
import type { ChatBookingAction, PetInput } from "@/FE/types";

export type {
  AppointmentFilters,
  CreateAppointmentInput,
  NotificationList,
  PetDetail,
  PetHistoryItem,
  ProfileInput,
  ReviewInput,
};

// Hook dữ liệu của tài khoản khách (/me/*) và khung chat tư vấn.
// Hook đọc chỉ chạy khi tài khoản dùng được trang khách (khách hoặc admin xem trang khách).

type UserId = number | undefined;

/** Khoá cache phía khách; giữ nguyên chuỗi cũ vì nhiều nơi làm mới theo tiền tố */
export const customerKeys = {
  allPets: ["my-pets"] as const,
  pets: (userId: UserId) => ["my-pets", userId] as const,
  petDetail: (petId: number) => ["my-pet-detail", petId] as const,
  allAppointments: ["my-appointments"] as const,
  appointments: (userId: UserId, petId: number | null, status: string) =>
    ["my-appointments", userId, petId, status] as const,
  bellAppointments: (userId: UserId) => ["my-appointments", userId, "bell"] as const,
  appointment: (id: number) => ["my-appointment", id] as const,
  /** Trạng thái thanh toán ở thẻ lịch hẹn */
  paymentStatus: (id: number) => ["my-payment-status", id] as const,
  /** Trạng thái thanh toán khi đang hiện mã QR ở trang Đặt lịch */
  bookingPaymentStatus: (id: number | undefined) => ["payment-status", id] as const,
  allNotifications: ["notifications"] as const,
  notifications: (userId: UserId) => ["notifications", userId] as const,
  allFavorites: ["favorites"] as const,
  favorites: (userId: UserId) => ["favorites", userId] as const,
};

function useCustomer() {
  const { user } = useAuth();
  return { user, userId: user?.id, isCustomer: canUseCustomerPages(user) };
}

/* ---------- Thông tin cá nhân ---------- */

/** PUT /me/profile, trả về tài khoản mới (trang tự cập nhật useAuth) */
export function useUpdateProfileMutation() {
  return useMutation({
    mutationFn: (input: ProfileInput) => customerService.updateProfile(input),
  });
}

/* ---------- Thú cưng ---------- */

export function useMyPets() {
  const { userId, isCustomer } = useCustomer();
  return useQuery({
    queryKey: customerKeys.pets(userId),
    enabled: isCustomer,
    queryFn: customerService.pets,
  });
}

/** GET /me/pets/{id}: thông tin bé, lịch sử hẹn và hồ sơ khám */
export function useMyPetDetail(petId: number) {
  const { isCustomer } = useCustomer();
  return useQuery<PetDetail>({
    queryKey: customerKeys.petDetail(petId),
    enabled: isCustomer && Number.isInteger(petId),
    queryFn: () => customerService.petDetail(petId),
  });
}

/** Thêm bé mới (không có petId) hoặc sửa bé đã có */
export function useSavePetMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ petId, body }: { petId?: number | undefined; body: PetInput }) =>
      petId === undefined
        ? customerService.createPet(body)
        : customerService.updatePet(petId, body),
    onSuccess: (_pet, { petId }) => {
      if (petId !== undefined)
        void qc.invalidateQueries({ queryKey: customerKeys.petDetail(petId) });
      void qc.invalidateQueries({ queryKey: customerKeys.allPets });
    },
  });
}

/* ---------- Lịch hẹn ---------- */

/** Danh sách lịch hẹn, lọc theo bé và trạng thái (để trống là tất cả) */
export function useMyAppointments(filters: AppointmentFilters = {}) {
  const { userId, isCustomer } = useCustomer();
  const petId = filters.petId ?? null;
  const status = filters.status ?? "";
  return useQuery({
    queryKey: customerKeys.appointments(userId, petId, status),
    enabled: isCustomer,
    queryFn: () => customerService.appointments({ petId, status }),
  });
}

/** Lịch hẹn cho chuông thông báo, hỏi lại theo `poll` */
export function useBellAppointments(poll: {
  refetchInterval: number;
  refetchOnWindowFocus: boolean;
}) {
  const { userId, isCustomer } = useCustomer();
  return useQuery({
    ...poll,
    enabled: isCustomer,
    queryKey: customerKeys.bellAppointments(userId),
    queryFn: () => customerService.appointments(),
  });
}

export function useMyAppointment(id: number, enabled = true) {
  return useQuery({
    queryKey: customerKeys.appointment(id),
    queryFn: () => customerService.appointment(id),
    enabled: enabled && Number.isInteger(id) && id > 0,
  });
}

/** Tải chi tiết một lịch hẹn khi cần (ví dụ bấm Đặt lại lịch hẹn ở danh sách); dùng lại cache nếu đã có */
export function useFetchMyAppointment() {
  const qc = useQueryClient();
  return useCallback(
    (id: number) =>
      qc.ensureQueryData({
        queryKey: customerKeys.appointment(id),
        queryFn: () => customerService.appointment(id),
      }),
    [qc],
  );
}

/** Tạo lịch hẹn. Trùng giờ (409) thì làm mới giờ trống và bác sĩ rảnh */
export function useCreateAppointmentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAppointmentInput) => customerService.createAppointment(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: publicKeys.allBookingSlots });
      void qc.invalidateQueries({ queryKey: customerKeys.allNotifications });
      void qc.invalidateQueries({ queryKey: customerKeys.allAppointments });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        void qc.invalidateQueries({ queryKey: publicKeys.allBookingSlots });
        void qc.invalidateQueries({ queryKey: publicKeys.allBookingDoctors });
      }
    },
  });
}

/**
 * Hủy lịch hẹn (kể cả lịch giữ chỗ khi bỏ thanh toán QR).
 * Xong (thành công hay lỗi) đều làm mới lịch hẹn, hồ sơ bé, giờ trống và bác sĩ rảnh.
 */
/** Đóng mã QR khi chưa trả tiền: bỏ lịch giữ chỗ, giờ của bác sĩ được trả lại */
export function useDiscardUnpaidMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => customerService.discardUnpaid(id),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: publicKeys.allBookingSlots });
      void qc.invalidateQueries({ queryKey: publicKeys.allBookingDoctors });
      void qc.invalidateQueries({ queryKey: customerKeys.allAppointments });
    },
  });
}

export function useCancelAppointmentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; petId?: number | undefined; reason: string }) =>
      customerService.cancelAppointment(id, reason),
    onSettled: (_data, _error, { id, petId }) => {
      void qc.invalidateQueries({ queryKey: publicKeys.allBookingSlots });
      void qc.invalidateQueries({ queryKey: publicKeys.allBookingDoctors });
      void qc.invalidateQueries({ queryKey: customerKeys.allAppointments });
      void qc.invalidateQueries({ queryKey: customerKeys.appointment(id) });
      if (petId !== undefined)
        void qc.invalidateQueries({ queryKey: customerKeys.petDetail(petId) });
    },
  });
}

/** Tạo mã QR chuyển khoản cho lịch hẹn thanh toán online */
export function usePaymentQrMutation() {
  return useMutation({
    mutationFn: (appointmentId: number) => customerService.paymentQr(appointmentId),
  });
}

/** Thẻ lịch hẹn: hỏi trạng thái mỗi 4 giây sau khi đã tạo QR, dừng khi đã thanh toán */
export function usePaymentStatus(appointmentId: number, enabled: boolean) {
  return useQuery({
    queryKey: customerKeys.paymentStatus(appointmentId),
    enabled,
    refetchInterval: (q) => (q.state.data?.paymentStatus === "PAID" ? false : 4000),
    queryFn: () => customerService.paymentStatus(appointmentId),
  });
}

/** Trang Đặt lịch: hỏi trạng thái thanh toán mỗi `intervalMs` khi đang hiện mã QR */
export function useBookingPaymentStatus(appointmentId: number | undefined, intervalMs: number) {
  return useQuery({
    queryKey: customerKeys.bookingPaymentStatus(appointmentId),
    enabled: appointmentId !== undefined,
    refetchInterval: intervalMs,
    queryFn: () => customerService.paymentStatus(appointmentId!),
  });
}

/** Làm mới chi tiết và danh sách lịch hẹn (khi vừa nhận thanh toán); hàm trả về giữ nguyên giữa các lần render */
export function useRefreshAppointments() {
  const qc = useQueryClient();
  return useCallback(
    (appointmentId?: number) => {
      if (appointmentId !== undefined)
        void qc.invalidateQueries({ queryKey: customerKeys.appointment(appointmentId) });
      void qc.invalidateQueries({ queryKey: customerKeys.allAppointments });
    },
    [qc],
  );
}

/** Làm mới thông báo (khi vừa nhận thanh toán ở trang Đặt lịch) */
export function useRefreshNotifications() {
  const qc = useQueryClient();
  return useCallback(
    () => void qc.invalidateQueries({ queryKey: customerKeys.allNotifications }),
    [qc],
  );
}

/** Gửi hoặc sửa đánh giá các dịch vụ của lịch hẹn đã hoàn thành */
export function useSaveReviewsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ appointmentId, reviews }: { appointmentId: number; reviews: ReviewInput[] }) =>
      customerService.saveReviews(appointmentId, reviews),
    onSuccess: (_data, { appointmentId }) => {
      void qc.invalidateQueries({ queryKey: customerKeys.appointment(appointmentId) });
      void qc.invalidateQueries({ queryKey: customerKeys.allNotifications });
    },
  });
}

/* ---------- Thông báo ---------- */

export function useMyNotifications(poll: {
  refetchInterval: number;
  refetchOnWindowFocus: boolean;
}) {
  const { userId, isCustomer } = useCustomer();
  return useQuery<NotificationList>({
    ...poll,
    enabled: isCustomer,
    queryKey: customerKeys.notifications(userId),
    queryFn: customerService.notifications,
  });
}

export function useReadNotificationMutation() {
  const qc = useQueryClient();
  const { userId } = useCustomer();
  return useMutation({
    mutationFn: (id: number) => customerService.readNotification(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: customerKeys.notifications(userId) }),
  });
}

export function useReadAllNotificationsMutation() {
  const qc = useQueryClient();
  const { userId } = useCustomer();
  return useMutation({
    mutationFn: () => customerService.readAllNotifications(),
    onSuccess: () => void qc.invalidateQueries({ queryKey: customerKeys.notifications(userId) }),
  });
}

/* ---------- Khung chat tư vấn ---------- */

/** Lấy hội thoại đang mở (hoặc tạo mới) kèm toàn bộ tin nhắn */
export function useOpenChatMutation() {
  return useMutation({ mutationFn: () => chatService.openConversation() });
}

export function useSendChatMessageMutation() {
  return useMutation({
    mutationFn: ({ conversationId, content }: { conversationId: number; content: string }) =>
      chatService.sendMessage(conversationId, content),
  });
}

/** Bấm nút trên thẻ đặt lịch trong khung chat */
export function useChatBookingActionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ conversationId, body }: { conversationId: number; body: ChatBookingAction }) =>
      chatService.bookingAction(conversationId, body),
    onSuccess: (_data, { body }) => {
      // Đặt xong (hoặc đã thanh toán) thì làm mới lịch hẹn, giờ trống và chuông thông báo
      if (body.action === "confirm" || body.action === "check_payment") {
        void qc.invalidateQueries({ queryKey: customerKeys.allAppointments });
        void qc.invalidateQueries({ queryKey: publicKeys.allBookingSlots });
      }
    },
  });
}

/** Lịch sử chat của người dùng; chỉ tải khi mở mục Lịch sử trong khung chat */
export function useChatHistory(enabled: boolean) {
  return useQuery({
    queryKey: ["chat-history"],
    queryFn: () => chatService.history(),
    enabled,
    staleTime: 0,
  });
}

/** Tin nhắn của một cuộc trò chuyện cũ (xem lại, không gửi tiếp được) */
export function useChatConversation(conversationId: number | null) {
  return useQuery({
    queryKey: ["chat-conversation", conversationId],
    queryFn: () => chatService.conversationMessages(conversationId!),
    enabled: conversationId !== null,
  });
}

export function useCloseChatMutation() {
  return useMutation({
    mutationFn: (conversationId: number) => chatService.close(conversationId),
  });
}
