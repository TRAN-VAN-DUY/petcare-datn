import { keepPreviousData, useInfiniteQuery, useQueries, useQuery } from "@tanstack/react-query";
import type { ServiceReviewFilter } from "@/FE/types";
import {
  publicService,
  type BookingSlots,
  type ServiceFilters,
  type ServiceReviewPage,
} from "@/FE/services/public.service";

export type { BookingSlots, ServiceFilters, ServiceReviewPage };

// Các API công khai (không cần đăng nhập). Dùng chung cho trang khách.

/** Khoá cache của dữ liệu công khai */
export const publicKeys = {
  home: ["public-home"] as const,
  doctors: ["public-doctors"] as const,
  posts: (pinned?: boolean) => ["public-posts", pinned ? "pinned" : "all"] as const,
  post: (id: number | string | undefined) => ["public-post", String(id)] as const,
  categories: ["public-categories"] as const,
  services: (filters: ServiceFilters) => ["public-services", filters] as const,
  service: (id: number | string | undefined) => ["public-service", String(id)] as const,
  oftenBookedWith: (id: number | string) => ["public-service-often-with", String(id)] as const,
  serviceReviews: (id: number | string | undefined, limit: number, offset: number) =>
    ["public-service-reviews", String(id), limit, offset] as const,
  serviceReviewPages: (id: number | string, filter: ServiceReviewFilter = {}, pageSize = 5) =>
    ["public-service-reviews-pages", id, filter, pageSize] as const,
  allBookingSlots: ["booking-slots"] as const,
  bookingSlots: (date: string, serviceIds: string) => ["booking-slots", date, serviceIds] as const,
  allBookingDoctors: ["booking-doctors"] as const,
  bookingDoctors: (date: string, slot: string, serviceIds: string) =>
    ["booking-doctors", date, slot, serviceIds] as const,
};

export function useHome() {
  return useQuery({
    queryKey: publicKeys.home,
    queryFn: publicService.home,
    staleTime: 60_000,
  });
}

export function useDoctors() {
  return useQuery({
    queryKey: publicKeys.doctors,
    queryFn: publicService.doctors,
    staleTime: 60_000,
  });
}

export function usePosts(options: { pinned?: boolean } = {}) {
  return useQuery({
    queryKey: publicKeys.posts(options.pinned),
    queryFn: () => publicService.posts(options.pinned),
    staleTime: 60_000,
  });
}

export function usePost(id: number | string | undefined) {
  return useQuery({
    queryKey: publicKeys.post(id),
    queryFn: () => publicService.post(id!),
    enabled: id !== undefined && id !== "",
  });
}

export function useCategories() {
  return useQuery({
    queryKey: publicKeys.categories,
    queryFn: publicService.categories,
    staleTime: 5 * 60_000,
  });
}

export function useServices(filters: ServiceFilters = {}) {
  return useQuery({
    queryKey: publicKeys.services(filters),
    queryFn: () => publicService.services(filters),
    staleTime: 60_000,
  });
}

export function useService(id: number | string | undefined) {
  return useQuery({
    queryKey: publicKeys.service(id),
    queryFn: () => publicService.service(id!),
    enabled: id !== undefined && id !== "",
  });
}

/** Dịch vụ hay được đặt kèm (đếm từ lịch hẹn thật). Lỗi thì không thử lại, trang dùng gợi ý cùng loại */
export function useOftenBookedWith(id: number | string) {
  return useQuery({
    queryKey: publicKeys.oftenBookedWith(id),
    queryFn: () => publicService.oftenBookedWith(id, 3),
    retry: false,
    staleTime: 5 * 60_000,
  });
}

export function useServiceReviews(
  id: number | string | undefined,
  options: { limit?: number; offset?: number } = {},
) {
  return useQuery({
    queryKey: publicKeys.serviceReviews(id, options.limit ?? 10, options.offset ?? 0),
    queryFn: () => publicService.serviceReviews(id!, options.limit ?? 10, options.offset ?? 0),
    enabled: id !== undefined && id !== "",
  });
}

/** Đánh giá của một dịch vụ, tải từng trang `pageSize` nhận xét (limit/offset), gọi fetchNextPage để tải tiếp */
export function useServiceReviewPages(
  id: number | string,
  pageSize: number,
  filter: ServiceReviewFilter = {},
) {
  return useInfiniteQuery({
    queryKey: publicKeys.serviceReviewPages(id, filter, pageSize),
    initialPageParam: 0,
    // Đổi bộ lọc vẫn giữ danh sách cũ trên màn hình tới khi có dữ liệu mới, không nháy trắng
    placeholderData: keepPreviousData,
    queryFn: ({ pageParam }) => publicService.serviceReviews(id, pageSize, pageParam, filter),
    getNextPageParam: (last, pages) =>
      last.items.length < pageSize ? undefined : pages.length * pageSize,
  });
}

/**
 * Nhận xét thật của khách. API chưa có danh sách nhận xét chung nên lấy theo từng dịch vụ
 * đã có lượt đánh giá (GET /services/{id}/reviews), gộp lại và xếp mới nhất lên trước.
 * Nhận xét bị Admin ẩn không được API trả về.
 */
export function useLatestReviews() {
  const { data: services, isLoading } = useServices();
  const rated = (services ?? []).filter((s) => s.rating_count > 0);
  const results = useQueries({
    queries: rated.map((s) => ({
      queryKey: publicKeys.serviceReviews(s.id, 10, 0),
      queryFn: () => publicService.serviceReviews(s.id, 10, 0),
      staleTime: 60_000,
    })),
  });
  const reviews = results
    .flatMap((r) => r.data?.items ?? [])
    .sort((x, y) => y.created_at.localeCompare(x.created_at))
    .slice(0, 16);
  // Điểm trung bình tính trên mọi lượt đánh giá của các dịch vụ (rating_avg × rating_count)
  const totalCount = rated.reduce((sum, s) => sum + s.rating_count, 0);
  const average = totalCount
    ? rated.reduce((sum, s) => sum + Number(s.rating_avg ?? 0) * s.rating_count, 0) / totalCount
    : 0;
  const loading = isLoading || results.some((r) => r.isLoading);
  return { reviews, average, totalCount, loading };
}

/** Các giờ còn bác sĩ rảnh trong ngày cho danh sách dịch vụ (serviceIds dạng "1,2,3") */
export function useBookingSlots(date: string, serviceIds: string, enabled: boolean) {
  return useQuery<BookingSlots>({
    queryKey: publicKeys.bookingSlots(date, serviceIds),
    enabled,
    retry: 1,
    queryFn: () => publicService.bookingSlots(date, serviceIds),
  });
}

/** Bác sĩ rảnh suốt khoảng thời gian bắt đầu từ `slot` */
export function useBookingDoctors(
  date: string,
  slot: string,
  serviceIds: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: publicKeys.bookingDoctors(date, slot, serviceIds),
    enabled,
    retry: 1,
    queryFn: () => publicService.bookingDoctors(date, slot, serviceIds),
  });
}
