import { useQuery } from "@tanstack/react-query";
import { api } from "@/FE/lib/api";
import type {
  Category,
  Doctor,
  HomeData,
  Post,
  PublicReview,
  ReviewSummary,
  Service,
} from "@/FE/lib/api-types";

// Các API công khai (không cần đăng nhập). Dùng chung cho trang khách.

export type ServiceFilters = {
  keyword?: string | undefined;
  categoryId?: number | string | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
};

export function useHome() {
  return useQuery({
    queryKey: ["public-home"],
    queryFn: () => api.get<HomeData>("/home"),
    staleTime: 60_000,
  });
}

export function useDoctors() {
  return useQuery({
    queryKey: ["public-doctors"],
    queryFn: () => api.get<Doctor[]>("/doctors"),
    staleTime: 60_000,
  });
}

export function usePosts(options: { pinned?: boolean } = {}) {
  return useQuery({
    queryKey: ["public-posts", options.pinned ? "pinned" : "all"],
    queryFn: () => api.get<Post[]>("/posts", options.pinned ? { pinned: 1 } : undefined),
    staleTime: 60_000,
  });
}

export function usePost(id: number | string | undefined) {
  return useQuery({
    queryKey: ["public-post", String(id)],
    queryFn: () => api.get<Post>(`/posts/${id}`),
    enabled: id !== undefined && id !== "",
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["public-categories"],
    queryFn: () => api.get<Category[]>("/categories"),
    staleTime: 5 * 60_000,
  });
}

export function useServices(filters: ServiceFilters = {}) {
  return useQuery({
    queryKey: ["public-services", filters],
    queryFn: () =>
      api.get<Service[]>("/services", {
        keyword: filters.keyword?.trim(),
        categoryId: filters.categoryId,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
      }),
    staleTime: 60_000,
  });
}

export function useService(id: number | string | undefined) {
  return useQuery({
    queryKey: ["public-service", String(id)],
    queryFn: () => api.get<Service>(`/services/${id}`),
    enabled: id !== undefined && id !== "",
  });
}

export function useServiceReviews(
  id: number | string | undefined,
  options: { limit?: number; offset?: number } = {},
) {
  return useQuery({
    queryKey: ["public-service-reviews", String(id), options.limit ?? 10, options.offset ?? 0],
    queryFn: () =>
      api.get<{ summary: ReviewSummary; items: PublicReview[] }>(`/services/${id}/reviews`, {
        limit: options.limit ?? 10,
        offset: options.offset ?? 0,
      }),
    enabled: id !== undefined && id !== "",
  });
}
