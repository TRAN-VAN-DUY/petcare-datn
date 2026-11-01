import { http } from "./http-client";
import type {
  AccountStatus,
  Appointment,
  AppointmentDetail,
  AppointmentStatus,
  Category,
  Doctor,
  HomeContent,
  LeaveRequest,
  LeaveStatus,
  PaymentQr,
  Pet,
  Post,
  Review,
  Role,
  Service,
  User,
  WeekSchedules,
} from "@/FE/types";

/* ---------- Kiểu tham số và kết quả ---------- */

export type AppointmentFilter = {
  from?: string;
  to?: string;
  status?: AppointmentStatus | "";
  doctorId?: number | "";
  userId?: number | "";
  keyword?: string;
};

export type ServiceFilter = { keyword?: string; categoryId?: number | "" };

export type AccountFilter = { keyword?: string; status?: string };

export type ReviewFilter = {
  serviceId?: number | "";
  rating?: number | "";
  status?: "VISIBLE" | "HIDDEN" | "";
  keyword?: string;
};

/** Chi tiết khách hàng kèm bé cưng và lịch hẹn */
export type CustomerDetail = User & { pets?: Pet[]; appointments?: Appointment[] };

/** Hồ sơ bé cưng kèm lịch sử lịch hẹn */
export type PetDetail = { pet: Pet; appointments: Appointment[] };

export type ServiceInput = {
  name: string;
  categoryId: number;
  description: string;
  price: number;
  durationMinutes: number;
  imageUrl: string | undefined;
  isFeatured: boolean;
  status: Service["status"];
};

export type PostInput = {
  title: string;
  summary: string | undefined;
  content: string;
  imageUrl: string | undefined;
  isPinned: boolean;
  status: Post["status"];
  publishAt: string | undefined;
  expireAt: string | undefined;
};

/** Trường riêng của bác sĩ (ảnh chân dung dùng cho mọi vai trò) */
type StaffExtra = {
  experienceYears?: number | undefined;
  achievements?: string;
  avatarUrl: string | undefined;
};

export type StaffCreateInput = StaffExtra & {
  email: string;
  fullName: string;
  phone: string | undefined;
  role: Role;
};

export type StaffUpdateInput = StaffExtra & {
  fullName: string;
  phone: string | undefined;
  role: Role;
  status: AccountStatus;
};

export type WorkHoursInput = { weekday: number; startTime: string; endTime: string }[];

export type ContentKey = "intro" | "hotline";

/* ---------- Các API của trang quản trị ---------- */

export const adminService = {
  /* Lịch hẹn */
  appointments: (filter: AppointmentFilter = {}) =>
    http.get<Appointment[]>("/admin/appointments", filter),
  /** Chi tiết lịch hẹn: dùng API nhóm Y tá (Admin dùng được) */
  appointmentDetail: (id: number) => http.get<AppointmentDetail>(`/staff/appointments/${id}`),
  updateAppointmentStatus: (id: number, status: AppointmentStatus, cancelReason?: string) =>
    http.put(`/admin/appointments/${id}/status`, { status, cancelReason }),
  checkIn: (id: number) => http.post(`/staff/appointments/${id}/check-in`),

  /* Thu tiền tại quầy */
  createPaymentQr: (appointmentId: number) =>
    http.post<PaymentQr>(`/staff/appointments/${appointmentId}/payment-qr`),
  confirmPayment: (appointmentId: number) =>
    http.post(`/staff/appointments/${appointmentId}/confirm-payment`),

  /* Bác sĩ, lịch làm việc, lịch nghỉ */
  /** Bác sĩ đang nhận lịch (API công khai) */
  doctors: () => http.get<Doctor[]>("/doctors"),
  weekSchedules: (weekStart: string) =>
    http.get<WeekSchedules>("/staff/doctor-schedules", { weekStart }),
  updateDoctorSchedule: (doctorId: number, days: WorkHoursInput) =>
    http.put(`/admin/doctors/${doctorId}/schedule`, { days }),
  leaves: (status: LeaveStatus | "") => http.get<LeaveRequest[]>("/admin/leaves", { status }),
  reviewLeave: (id: number, status: "APPROVED" | "REJECTED", rejectReason?: string) =>
    http.put(`/admin/leaves/${id}`, { status, rejectReason }),

  /* Dịch vụ và loại dịch vụ */
  categories: () => http.get<Category[]>("/categories"),
  createCategory: (name: string) => http.post("/admin/categories", { name }),
  services: (filter: ServiceFilter = {}) => http.get<Service[]>("/admin/services", filter),
  createService: (input: ServiceInput) => http.post("/admin/services", input),
  updateService: (id: number, input: ServiceInput) => http.put(`/admin/services/${id}`, input),

  /* Khách hàng */
  customers: (filter: AccountFilter = {}) => http.get<User[]>("/admin/customers", filter),
  customer: (id: number) => http.get<CustomerDetail>(`/admin/customers/${id}`),
  updateCustomerStatus: (id: number, status: AccountStatus) =>
    http.put(`/admin/customers/${id}/status`, { status }),

  /* Nhân viên */
  staff: (filter: AccountFilter = {}) => http.get<User[]>("/admin/staff", filter),
  /** Tìm tài khoản theo email (trả null nếu chưa có) */
  lookupUser: (email: string) => http.get<User | null>("/admin/users/lookup", { email }),
  createStaff: (input: StaffCreateInput) => http.post("/admin/staff", input),
  updateStaff: (id: number, input: StaffUpdateInput) => http.put(`/admin/staff/${id}`, input),

  /* Thú cưng */
  pets: (keyword: string) => http.get<Pet[]>("/admin/pets", { keyword }),
  pet: (id: number) => http.get<PetDetail>(`/admin/pets/${id}`),

  /* Tin tức */
  posts: () => http.get<Post[]>("/admin/posts"),
  createPost: (input: PostInput) => http.post("/admin/posts", input),
  updatePost: (id: number, input: PostInput) => http.put(`/admin/posts/${id}`, input),
  deletePost: (id: number) => http.del(`/admin/posts/${id}`),

  /* Đánh giá */
  reviews: (filter: ReviewFilter) => http.get<Review[]>("/admin/reviews", filter),
  updateReviewStatus: (id: number, status: Review["status"]) =>
    http.put(`/admin/reviews/${id}/status`, { status }),

  /* Nội dung trang chủ */
  updateContent: (key: ContentKey, content: Pick<HomeContent, "title" | "body">) =>
    http.put(`/admin/contents/${key}`, content),
};
