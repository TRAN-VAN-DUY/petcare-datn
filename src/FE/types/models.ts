// Kiểu dữ liệu theo đặc tả OpenAPI của backend (components.schemas).
// Ngày giờ là chuỗi giờ Việt Nam "YYYY-MM-DD HH:mm:ss", tiền là số nguyên (đồng).

export type Role = "CUSTOMER" | "DOCTOR" | "NURSE" | "ADMIN";
export type AccountStatus = "ACTIVE" | "LOCKED";
export type AppointmentStatus = "BOOKED" | "CHECKED_IN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type PaymentMethod = "ONLINE" | "COUNTER";
export type PaymentStatus = "UNPAID" | "PAID";
export type LeaveSession = "MORNING" | "AFTERNOON";
export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED";

export type AuthUser = {
  id: number;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  phone: string | null;
  address: string | null;
  role: Role;
  status: AccountStatus;
};

export type User = {
  id: number;
  email: string;
  full_name: string;
  avatar_url: string | null;
  phone: string | null;
  address: string | null;
  role: Role;
  status: AccountStatus;
  experience_years?: number | null;
  achievements?: string | null;
  created_at?: string;
};

export type Doctor = {
  id: number;
  full_name: string;
  avatar_url: string | null;
  experience_years: number | null;
  achievements: string | null;
};

export type Category = { id: number; name: string };

export type Service = {
  id: number;
  category_id: number;
  category_name: string;
  name: string;
  description: string;
  price: number;
  duration_minutes: number;
  image_url: string | null;
  is_featured: 0 | 1;
  status: "ACTIVE" | "INACTIVE";
  rating_avg: string | null;
  rating_count: number;
  /** Ảnh phụ (bảng service_images); có ở chi tiết dịch vụ và danh sách của Admin */
  gallery?: string[];
  /** Chi tiết dịch vụ: ảnh chính đứng đầu rồi tới ảnh phụ */
  images?: string[];
};

export type Pet = {
  id: number;
  owner_id: number;
  name: string;
  species: string;
  gender: "MALE" | "FEMALE";
  breed: string | null;
  birth_date: string | null;
  weight_kg: string | null;
  identifying_marks: string | null;
  is_neutered: number;
  avatar_url: string | null;
  note: string | null;
  owner_name?: string;
  owner_email?: string;
  owner_phone?: string | null;
};

export type PetInput = {
  name: string;
  species: string;
  gender: "MALE" | "FEMALE";
  breed?: string;
  birthDate?: string;
  weightKg?: number;
  identifyingMarks?: string;
  isNeutered?: boolean;
  avatarUrl?: string;
  note?: string;
};

export type Appointment = {
  id: number;
  user_id: number;
  pet_id: number;
  doctor_id: number;
  start_at: string;
  end_at: string;
  total_duration: number;
  total_amount: number;
  status: AppointmentStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  cancel_reason: string | null;
  note: string | null;
  pet_name: string;
  pet_species: string;
  doctor_name: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string | null;
  review_count?: number;
  created_at?: string;
};

export type AppointmentService = {
  id: number;
  service_id: number;
  service_name: string;
  price: number;
  duration_minutes: number;
  is_done: number;
  done_at: string | null;
};

export type MedicalRecord = {
  id: number;
  appointment_id: number;
  pet_id: number;
  doctor_id: number;
  notes: string;
  health_status: string | null;
  weight_kg: string | null;
  created_at: string;
  pet_name?: string;
  doctor_name?: string;
  customer_name?: string;
  start_at?: string;
  payment_status?: PaymentStatus;
};

export type AppointmentDetail = Appointment & {
  services: AppointmentService[];
  record: MedicalRecord | null;
  reviews: Review[];
  // Thông tin bé cưng đi kèm khi xem chi tiết một lịch hẹn (GET /me/appointments/:id)
  pet_gender?: "MALE" | "FEMALE";
  pet_breed?: string | null;
  pet_weight_kg?: string | null;
  pet_avatar_url?: string | null;
};

export type PaymentQr = {
  orderCode: number;
  amount: number;
  qrImageUrl: string;
  bank?: { name: string; accountNumber: string; accountName: string; content: string };
  qrCode?: string;
  checkoutUrl?: string;
};

export type ReviewSummary = {
  average: number | null;
  count: number;
  distribution: Record<string, number>;
  /** Số đánh giá có nhận xét bằng chữ */
  withComment?: number;
  /** Tỉ lệ đánh giá 4–5 sao (%) */
  satisfiedPercent?: number | null;
};

/** Dịch vụ hay được đặt chung lịch hẹn; together_count = số lịch hẹn có cả hai dịch vụ */
export type OftenBookedService = Service & { together_count: number };

/** Bộ lọc danh sách đánh giá công khai của một dịch vụ */
export type ServiceReviewFilter = {
  rating?: 1 | 2 | 3 | 4 | 5 | null | undefined;
  withComment?: boolean | undefined;
  sort?: "newest" | "highest" | "lowest" | undefined;
};

