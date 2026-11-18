import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { customerService } from "@/FE/services/customer.service";
import { customerKeys } from "@/FE/hooks/queries/use-customer";
import { errorMessage } from "@/FE/lib/errors";
import type { Service } from "@/FE/types";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";

// Mảng rỗng dùng chung: nếu mỗi lần render tạo [] mới, các effect phụ thuộc danh sách sẽ chạy lại liên tục
const NO_SERVICES: Service[] = [];

/**
 * "Dịch vụ đã chọn" (đặc tả 3.1.5) của tài khoản khách đang đăng nhập, dùng chung cho mọi trang.
 * API: GET/POST /me/favorites, DELETE /me/favorites/{serviceId}. Chỉ tài khoản Khách dùng được.
 * Đặt lịch xong danh sách vẫn giữ nguyên để dùng lại cho bé cưng khác.
 */
export function useFavorites() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const isCustomer = canUseCustomerPages(user);
  const queryKey = customerKeys.favorites(user?.id);

  const query = useQuery({
    queryKey,
    enabled: isCustomer,
    queryFn: customerService.favorites,
  });
  const services = query.data ?? NO_SERVICES;
  const ids = services.map((s) => s.id);

  const isFavorite = (serviceId: number) => ids.includes(serviceId);

  const requireCustomer = () => {
    if (!user) {
      toast.error("Bạn đăng nhập để lưu dịch vụ đã chọn nhé.");
      void navigate({ to: "/dang-nhap", search: { returnTo: window.location.pathname } });
      return false;
    }
    if (!isCustomer) {
      toast.error("Danh sách dịch vụ đã chọn chỉ dành cho tài khoản khách.");
      return false;
    }
    return true;
  };

  /** Thêm hoặc bỏ một dịch vụ; truyền kèm dữ liệu dịch vụ để danh sách đổi ngay */
  const toggle = async (service: Service) => {
    if (!requireCustomer()) return;
    const was = ids.includes(service.id);
    qc.setQueryData<Service[]>(
      queryKey,
      was ? services.filter((s) => s.id !== service.id) : [...services, service],
    );
    try {
      if (was) await customerService.removeFavorite(service.id);
      else await customerService.addFavorite(service.id);
      toast.success(was ? "Đã bỏ khỏi dịch vụ đã chọn" : "Đã thêm vào dịch vụ đã chọn");
    } catch (error) {
      qc.setQueryData(queryKey, services);
      toast.error(errorMessage(error));
    }
    void qc.invalidateQueries({ queryKey: customerKeys.allFavorites });
  };

  /** Bỏ nhiều dịch vụ cùng lúc (nút "Xoá" trên thanh tổng ở trang Dịch vụ đã chọn) */
  const removeMany = async (serviceIds: number[]) => {
    if (!isCustomer || serviceIds.length === 0) return;
    qc.setQueryData<Service[]>(
      queryKey,
      services.filter((s) => !serviceIds.includes(s.id)),
    );
    const results = await Promise.allSettled(
      serviceIds.map((id) => customerService.removeFavorite(id)),
    );
    const failed = results.filter((r) => r.status === "rejected").length;
    if (failed) toast.error(`Chưa bỏ được ${failed} dịch vụ, bạn thử lại nhé.`);
    else toast.success(`Đã bỏ ${serviceIds.length} dịch vụ khỏi danh sách`);
    void qc.invalidateQueries({ queryKey: customerKeys.allFavorites });
  };

  return {
    services,
    ids,
    isLoading: isCustomer && query.isLoading,
    /** Đã tải xong danh sách từ máy chủ (khác isLoading: lúc chưa đăng nhập xong cũng là false) */
    isReady: isCustomer && query.isSuccess,
    isError: query.isError,
    refetch: query.refetch,
    isCustomer,
    isFavorite,
    toggle,
    removeMany,
  };
}
