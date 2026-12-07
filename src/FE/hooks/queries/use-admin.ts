import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import {
  adminService,
  type AccountFilter,
  type AppointmentFilter,
  type ReviewFilter,
  type ServiceFilter,
  type ServiceInput,
  type PostInput,
  type StaffCreateInput,
  type StaffUpdateInput,
  type WorkHoursInput,
} from "@/FE/services/admin.service";
import type { AccountStatus, AppointmentStatus, LeaveStatus, Review } from "@/FE/types";

export type { AppointmentFilter, ReviewFilter };

/* ---------- Khoá cache ---------- */

/**
 * Khoá cache của trang quản trị. Dữ liệu admin nằm dưới ["admin", ...];
 * dữ liệu công khai dùng chung với trang khách có khoá ["public-..."].
 */
export const adminKeys = {
  appointments: (filter: AppointmentFilter) => ["admin", "appointments", filter] as const,
  bellAppointments: (from: string) => ["admin", "appointments", "bell", from] as const,
  appointment: (id: number | null) => ["admin", "appointment", id] as const,
  schedules: (weekStart: string) => ["admin", "schedules", weekStart] as const,
  leaves: (status: LeaveStatus | "") => ["admin", "leaves", status] as const,
  services: (filter: ServiceFilter) => ["admin", "services", filter] as const,
  customers: (filter: AccountFilter) => ["admin", "customers", filter] as const,
  customer: (id: number) => ["admin", "customer", id] as const,
  staff: (filter: AccountFilter) => ["admin", "staff", filter] as const,
  pets: (keyword: string) => ["admin", "pets", keyword] as const,
  pet: (id: number) => ["admin", "pet", id] as const,
  posts: () => ["admin", "posts"] as const,
  reviews: (filter: ReviewFilter) => ["admin", "reviews", filter] as const,
  publicDoctors: () => ["public-doctors"] as const,
  publicCategories: () => ["public-categories"] as const,
  /** Cả nhóm theo tên: "services" → ["admin", "services"], "public-home" → ["public-home"] */
  group: (name: string) => (name.startsWith("public-") ? [name] : ["admin", name]),
};

/** Làm mới các nhóm dữ liệu theo tên (xem adminKeys.group) */
function invalidate(qc: QueryClient, ...names: string[]) {
  for (const k of names) void qc.invalidateQueries({ queryKey: adminKeys.group(k) });
}

/* ---------- Truy vấn ---------- */

export function useAdminAppointments(filter: AppointmentFilter = {}) {
  return useQuery({
    queryKey: adminKeys.appointments(filter),
    // Đổi bộ lọc: giữ dữ liệu cũ trên bảng trong lúc tải, không thay cả bảng bằng ô đang tải
    placeholderData: keepPreviousData,
    queryFn: () => adminService.appointments(filter),
  });
}

/** Chi tiết lịch hẹn: dùng API nhóm Y tá (Admin dùng được) */
export function useAppointmentDetail(id: number | null) {
  return useQuery({
    queryKey: adminKeys.appointment(id),
    queryFn: () => adminService.appointmentDetail(id!),
    enabled: id !== null,
  });
}

/** Bác sĩ đang nhận lịch (API công khai) */
export function usePublicDoctors() {
  return useQuery({ queryKey: adminKeys.publicDoctors(), queryFn: adminService.doctors });
}

export function useCategories() {
  return useQuery({ queryKey: adminKeys.publicCategories(), queryFn: adminService.categories });
}

export function useWeekSchedules(weekStart: string) {
  return useQuery({
    queryKey: adminKeys.schedules(weekStart),
    queryFn: () => adminService.weekSchedules(weekStart),
  });
}

export function useLeaves(status: LeaveStatus | "") {
  return useQuery({
    queryKey: adminKeys.leaves(status),
    // Đổi bộ lọc: giữ dữ liệu cũ trên bảng trong lúc tải, không thay cả bảng bằng ô đang tải
    placeholderData: keepPreviousData,
    queryFn: () => adminService.leaves(status),
  });
}