export type PublicReview = {
  id: number;
  service_id: number;
  service_name: string;
  customer_name: string;
  customer_avatar: string | null;
  pet_name: string;
  pet_species: string;
  rating: number;
  comment: string | null;
  /** Lời phản hồi của phòng khám (nếu có) */
  reply?: string | null;
  replied_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type Review = PublicReview & {
  appointment_id: number;
  user_id: number;
  customer_email: string;
  status: "VISIBLE" | "HIDDEN";
};

export type Post = {
  id: number;
  title: string;
  summary: string | null;
  content: string;
  image_url: string | null;
  is_pinned: 0 | 1;
  status: "DRAFT" | "PUBLISHED";
  publish_at: string;
  expire_at: string | null;
  author_name: string;
  created_at: string;
  updated_at: string;
};

export type Notification = {
  id: number;
  type: string;
  title: string;
  body: string;
  link: string | null;
  appointment_id: number | null;
  is_read: 0 | 1;
  created_at: string;
};

/** Phòng khám chỉ có chatbot, không có nhân viên chat: hội thoại đang mở (BOT) hoặc đã kết thúc */
export type ConversationStatus = "BOT" | "CLOSED";

export type Conversation = {
  id: number;
  user_id: number | null;
  status: ConversationStatus;
  created_at?: string;
  updated_at?: string;
};

export type Message = {
  id: number;
  conversation_id: number;
  sender_type: "USER" | "BOT" | "SYSTEM";
  content: string;
  created_at: string;
  /** Dữ liệu kèm tin nhắn: thẻ đặt lịch của chatbot, dịch vụ được nhắc tới… */
  meta?: ChatMeta | null;
};

/* ---------- Đặt lịch trong khung chat (chatBookingService) ---------- */

export type ChatPet = {
  id: number;
  name: string;
  species: string;
  breed: string | null;
  avatarUrl: string | null;
};
export type ChatDoctor = {
  id: number;
  name: string;
  avatarUrl: string | null;
  experienceYears: number | null;
};
export type ChatServiceItem = {
  id: number;
  name: string;
  categoryName?: string;
  price: number;
  durationMinutes: number;
  imageUrl?: string | null;
};

/** Thẻ chatbot gửi theo từng bước; type cho biết thẻ nào */
export type ChatCard =
  | { type: "pick_services"; services: ChatServiceItem[]; selected: number[] }
  | { type: "pick_pet"; pets: ChatPet[] }
  | { type: "pick_date"; minDate: string; maxDate: string; closedWeekdays: number[] }
  | {
      type: "pick_slot";
      date: string;
      totalDuration: number;
      slots: { time: string; doctorCount: number }[];
      suggested: string[];
    }
  | { type: "pick_doctor"; date: string; startTime: string; doctors: ChatDoctor[] }
  | { type: "pick_payment"; options: { value: "ONLINE" | "COUNTER"; label: string }[] }
  | { type: "need_contact"; phone: string | null; address: string | null }
  | {
      type: "summary";
      services: ChatServiceItem[];
      pet: ChatPet;
      date: string;
      startTime: string;
      totalDuration: number;
      doctor: ChatDoctor;
      paymentMethod: "ONLINE" | "COUNTER";
      paymentLabel: string;
      phone: string;
      address: string;
      note: string | null;
      totalAmount: number;
    }
  | ({ type: "payment_qr"; appointmentId: number } & Partial<PaymentQr>)
  | { type: "booked"; appointmentId: number; paymentStatus: string; link: string }
  | { type: "no_pet"; link: string }
  | { type: "booking_cancelled" };

export type ChatMeta =
  | ChatCard
  | {
      type?: undefined;
      serviceIds?: number[];
      requireLogin?: boolean;
      botUnavailable?: boolean;
      staffName?: string;
      action?: string;
    };

/** Thao tác khi khách bấm nút trên thẻ (POST /chat/conversations/:id/actions) */
export type ChatBookingAction =
  | { action: "start"; serviceIds?: number[] }
  | { action: "pick_services"; serviceIds: number[] }
  | { action: "pick_pet"; petId: number }
  | { action: "pick_date"; date: string }
  | { action: "pick_slot"; startTime: string }
  | { action: "pick_doctor"; doctorId: number }
  | { action: "pick_payment"; paymentMethod: "ONLINE" | "COUNTER" }
  | { action: "set_contact"; phone: string; address: string }
  | {
      action: "edit";
      field: "services" | "pet" | "date" | "slot" | "doctor" | "payment" | "contact";
    }
  | { action: "confirm" }
  | { action: "check_payment" }
  | { action: "cancel" };

export type ChatBookingResult = {
  draft: unknown;
  messages: Message[];
  paymentStatus?: "PAID" | "UNPAID" | string;
};

export type HomeContent = { content_key: string; title: string; body: string };

export type HomeData = {
  featured: Service[];
  doctors: Doctor[];
  posts: Post[];
  contents: Partial<Record<"intro" | "hotline", HomeContent>>;
};

/* Lịch bác sĩ: dạng dữ liệu lấy theo cách frontend gốc của backend đang đọc */
export type WorkDay = { weekday: number; start_time: string; end_time: string };
export type ApprovedLeave = { leave_date: string; session: LeaveSession };

export type DoctorWeekSchedule = {
  doctorId: number;
  doctorName: string;
  schedule: WorkDay[];
  approvedLeaves: ApprovedLeave[];
};

export type WeekSchedules = { weekStart: string; doctors: DoctorWeekSchedule[] };

export type LeaveRequest = {
  id: number;
  doctor_id: number;
  doctor_name: string;
  leave_date: string;
  session: LeaveSession;
  reason: string;
  status: LeaveStatus;
  reject_reason?: string | null;
  hasAppointments?: boolean;
  /** Tuần đó bác sĩ có quá 1 buổi nghỉ chưa bị từ chối (vượt quy định) */
  overWeeklyLimit?: boolean;
  /** Số buổi nghỉ chưa bị từ chối của bác sĩ trong cùng tuần */
  week_count?: number;
  created_at?: string;
};
