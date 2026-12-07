import { http } from "./http-client";
import type {
  Appointment,
  AppointmentDetail,
  AppointmentStatus,
  AuthUser,
  MedicalRecord,
  Notification,
  PaymentMethod,
  PaymentQr,
  PaymentStatus,
  Pet,
  PetInput,
  Review,
  Service,
} from "@/FE/types";

// Kiểu riêng của các API tài khoản khách (/me/*)

/** Một lần hẹn trong lịch sử của bé, kèm hồ sơ khám nếu đã khám */
export type PetHistoryItem = Appointment & { record: MedicalRecord | null };

/** GET /me/pets/{id}: thông tin bé, lịch sử hẹn (history) và hồ sơ khám */
export type PetDetail = {
  pet: Pet;
  history: PetHistoryItem[];
  appointments?: Appointment[];
  records?: MedicalRecord[];
};

export type NotificationList = { items: Notification[]; unread: number };

export type AppointmentFilters = {
  petId?: number | null | undefined;
  status?: AppointmentStatus | "" | undefined;
};

export type ProfileInput = {
  fullName: string;
  phone?: string | undefined;
  address?: string | undefined;
  avatarUrl?: string | undefined;
};

export type CreateAppointmentInput = {
  petId: number;
  serviceIds: number[];
  date: string;
  startTime: string;
  doctorId: number;
  paymentMethod: PaymentMethod;
  phone?: string;
  address?: string;
  note?: string;
};

export type ReviewInput = { serviceId: number; rating: number; comment?: string | undefined };

/** Các API của tài khoản khách đang đăng nhập */
export const customerService = {
  // Thông tin cá nhân
  updateProfile: (input: ProfileInput) => http.put<AuthUser>("/me/profile", input),

  // Thú cưng
  pets: () => http.get<Pet[]>("/me/pets"),
  petDetail: (id: number) => http.get<PetDetail>(`/me/pets/${id}`),
  createPet: (body: PetInput) => http.post<Pet>("/me/pets", body),
  updatePet: (id: number, body: PetInput) => http.put<Pet>(`/me/pets/${id}`, body),

  // Dịch vụ đã chọn
  favorites: () => http.get<Service[]>("/me/favorites"),
  addFavorite: (serviceId: number) => http.post("/me/favorites", { serviceId }),
  removeFavorite: (serviceId: number) => http.del(`/me/favorites/${serviceId}`),

  // Lịch hẹn
  appointments: (filters: AppointmentFilters = {}) =>
    http.get<Appointment[]>("/me/appointments", { petId: filters.petId, status: filters.status }),
  appointment: (id: number) => http.get<AppointmentDetail>(`/me/appointments/${id}`),
  createAppointment: (input: CreateAppointmentInput) =>
    http.post<AppointmentDetail>("/me/appointments", input),
  /** Không truyền lý do thì gửi thân rỗng (lịch giữ chỗ khi bỏ thanh toán QR) */
  /** Khách hủy lịch trong mục Lịch hẹn của tôi, bắt buộc kèm lý do (admin xem được) */
  cancelAppointment: (id: number, reason: string) =>
    http.post(`/me/appointments/${id}/cancel`, { reason }),
  /** Đóng mã QR khi chưa trả tiền: bỏ hẳn lịch online vừa tạo, không cần lý do */
  discardUnpaid: (id: number) => http.del(`/me/appointments/${id}`),
  paymentQr: (id: number) => http.post<PaymentQr>(`/me/appointments/${id}/payment-qr`),
  paymentStatus: (id: number) =>
    http.get<{ paymentStatus: PaymentStatus }>(`/me/appointments/${id}/payment-status`),
  saveReviews: (id: number, reviews: ReviewInput[]) =>
    http.put<Review[]>(`/me/appointments/${id}/reviews`, { reviews }),

  // Thông báo
  notifications: () => http.get<NotificationList>("/me/notifications"),
  readNotification: (id: number) => http.put(`/me/notifications/${id}/read`),
  readAllNotifications: () => http.put("/me/notifications/read-all"),
};
