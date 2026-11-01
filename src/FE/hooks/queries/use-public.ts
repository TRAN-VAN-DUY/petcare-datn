import { useQuery } from "@tanstack/react-query";
import { publicService, type ServiceFilters } from "@/FE/services/public.service";

export type { ServiceFilters };

// Các API công khai (không cần đăng nhập). Dùng chung cho trang khách.

export function useHome() {
  return useQuery({
    queryKey: ["public-home"],
    queryFn: publicService.home,
    staleTime: 60_000,
  });
}

export function useDoctors() {
  return useQuery({
    queryKey: ["public-doctors"],
    queryFn: publicService.doctors,
    staleTime: 60_000,
  });
}

export function usePosts(options: { pinned?: boolean } = {}) {
  return useQuery({
    queryKey: ["public-posts", options.pinned ? "pinned" : "all"],
    queryFn: () => publicService.posts(options.pinned),
    staleTime: 60_000,
  });
}

export function usePost(id: number | string | undefined) {
  return useQuery({
    queryKey: ["public-post", String(id)],
    queryFn: () => publicService.post(id!),
    enabled: id !== undefined && id !== "",
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["public-categories"],
    queryFn: publicService.categories,
    staleTime: 5 * 60_000,
  });
}

export function useServices(filters: ServiceFilters = {}) {
  return useQuery({
    queryKey: ["public-services", filters],
    queryFn: () => publicService.services(filters),
    staleTime: 60_000,
  });
}

export function useService(id: number | string | undefined) {
  return useQuery({
    queryKey: ["public-service", String(id)],
    queryFn: () => publicService.service(id!),
    enabled: id !== undefined && id !== "",
  });
}

export function useServiceReviews(
  id: number | string | undefined,
  options: { limit?: number; offset?: number } = {},
) {
  return useQuery({
    queryKey: ["public-service-reviews", String(id), options.limit ?? 10, options.offset ?? 0],
    queryFn: () => publicService.serviceReviews(id!, options.limit ?? 10, options.offset ?? 0),
    enabled: id !== undefined && id !== "",
  });
}
