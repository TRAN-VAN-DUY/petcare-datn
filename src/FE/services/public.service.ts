import { http } from "./http-client";
import type {
  Category,
  Doctor,
  HomeData,
  Post,
  PublicReview,
  ReviewSummary,
  Service,
} from "@/FE/types";

export type ServiceFilters = {
  keyword?: string | undefined;
  categoryId?: number | string | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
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
  serviceReviews: (id: number | string, limit = 10, offset = 0) =>
    http.get<{ summary: ReviewSummary; items: PublicReview[] }>(`/services/${id}/reviews`, {
      limit,
      offset,
    }),
};
