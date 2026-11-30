import { hashKey, type QueryClient, type QueryKey } from "@tanstack/react-query";

/**
 * Lưu tạm dữ liệu công khai (trang chủ, danh mục, danh sách dịch vụ, bài viết) vào localStorage.
 * Tải lại trang thì hiện ngay dữ liệu lần trước (số liệu, ảnh dịch vụ, đoạn giới thiệu), đồng thời vẫn gọi API
 * lấy bản mới và thay vào khi về. Chỉ lưu dữ liệu ai cũng xem được, KHÔNG lưu dữ liệu cá nhân (lịch hẹn, thú cưng...).
 *
 * Nạp lại sau khi trang đã hydrate (không nạp lúc dựng HTML) để HTML máy chủ và máy khách khớp nhau.
 */
const PREFIX = "petcare-public-cache:";
const MAX_AGE_MS = 24 * 60 * 60 * 1000; // dữ liệu cũ hơn 1 ngày thì bỏ, chờ API

const PERSISTED: QueryKey[] = [
  ["public-home"],
  ["public-categories"],
  ["public-services", {}],
  ["public-posts", "all"],
];

const storageKey = (key: QueryKey) => PREFIX + hashKey(key);

/** Nạp dữ liệu đã lưu vào bộ nhớ đệm và tự lưu lại mỗi khi API trả bản mới. Trả về hàm hủy theo dõi. */
export function startPublicCache(queryClient: QueryClient) {
  try {
    for (const key of PERSISTED) {
      if (queryClient.getQueryData(key) !== undefined) continue;
      const raw = localStorage.getItem(storageKey(key));
      if (!raw) continue;
      const saved = JSON.parse(raw) as { at: number; data: unknown };
      if (Date.now() - saved.at > MAX_AGE_MS) continue;
      // updatedAt = lúc lưu: dữ liệu được coi là cũ nên query vẫn gọi API lấy bản mới
      queryClient.setQueryData(key, saved.data, { updatedAt: saved.at });
    }
  } catch {
    // localStorage bị chặn (chế độ ẩn danh...) hoặc dữ liệu hỏng: bỏ qua, chờ API như bình thường
  }

  const wanted = new Set(PERSISTED.map(hashKey));
  return queryClient.getQueryCache().subscribe((event) => {
    if (event.type !== "updated" || event.action.type !== "success") return;
    const { query } = event;
    if (!wanted.has(query.queryHash) || query.state.data === undefined) return;
    try {
      localStorage.setItem(
        storageKey(query.queryKey),
        JSON.stringify({ at: query.state.dataUpdatedAt, data: query.state.data }),
      );
    } catch {
      // hết dung lượng hoặc bị chặn: bỏ qua
    }
  });
}
