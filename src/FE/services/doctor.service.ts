import { http } from "./http-client";
import type {
  AppointmentRow,
  DoctorAppointmentDetail,
  DoctorOwnWeek,
  LeaveSession,
  Notification,
  StaffProfile,
} from "@/FE/types";
import { toStaffProfile, type ProfileResponse, type StaffProfileInput } from "./staff.service";

/** Danh sách thông báo của bác sĩ kèm số chưa đọc */
export type DoctorNotificationList = { items: Notification[]; unread: number };

/** Dữ liệu gửi khi bác sĩ lưu hồ sơ khám (lưu nháp hoặc hoàn thành) */
export type SaveRecordInput = {
  notes: string;
  healthStatus?: string | undefined;
  weightKg?: number | undefined;
  doneServiceIds: number[];
  complete: boolean;
};

/** Dữ liệu gửi khi bác sĩ đăng kí nghỉ một ca */
export type RegisterLeaveInput = {
  leaveDate: string;
  session: LeaveSession;
  reason: string;
  /** Tuần đó đã có buổi nghỉ: bác sĩ xác nhận vẫn gửi, Admin sẽ thấy cảnh báo */
  confirmExtra?: boolean;
};

/** Các API của cổng bác sĩ (/doctor/*), cần đăng nhập vai trò bác sĩ */
export const doctorService = {
  appointments: () => http.get<AppointmentRow[]>("/doctor/appointments"),
  appointment: (id: number | string) =>
    http.get<DoctorAppointmentDetail>(`/doctor/appointments/${id}`),
  saveRecord: (id: number | string, input: SaveRecordInput) =>
    http.put(`/doctor/appointments/${id}/record`, input),
  schedule: (weekStart: string) => http.get<DoctorOwnWeek>("/doctor/schedule", { weekStart }),
  registerLeave: (input: RegisterLeaveInput) => http.post("/doctor/leaves", input),
  notifications: () => http.get<DoctorNotificationList>("/doctor/notifications"),

  profile: (): Promise<StaffProfile> =>
    http.get<ProfileResponse>("/doctor/profile").then(toStaffProfile),
  updateProfile: (input: StaffProfileInput): Promise<StaffProfile> =>
    http.put<ProfileResponse>("/doctor/profile", input).then(toStaffProfile),
  markNotificationRead: (id: number) => http.put(`/doctor/notifications/${id}/read`),
  markAllNotificationsRead: () => http.put("/doctor/notifications/read-all"),
};
