import { http } from "./http-client";
import type {
  Category,
  Doctor,
  HomeData,
  Post,
  PublicReview,
  ReviewSummary,
  OftenBookedService,
  Service,
  ServiceReviewFilter,
} from "@/FE/types";

export type ServiceFilters = {
  keyword?: string | undefined;
  categoryId?: number | string | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
};

export type ServiceReviewPage = { summary: ReviewSummary; items: PublicReview[] };

/** GET /booking/slots: tổng thời lượng, tổng tiền và các giờ còn trống */
export type BookingSlots = {
  totalDuration: number;
  totalAmount: number;
  slots: { time: string; doctorCount?: number }[];
};

/** Các API công khai, không cần đăng nhập */
export const publicService = {
  home: () => http.get<HomeData>("/home"),
  doctors: () => http.get<Doctor[]>("/doctors"),
  posts: (pinned?: boolean) => http.get<Post[]>("/posts", pinned ? { pinned: 1 } : undefined),
  post: (id: number | string) => http.get<Post>(`/posts/${id}`),
  categories: () => http.get<Category[]>("/categories"),
  services: (filters: ServiceFilters = {}) =>
    http.get<Service[]>("/services", {
      keyword: filters.keyword?.trim(),
      categoryId: filters.categoryId,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
    }),
  service: (id: number | string) => http.get<Service>(`/services/${id}`),
  oftenBookedWith: (id: number | string, limit = 3) =>
    http.get<OftenBookedService[]>(`/services/${id}/often-with`, { limit }),
  serviceReviews: (id: number | string, limit = 10, offset = 0, filter: ServiceReviewFilter = {}) =>
    http.get<ServiceReviewPage>(`/services/${id}/reviews`, {
      limit,
      offset,
      ...(filter.rating ? { rating: filter.rating } : {}),
      ...(filter.withComment ? { withComment: 1 } : {}),
      ...(filter.sort && filter.sort !== "newest" ? { sort: filter.sort } : {}),
    }),
  // Đặt lịch: các giờ còn bác sĩ rảnh đủ lâu cho tổng thời lượng dịch vụ
  bookingSlots: (date: string, serviceIds: string) =>
    http.get<BookingSlots>("/booking/slots", { date, serviceIds }),
  // Bác sĩ nhận được toàn bộ khoảng thời gian đã chọn
  bookingDoctors: (date: string, startTime: string, serviceIds: string) =>
    http.get<Doctor[]>("/booking/doctors", { date, startTime, serviceIds }),
};
