import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/FE/lib/api";
import type {
  Appointment,
  AppointmentDetail,
  AppointmentStatus,
  Category,
  Doctor,
  LeaveRequest,
  LeaveStatus,
  Pet,
  Post,
  Review,
  Service,
  User,
  WeekSchedules,
} from "@/FE/lib/api-types";
import { todayVN } from "@/FE/lib/format";

// Lịch làm việc mặc định theo đặc tả: Thứ 2 – Thứ 7, 08:00 – 16:00, Chủ nhật nghỉ
export const WEEKDAY_LABEL: Record<number, string> = {
  1: "Thứ 2",
  2: "Thứ 3",
  3: "Thứ 4",
  4: "Thứ 5",
  5: "Thứ 6",
  6: "Thứ 7",
  7: "Chủ nhật",
};

/* ---------- Ngày dạng YYYY-MM-DD theo giờ Việt Nam ---------- */

const pad = (n: number) => String(n).padStart(2, "0");

function fromIso(iso: string) {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function toIso(date: Date) {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function addDaysIso(iso: string, days: number) {
  const d = fromIso(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toIso(d);
}

/** Thứ Hai của tuần chứa ngày iso */
export function mondayOf(iso: string = todayVN()) {
  const weekday = fromIso(iso).getUTCDay() || 7;
  return addDaysIso(iso, 1 - weekday);
}

/** 1 = Thứ Hai … 7 = Chủ nhật */
export function weekdayOf(iso: string) {
  return fromIso(iso).getUTCDay() || 7;
}

export function shortDate(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

/* ---------- Truy vấn ---------- */

export type AppointmentFilter = {
  from?: string;
  to?: string;
  status?: AppointmentStatus | "";
  doctorId?: number | "";
  userId?: number | "";
  keyword?: string;
};

export function useAdminAppointments(filter: AppointmentFilter = {}) {
  return useQuery({
    queryKey: ["admin", "appointments", filter],
    queryFn: () => api.get<Appointment[]>("/admin/appointments", filter),
  });
}

/** Chi tiết lịch hẹn: dùng API nhóm Y tá (Admin dùng được) */
export function useAppointmentDetail(id: number | null) {
  return useQuery({
    queryKey: ["admin", "appointment", id],
    queryFn: () => api.get<AppointmentDetail>(`/staff/appointments/${id}`),
    enabled: id !== null,
  });
}

/** Bác sĩ đang nhận lịch (API công khai) */
export function usePublicDoctors() {
  return useQuery({ queryKey: ["public-doctors"], queryFn: () => api.get<Doctor[]>("/doctors") });
}

export function useCategories() {
  return useQuery({
    queryKey: ["public-categories"],
    queryFn: () => api.get<Category[]>("/categories"),
  });
}

export function useWeekSchedules(weekStart: string) {
  return useQuery({
    queryKey: ["admin", "schedules", weekStart],
    queryFn: () => api.get<WeekSchedules>("/staff/doctor-schedules", { weekStart }),
  });
}

export function useLeaves(status: LeaveStatus | "") {
  return useQuery({
    queryKey: ["admin", "leaves", status],
    queryFn: () => api.get<LeaveRequest[]>("/admin/leaves", { status }),
  });
}

/** Số đơn nghỉ chờ duyệt — hiện trên menu bên */
export function usePendingLeaveCount() {
  const q = useLeaves("PENDING");
  return q.data?.length ?? 0;
}

export function useAdminServices(filter: { keyword?: string; categoryId?: number | "" } = {}) {
  return useQuery({
    queryKey: ["admin", "services", filter],
    queryFn: () => api.get<Service[]>("/admin/services", filter),
  });
}

export function useCustomers(filter: { keyword?: string; status?: string } = {}) {
  return useQuery({
    queryKey: ["admin", "customers", filter],
    queryFn: () => api.get<User[]>("/admin/customers", filter),
  });
}

export function useStaff(filter: { keyword?: string; status?: string } = {}) {
  return useQuery({
    queryKey: ["admin", "staff", filter],
    queryFn: () => api.get<User[]>("/admin/staff", filter),
  });
}

export function useAdminPets(keyword: string) {
  return useQuery({
    queryKey: ["admin", "pets", keyword],
    queryFn: () => api.get<Pet[]>("/admin/pets", { keyword }),
  });
}

export function useAdminPosts() {
  return useQuery({ queryKey: ["admin", "posts"], queryFn: () => api.get<Post[]>("/admin/posts") });
}

export type ReviewFilter = {
  serviceId?: number | "";
  rating?: number | "";
  status?: "VISIBLE" | "HIDDEN" | "";
  keyword?: string;
};

export function useAdminReviews(filter: ReviewFilter) {
  return useQuery({
    queryKey: ["admin", "reviews", filter],
    queryFn: () => api.get<Review[]>("/admin/reviews", filter),
  });
}

/** Làm mới mọi dữ liệu admin (và dữ liệu công khai liên quan) sau khi sửa */
export function useAdminRefresh() {
  const qc = useQueryClient();
  return (...keys: string[]) => {
    for (const k of keys) {
      void qc.invalidateQueries({ queryKey: k.startsWith("public-") ? [k] : ["admin", k] });
    }
  };
}

export function matches(text: string, ...fields: (string | null | undefined)[]) {
  const q = text.trim().toLowerCase();
  if (!q) return true;
  return fields.some((f) => f?.toLowerCase().includes(q));
}

/** Gõ từ khoá xong 300ms mới gọi API */
export { useDebounced } from "@/FE/hooks/use-debounced";
