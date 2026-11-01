// Gọi API backend (Express, MySQL). Trình duyệt gọi /api cùng origin, Vite proxy sang backend nên cookie sessionToken được gửi kèm.

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  method: "GET" | "POST" | "PUT",
  path: string,
  body?: unknown,
): Promise<T> {
  let res: Response;
  try {
    const init: RequestInit = { method, credentials: "include" };
    if (body !== undefined) {
      init.headers = { "Content-Type": "application/json" };
      init.body = JSON.stringify(body);
    }
    res = await fetch(`/api${path}`, init);
  } catch {
    throw new ApiError(0, "Không kết nối được máy chủ. Kiểm tra mạng hoặc backend đã chạy chưa.");
  }
  const json = (await res.json().catch(() => null)) as {
    status?: boolean;
    message?: string;
    data?: T;
  } | null;
  if (!res.ok || json?.status === false) {
    throw new ApiError(res.status, json?.message || "Có lỗi xảy ra, vui lòng thử lại.");
  }
  return json?.data as T;
}

const toQuery = (params: Record<string, string | undefined>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) search.append(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const api = {
  get: <T>(path: string, params: Record<string, string | undefined> = {}) =>
    request<T>("GET", `${path}${toQuery(params)}`),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  put: <T>(path: string, body?: unknown) => request<T>("PUT", path, body ?? {}),
};

export type BackendRole = "CUSTOMER" | "DOCTOR" | "NURSE" | "ADMIN";

export type BackendUser = {
  id: number;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  phone: string | null;
  address: string | null;
  role: BackendRole;
  status: string;
};

export type AppointmentStatus = "BOOKED" | "CHECKED_IN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type PaymentStatus = "UNPAID" | "PAID";
export type LeaveSession = "MORNING" | "AFTERNOON";

export type DoctorNotification = {
  id: number;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  appointment_id: number | null;
  is_read: number;
  created_at: string;
};

// Lịch hẹn trả về từ danh sách (DATETIME có dạng "YYYY-MM-DD HH:mm:ss").
export type AppointmentRow = {
  id: number;
  pet_id: number;
  doctor_id: number;
  start_at: string;
  end_at: string;
  total_amount: number;
  status: AppointmentStatus;
  payment_status: PaymentStatus;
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

export type AppointmentDetail = AppointmentRow & {
  services: ServiceLine[];
  record: MedicalRecordRow | null;
};

export type DoctorAppointmentDetail = AppointmentDetail & {
  history: MedicalRecordRow[];
};

export type ScheduleDay = { weekday: number; start_time: string; end_time: string };

export type ApprovedLeave = { doctor_id: number; leave_date: string; session: LeaveSession };

export type LeaveRow = {
  id: number;
  doctor_id: number;
  doctor_name: string;
  leave_date: string;
  session: LeaveSession;
  reason: string;
  note: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reject_reason: string | null;
  admin_note: string | null;
  created_at: string;
};

export type DoctorWeekSchedule = {
  weekStart: string;
  weekEnd: string;
  schedule: ScheduleDay[];
  approvedLeaves: ApprovedLeave[];
  requests: LeaveRow[];
};

export type StaffWeekSchedule = {
  weekStart: string;
  weekEnd: string;
  doctors: Array<{
    doctorId: number;
    doctorName: string;
    schedule: ScheduleDay[];
    approvedLeaves: ApprovedLeave[];
  }>;
};

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  BOOKED: "Đã đặt",
  CHECKED_IN: "Đã check-in",
  IN_PROGRESS: "Đang khám",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã hủy",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  UNPAID: "Chưa thanh toán",
  PAID: "Đã thanh toán",
};

export const LEAVE_SESSION_LABEL: Record<LeaveSession, string> = {
  MORNING: "Buổi sáng",
  AFTERNOON: "Buổi chiều",
};

// weekday: 1 = thứ Hai ... 7 = Chủ nhật (theo backend)
export const WEEKDAY_LABEL = ["", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];

export const parseDateTime = (value: string) => new Date(value.replace(" ", "T"));

export const toDateKey = (date: Date) => {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

export const dateKeyOf = (value: string) => value.slice(0, 10);

export const timeOf = (value: string) => value.slice(11, 16);

export const formatDateTimeVi = (value: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parseDateTime(value));
