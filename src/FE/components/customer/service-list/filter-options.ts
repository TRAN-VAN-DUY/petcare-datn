// Các lựa chọn lọc và sắp xếp của trang Dịch vụ

// Nhóm thời lượng theo dữ liệu thật của dịch vụ (phút)
export const durationBuckets = [
  { id: "short", label: "Tối đa 30 phút", test: (m: number) => m <= 30 },
  { id: "medium", label: "31 – 60 phút", test: (m: number) => m > 30 && m <= 60 },
  { id: "long", label: "Trên 60 phút", test: (m: number) => m > 60 },
] as const;

export const sortOptions = [
  { id: "default", label: "Theo nhóm dịch vụ" },
  { id: "price-asc", label: "Giá thấp đến cao" },
  { id: "price-desc", label: "Giá cao đến thấp" },
  { id: "duration-asc", label: "Thời gian ngắn nhất" },
  { id: "name", label: "Tên A – Z" },
] as const;
export type SortId = (typeof sortOptions)[number]["id"];

export type ServiceView = "grid" | "list";

export const PRICE_STEP = 50000;