/** Số đơn nghỉ chờ duyệt — hiện trên menu bên */
export function usePendingLeaveCount() {
  const q = useLeaves("PENDING");
  return q.data?.length ?? 0;
}

/** Tuỳ chọn hỏi lại định kỳ của chuông thông báo */
type PollOptions = { enabled: boolean; refetchInterval: number; refetchOnWindowFocus: boolean };

/** Lịch hẹn cho chuông thông báo của admin (ngày khám từ `from` trở đi) */
export function useAdminBellAppointments(from: string, poll: PollOptions) {
  return useQuery({
    ...poll,
    queryKey: adminKeys.bellAppointments(from),
    queryFn: () => adminService.appointments({ from }),
  });
}

/** Đơn nghỉ chờ duyệt cho chuông thông báo (chung khoá cache với useLeaves("PENDING")) */
export function useAdminBellLeaves(poll: PollOptions) {
  return useQuery({
    ...poll,
    queryKey: adminKeys.leaves("PENDING"),
    queryFn: () => adminService.leaves("PENDING"),
  });
}

export function useAdminServices(filter: ServiceFilter = {}) {
  return useQuery({
    queryKey: adminKeys.services(filter),
    // Đổi bộ lọc: giữ dữ liệu cũ trên bảng trong lúc tải, không thay cả bảng bằng ô đang tải
    placeholderData: keepPreviousData,
    queryFn: () => adminService.services(filter),
  });
}

export function useCustomers(filter: AccountFilter = {}) {
  return useQuery({
    queryKey: adminKeys.customers(filter),
    // Đổi bộ lọc: giữ dữ liệu cũ trên bảng trong lúc tải, không thay cả bảng bằng ô đang tải
    placeholderData: keepPreviousData,
    queryFn: () => adminService.customers(filter),
  });
}

export function useCustomerDetail(id: number) {
  return useQuery({ queryKey: adminKeys.customer(id), queryFn: () => adminService.customer(id) });
}

export function useStaff(filter: AccountFilter = {}) {
  return useQuery({
    queryKey: adminKeys.staff(filter),
    // Đổi bộ lọc: giữ dữ liệu cũ trên bảng trong lúc tải, không thay cả bảng bằng ô đang tải
    placeholderData: keepPreviousData,
    queryFn: () => adminService.staff(filter),
  });
}

export function useAdminPets(keyword: string) {
  return useQuery({
    queryKey: adminKeys.pets(keyword),
    // Đổi bộ lọc: giữ dữ liệu cũ trên bảng trong lúc tải, không thay cả bảng bằng ô đang tải
    placeholderData: keepPreviousData,
    queryFn: () => adminService.pets(keyword),
  });
}

export function usePetDetail(id: number) {
  return useQuery({ queryKey: adminKeys.pet(id), queryFn: () => adminService.pet(id) });
}

export function useAdminPosts() {
  return useQuery({ queryKey: adminKeys.posts(), queryFn: adminService.posts });
}

export function useAdminReviews(filter: ReviewFilter) {
  return useQuery({
    queryKey: adminKeys.reviews(filter),
    // Đổi bộ lọc: giữ dữ liệu cũ trên bảng trong lúc tải, không thay cả bảng bằng ô đang tải
    placeholderData: keepPreviousData,
    queryFn: () => adminService.reviews(filter),
  });
}

/** Làm mới mọi dữ liệu admin (và dữ liệu công khai liên quan) sau khi sửa */
export function useAdminRefresh() {
  const qc = useQueryClient();
  return (...keys: string[]) => invalidate(qc, ...keys);
}

/* ---------- Thao tác ghi ---------- */

