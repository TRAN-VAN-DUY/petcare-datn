import { http } from "./http-client";
import type {
  AppointmentRow,
  MedicalRecordRow,
  PaymentQr,
  Notification,
  StaffAppointmentDetail,
  StaffProfile,
  StaffWeekSchedule,
} from "@/FE/types";

/** Hồ sơ backend trả về (GET/PUT /staff/profile, /doctor/profile): dạng như phiên đăng nhập */
export type ProfileResponse = {
  id: number;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  phone: string | null;
  address: string | null;
  role: StaffProfile["role"];
  status: StaffProfile["status"];
  experienceYears?: number | null;
  achievements?: string | null;
  created_at?: string;
  hasGoogleLogin?: boolean;
};

/** Đổi về dạng màn hồ sơ bác sĩ, y tá dùng */
export const toStaffProfile = (u: ProfileResponse): StaffProfile => ({
  id: u.id,
  email: u.email,
  full_name: u.fullName,
  avatar_url: u.avatarUrl,
  phone: u.phone,
  address: u.address,
  role: u.role,
  status: u.status,
  experience_years: u.experienceYears ?? null,
  achievements: u.achievements ?? null,
  created_at: u.created_at ?? null,
  hasGoogleLogin: u.hasGoogleLogin ?? null,
});

/** Thông tin cá nhân có thể sửa (PUT /staff/profile) */
export type StaffProfileInput = {
  fullName: string;
  phone?: string | undefined;
  address?: string | undefined;
  avatarUrl?: string | undefined;
};

/** Khoảng ngày lọc lịch hẹn, dạng YYYY-MM-DD */
export type StaffAppointmentRange = { from: string; to: string };

/** Bộ lọc hồ sơ bệnh án; bỏ trống thì không lọc */
export type StaffRecordFilters = {
  keyword?: string | undefined;
  doctorId?: string | undefined;
  paymentStatus?: string | undefined;
};

/** Các API của cổng y tá (vai trò NURSE, ADMIN) */
export const staffService = {
  appointments: (range?: StaffAppointmentRange) =>
    http.get<AppointmentRow[]>("/staff/appointments", range),
  appointment: (id: number) => http.get<StaffAppointmentDetail>(`/staff/appointments/${id}`),
  checkIn: (id: number) => http.post(`/staff/appointments/${id}/check-in`),
  createPaymentQr: (id: number) => http.post<PaymentQr>(`/staff/appointments/${id}/payment-qr`),
  confirmPayment: (id: number) => http.post(`/staff/appointments/${id}/confirm-payment`),

  doctorSchedules: (weekStart: string) =>
    http.get<StaffWeekSchedule>("/staff/doctor-schedules", { weekStart }),

  records: (filters: StaffRecordFilters) => http.get<MedicalRecordRow[]>("/staff/records", filters),
  notifications: () => http.get<{ items: Notification[]; unread: number }>("/staff/notifications"),
  markNotificationRead: (id: number) => http.put(`/staff/notifications/${id}/read`),
  markAllNotificationsRead: () => http.put("/staff/notifications/read-all"),

  profile: () => http.get<ProfileResponse>("/staff/profile").then(toStaffProfile),
  updateProfile: (input: StaffProfileInput) =>
    http.put<ProfileResponse>("/staff/profile", input).then(toStaffProfile),
};
