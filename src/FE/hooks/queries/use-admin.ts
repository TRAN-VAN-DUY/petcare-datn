import { useQuery, useQueryClient } from "@tanstack/react-query";
import { http } from "@/FE/services/http-client";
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
} from "@/FE/types";
import { mondayOf } from "@/FE/lib/date";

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
    queryFn: () => http.get<Appointment[]>("/admin/appointments", filter),
  });
}

/** Chi tiết lịch hẹn: dùng API nhóm Y tá (Admin dùng được) */
export function useAppointmentDetail(id: number | null) {
  return useQuery({
    queryKey: ["admin", "appointment", id],
    queryFn: () => http.get<AppointmentDetail>(`/staff/appointments/${id}`),
    enabled: id !== null,
  });
}

/** Bác sĩ đang nhận lịch (API công khai) */
export function usePublicDoctors() {
  return useQuery({ queryKey: ["public-doctors"], queryFn: () => http.get<Doctor[]>("/doctors") });
}

export function useCategories() {
  return useQuery({
    queryKey: ["public-categories"],
    queryFn: () => http.get<Category[]>("/categories"),
  });
}

export function useWeekSchedules(weekStart: string) {
  return useQuery({
    queryKey: ["admin", "schedules", weekStart],
    queryFn: () => http.get<WeekSchedules>("/staff/doctor-schedules", { weekStart }),
  });
}

export function useLeaves(status: LeaveStatus | "") {
  return useQuery({
    queryKey: ["admin", "leaves", status],
    queryFn: () => http.get<LeaveRequest[]>("/admin/leaves", { status }),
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
    queryFn: () => http.get<Service[]>("/admin/services", filter),
  });
}

export function useCustomers(filter: { keyword?: string; status?: string } = {}) {
  return useQuery({
    queryKey: ["admin", "customers", filter],
    queryFn: () => http.get<User[]>("/admin/customers", filter),
  });
}

export function useStaff(filter: { keyword?: string; status?: string } = {}) {
  return useQuery({
    queryKey: ["admin", "staff", filter],
    queryFn: () => http.get<User[]>("/admin/staff", filter),
  });
}

export function useAdminPets(keyword: string) {
  return useQuery({
    queryKey: ["admin", "pets", keyword],
    queryFn: () => http.get<Pet[]>("/admin/pets", { keyword }),
  });
}

export function useAdminPosts() {
  return useQuery({
    queryKey: ["admin", "posts"],
    queryFn: () => http.get<Post[]>("/admin/posts"),
  });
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
    queryFn: () => http.get<Review[]>("/admin/reviews", filter),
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
