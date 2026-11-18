import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  doctorService,
  type RegisterLeaveInput,
  type SaveRecordInput,
} from "@/FE/services/doctor.service";
import type { StaffProfileInput } from "@/FE/services/staff.service";

/** Khoá cache của cổng bác sĩ */
export const doctorKeys = {
  profile: ["doctor", "profile"] as const,
  appointments: ["doctor-appointments"] as const,
  appointmentAll: ["doctor-appointment"] as const,
  appointment: (id: number | string) => ["doctor-appointment", id] as const,
  scheduleAll: ["doctor-schedule"] as const,
  schedule: (date: string) => ["doctor-schedule", date] as const,
  notifications: ["doctor-notifications"] as const,
};

/** Hàm gọi lại của component (toast, đóng hộp thoại) chạy sau khi cache đã làm mới */
type MutationCallbacks<TVariables> = {
  onSuccess?: (variables: TVariables) => void | Promise<void>;
  onError?: (error: Error) => void;
};

/* ---------- Truy vấn ---------- */

/** Lịch hẹn của bác sĩ đang đăng nhập. refetchInterval để chuông thấy lịch mới khi đang mở trang */
export function useDoctorAppointments(enabled = true, refetchInterval: number | false = false) {
  return useQuery({
    queryKey: doctorKeys.appointments,
    enabled,
    queryFn: doctorService.appointments,
    refetchInterval,
  });
}

/** Chi tiết một lịch hẹn kèm hồ sơ khám và lịch sử khám của bé */
export function useDoctorAppointment(id: string) {
  return useQuery({
    queryKey: doctorKeys.appointment(id),
    queryFn: () => doctorService.appointment(id),
  });
}

/** Lịch làm việc tuần chứa ngày `date` (YYYY-MM-DD), kèm lịch nghỉ */
export function useDoctorWeek(date: string, enabled = true) {
  return useQuery({
    queryKey: doctorKeys.schedule(date),
    enabled,
    queryFn: () => doctorService.schedule(date),
  });
}

/** Thông báo của bác sĩ, tự làm mới mỗi 30 giây */
/** Thông tin cá nhân của bác sĩ đang đăng nhập (đọc từ bảng users) */
export function useDoctorProfile(enabled = true) {
  return useQuery({
    queryKey: doctorKeys.profile,
    enabled,
    queryFn: doctorService.profile,
  });
}

/** Lưu thông tin cá nhân; xong thì làm mới hồ sơ */
export function useUpdateDoctorProfileMutation(
  callbacks: MutationCallbacks<StaffProfileInput> = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: doctorService.updateProfile,
    onSuccess: async (_data, input) => {
      await queryClient.invalidateQueries({ queryKey: doctorKeys.profile });
      await callbacks.onSuccess?.(input);
    },
    onError: (error) => callbacks.onError?.(error),
  });
}

export function useDoctorNotifications() {
  return useQuery({
    queryKey: doctorKeys.notifications,
    queryFn: doctorService.notifications,
    refetchInterval: 30_000,
  });
}

/* ---------- Thao tác ghi ---------- */

/** Lưu hồ sơ khám; làm mới chi tiết và danh sách lịch hẹn */
export function useSaveRecordMutation(
  appointmentId: number | string,
  callbacks: MutationCallbacks<SaveRecordInput> = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveRecordInput) => doctorService.saveRecord(appointmentId, input),
    onSuccess: async (_data, input) => {
      await queryClient.invalidateQueries({ queryKey: doctorKeys.appointmentAll });
      await queryClient.invalidateQueries({ queryKey: doctorKeys.appointments });
      await callbacks.onSuccess?.(input);
    },
    onError: (error) => callbacks.onError?.(error),
  });
}

/** Gửi yêu cầu nghỉ; làm mới lịch làm việc */
export function useRegisterLeaveMutation(callbacks: MutationCallbacks<RegisterLeaveInput> = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: doctorService.registerLeave,
    onSuccess: async (_data, input) => {
      await queryClient.invalidateQueries({ queryKey: doctorKeys.scheduleAll });
      await callbacks.onSuccess?.(input);
    },
    onError: (error) => callbacks.onError?.(error),
  });
}

/** Đánh dấu một thông báo đã đọc */
export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: doctorService.markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: doctorKeys.notifications }),
  });
}

/** Đánh dấu mọi thông báo đã đọc */
export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: doctorService.markAllNotificationsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: doctorKeys.notifications }),
  });
}