/** Lịch hẹn: sau khi đổi thì làm mới danh sách và chi tiết lịch đó */
function useAppointmentWrite<T>(
  mutationFn: (vars: T) => Promise<unknown>,
  idOf: (vars: T) => number,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: adminKeys.appointment(idOf(vars)) });
      invalidate(qc, "appointments");
    },
  });
}

export function useUpdateAppointmentStatusMutation() {
  return useAppointmentWrite(
    (v: { id: number; status: AppointmentStatus; cancelReason?: string }) =>
      adminService.updateAppointmentStatus(v.id, v.status, v.cancelReason),
    (v) => v.id,
  );
}

export function useCheckInMutation() {
  return useAppointmentWrite(adminService.checkIn, (id) => id);
}

/** Tạo mã QR chuyển khoản tại quầy; mutateAsync trả về thông tin QR */
export function useCreatePaymentQrMutation() {
  return useMutation({ mutationFn: adminService.createPaymentQr });
}

/** Xác nhận đã nhận tiền tại quầy */
export function useConfirmPaymentMutation() {
  return useAppointmentWrite(adminService.confirmPayment, (id) => id);
}

export function useUpdateDoctorScheduleMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { doctorId: number; days: WorkHoursInput }) =>
      adminService.updateDoctorSchedule(v.doctorId, v.days),
    onSuccess: () => invalidate(qc, "schedules"),
  });
}

/** Duyệt hoặc từ chối đơn nghỉ */
export function useReviewLeaveMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      id: number;
      status: "APPROVED" | "REJECTED";
      rejectReason?: string | undefined;
    }) => adminService.reviewLeave(v.id, v.status, v.rejectReason),
    onSuccess: () => invalidate(qc, "leaves", "schedules"),
  });
}

export function useCreateCategoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminService.createCategory,
    onSuccess: () => invalidate(qc, "public-categories"),
  });
}

/** Thêm (id = null) hoặc sửa dịch vụ */
export function useSaveServiceMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number | null; input: ServiceInput }) =>
      v.id === null
        ? adminService.createService(v.input)
        : adminService.updateService(v.id, v.input),
    onSuccess: () => invalidate(qc, "services", "public-services", "public-home"),
  });
}

/** Khoá hoặc mở khoá tài khoản khách */
export function useUpdateCustomerStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number; status: AccountStatus }) =>
      adminService.updateCustomerStatus(v.id, v.status),
    onSuccess: (_data, v) => {
      void qc.invalidateQueries({ queryKey: adminKeys.customer(v.id) });
      invalidate(qc, "customers");
    },
  });
}

/** Tìm tài khoản theo email khi thêm nhân viên; mutateAsync trả về tài khoản hoặc null */
export function useLookupUserMutation() {
  return useMutation({ mutationFn: adminService.lookupUser });
}

/** Thêm hoặc sửa tài khoản nhân viên */
export function useSaveStaffMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      v: { id: number; input: StaffUpdateInput } | { id: null; input: StaffCreateInput },
    ) =>
      v.id === null ? adminService.createStaff(v.input) : adminService.updateStaff(v.id, v.input),
    onSuccess: () => invalidate(qc, "staff", "customers", "public-doctors", "public-home"),
  });
}

/** Thêm (id = null) hoặc sửa bài viết */
export function useSavePostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number | null; input: PostInput }) =>
      v.id === null ? adminService.createPost(v.input) : adminService.updatePost(v.id, v.input),
    onSuccess: () => invalidate(qc, "posts", "public-posts", "public-home"),
  });
}

export function useDeletePostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminService.deletePost,
    onSuccess: () => invalidate(qc, "posts", "public-posts", "public-home"),
  });
}

/** Ẩn hoặc hiện lại đánh giá */
export function useUpdateReviewStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number; status: Review["status"] }) =>
      adminService.updateReviewStatus(v.id, v.status),
    onSuccess: () =>
      invalidate(qc, "reviews", "public-service-reviews", "public-services", "public-home"),
  });
}
