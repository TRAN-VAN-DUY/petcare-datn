// Kiểu dữ liệu riêng của cổng bác sĩ và y tá (API /doctor/*, /staff/*).
// Ngày giờ là chuỗi giờ Việt Nam "YYYY-MM-DD HH:mm:ss".
import type {
  AppointmentStatus,
  ApprovedLeave,
  LeaveSession,
  LeaveStatus,
  PaymentMethod,
  PaymentStatus,
  WorkDay,
} from "./models";

/** Thông tin tài khoản của y tá đang đăng nhập (GET /staff/profile), lấy từ bảng users */
export type StaffProfile = {
  id: number;
  email: string;
  full_name: string;
  avatar_url: string | null;
  phone: string | null;
  address: string | null;
  role: "DOCTOR" | "NURSE" | "ADMIN";
  status: "ACTIVE" | "LOCKED";
  experience_years: number | null;
  achievements: string | null;
  /** null: backend không trả trường này */
  created_at: string | null;
  hasGoogleLogin: boolean | null;
};

/** Lịch hẹn trong danh sách của bác sĩ, y tá: kèm thông tin bé và chủ */
export type AppointmentRow = {
  id: number;
  pet_id: number;
  doctor_id: number;
  start_at: string;
  end_at: string;
  total_amount: number;
  status: AppointmentStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  created_at: string;
  note: string | null;
  pet_name: string;
  pet_species: string;
  pet_gender: "MALE" | "FEMALE" | null;
  pet_breed: string | null;
  pet_birth_date: string | null;
  pet_weight_kg: number | null;
  pet_identifying_marks: string | null;
  pet_is_neutered: number | null;
  pet_avatar_url: string | null;
  pet_note: string | null;
  doctor_name: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
};

export type ServiceLine = {
  id: number;
  service_id: number;
  service_name: string;
  price: number;
  duration_minutes: number;
  is_done: number;
  done_at: string | null;
};

export type MedicalRecordRow = {
  id: number;
  appointment_id: number;
  pet_id: number;
  doctor_id: number;
  doctor_name: string;
  notes: string;
  health_status: string | null;
  weight_kg: number | null;
  start_at: string;
  payment_status: PaymentStatus;
  pet_name: string;
  owner_name: string;
};

export type StaffAppointmentDetail = AppointmentRow & {
  services: ServiceLine[];
  record: MedicalRecordRow | null;
};

export type DoctorAppointmentDetail = StaffAppointmentDetail & {
  history: MedicalRecordRow[];
};

export type LeaveRow = {
  id: number;
  doctor_id: number;
  doctor_name: string;
  leave_date: string;
  session: LeaveSession;
  reason: string;
  note: string | null;
  status: LeaveStatus;
  reject_reason: string | null;
  admin_note: string | null;
  created_at: string;
};

/** Lịch tuần của chính bác sĩ đang đăng nhập (GET /doctor/schedule) */
export type DoctorOwnWeek = {
  weekStart: string;
  weekEnd: string;
  schedule: WorkDay[];
  approvedLeaves: (ApprovedLeave & { doctor_id: number })[];
  requests: LeaveRow[];
};

/** Lịch tuần của mọi bác sĩ, y tá xem (GET /staff/doctor-schedules) */
export type StaffWeekSchedule = {
  weekStart: string;
  weekEnd: string;
  doctors: Array<{
    doctorId: number;
    doctorName: string;
    schedule: WorkDay[];
    approvedLeaves: ApprovedLeave[];
  }>;
};
