import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/FE/hooks/useAuth";

// Dịch vụ thật trong CSDL có id dạng UUID và lưu vào bảng favorites của Supabase.
// Dịch vụ mẫu (id "mock-...") chưa có trong bảng services nên bảng favorites từ chối (khoá ngoại);
// những dịch vụ này được lưu tạm trong trình duyệt, tách riêng theo từng tài khoản.
// TODO: khi bảng services có dữ liệu thật thì mọi lượt yêu thích sẽ đi thẳng vào Supabase.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const localKey = (userId: string) => `petcare-favorites:${userId}`;
// Mảng rỗng dùng chung: nếu mỗi lần render tạo [] mới, các effect phụ thuộc ids sẽ chạy lại liên tục
const NO_FAVORITES: string[] = [];

function readLocal(userId: string): string[] {
  try {
    const saved = JSON.parse(window.localStorage.getItem(localKey(userId)) ?? "[]") as unknown;
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function writeLocal(userId: string, ids: string[]) {
  try {
    window.localStorage.setItem(localKey(userId), JSON.stringify(ids));
  } catch {
    // Trình duyệt chặn bộ nhớ: bỏ qua, trái tim vẫn đổi trong phiên này
  }
}

/** Danh sách dịch vụ yêu thích của tài khoản đang đăng nhập, dùng chung cho mọi trang. */
export function useFavorites() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const queryKey = ["favorites", user?.id];

  const { data: ids = NO_FAVORITES, isLoading } = useQuery({
    queryKey,
    enabled: !!user,
    queryFn: async () => {
      const local = readLocal(user!.id);
      const { data, error } = await supabase.from("favorites").select("service_id");
      const remote = error ? [] : data.map((row) => row.service_id);
      return Array.from(new Set([...remote, ...local]));
    },
  });

  const isFavorite = (serviceId: string) => ids.includes(serviceId);

  const toggle = async (serviceId: string) => {
    if (!user) {
      toast.error("Bạn cần đăng nhập để lưu dịch vụ yêu thích.");
      void navigate({ to: "/dang-nhap", search: { returnTo: window.location.pathname } });
      return;
    }

    const was = ids.includes(serviceId);
    // Đổi màu trái tim ngay, lưu xong mới báo; lỗi thì trả lại như cũ
    qc.setQueryData(queryKey, was ? ids.filter((id) => id !== serviceId) : [...ids, serviceId]);

    let failed = false;
    if (UUID.test(serviceId)) {
      const result = was
        ? await supabase.from("favorites").delete().eq("service_id", serviceId).eq("user_id", user.id)
        : await supabase.from("favorites").insert({ service_id: serviceId, user_id: user.id });
      failed = !!result.error;
    } else {
      const local = readLocal(user.id);
      writeLocal(user.id, was ? local.filter((id) => id !== serviceId) : Array.from(new Set([...local, serviceId])));
    }

    if (failed) {
      qc.setQueryData(queryKey, ids);
      toast.error("Không lưu được, vui lòng thử lại.");
      return;
    }
    toast.success(was ? "Đã bỏ khỏi dịch vụ yêu thích" : "Đã thêm vào dịch vụ yêu thích");
    void qc.invalidateQueries({ queryKey: ["favorites"] });
  };

  // Bỏ nhiều dịch vụ khỏi yêu thích cùng lúc (nút "Xóa" trên thanh tổng ở trang Yêu thích)
  const removeMany = async (serviceIds: string[]) => {
    if (!user || serviceIds.length === 0) return;
    qc.setQueryData(queryKey, ids.filter((id) => !serviceIds.includes(id)));

    const remoteIds = serviceIds.filter((id) => UUID.test(id));
    const result = remoteIds.length
      ? await supabase.from("favorites").delete().in("service_id", remoteIds).eq("user_id", user.id)
      : { error: null };

    if (result.error) {
      qc.setQueryData(queryKey, ids);
      toast.error("Không xoá được, vui lòng thử lại.");
      return;
    }
    writeLocal(user.id, readLocal(user.id).filter((id) => !serviceIds.includes(id)));
    toast.success(`Đã bỏ ${serviceIds.length} dịch vụ khỏi yêu thích`);
    void qc.invalidateQueries({ queryKey: ["favorites"] });
  };

  return { ids, isLoading, isFavorite, toggle, removeMany };
}
