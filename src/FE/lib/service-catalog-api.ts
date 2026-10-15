import { supabase } from "@/integrations/supabase/client";
import type { ServiceSummary } from "@/FE/lib/service-detail-api";

// Ảnh dịch vụ: ảnh chụp thật từ Pexels (nguồn ghi ở public/petcare-images/webp/NGUON-ANH.txt).
// TODO: thay bằng ảnh chụp tại PetCare khi có.
export const MOCK_SERVICES: ServiceSummary[] = [
  { id: "mock-kham-tong-quat", name: "Khám tổng quát", category: "Khám và điều trị", description: "Kiểm tra toàn thân, cân nặng, răng miệng và tư vấn dinh dưỡng.", price: 250000, duration_minutes: 30, image_url: "/petcare-images/webp/dv-01-kham-tong-quat.webp" },
  { id: "mock-kham-da-lieu", name: "Khám da liễu", category: "Khám và điều trị", description: "Soi da, kiểm tra ký sinh trùng và tìm nguyên nhân ngứa, rụng lông.", price: 320000, duration_minutes: 40, image_url: "/petcare-images/webp/dv-02-kham-da-lieu.webp" },
  { id: "mock-kham-tieu-hoa", name: "Khám tiêu hoá", category: "Khám và điều trị", description: "Đánh giá tình trạng nôn, tiêu chảy, bỏ ăn và sờ nắn ổ bụng.", price: 320000, duration_minutes: 40, image_url: "/petcare-images/webp/dv-03-kham-tieu-hoa.webp" },
  { id: "mock-tiem-phong", name: "Tiêm phòng", category: "Phòng bệnh", description: "Vắc-xin cho chó mèo, có sổ tiêm và lịch nhắc mũi tiếp theo.", price: 180000, duration_minutes: 15, image_url: "/petcare-images/webp/dv-04-tiem-phong.webp" },
  { id: "mock-tay-giun", name: "Tẩy giun và phòng ve rận", category: "Phòng bệnh", description: "Tẩy giun theo cân nặng và nhỏ gáy phòng ve, bọ chét, ghẻ.", price: 150000, duration_minutes: 15, image_url: "/petcare-images/webp/dv-05-tay-giun-ve-ran.webp" },
  { id: "mock-xet-nghiem-mau", name: "Xét nghiệm máu tổng quát", category: "Xét nghiệm và chẩn đoán", description: "Công thức máu và sinh hoá, trả kết quả trong 45 phút.", price: 350000, duration_minutes: 45, image_url: "/petcare-images/webp/dv-06-xet-nghiem-mau.webp" },
  { id: "mock-sieu-am", name: "Siêu âm ổ bụng", category: "Xét nghiệm và chẩn đoán", description: "Kiểm tra gan, thận, bàng quang, tử cung và đường ruột.", price: 400000, duration_minutes: 30, image_url: "/petcare-images/webp/dv-07-sieu-am.webp" },
  { id: "mock-x-quang", name: "Chụp X-quang", category: "Xét nghiệm và chẩn đoán", description: "Chụp xương, lồng ngực hoặc ổ bụng, đọc kết quả tại chỗ.", price: 300000, duration_minutes: 30, image_url: "/petcare-images/webp/dv-08-x-quang.webp" },
  { id: "mock-tam-goi", name: "Tắm gội và cắt tỉa", category: "Làm đẹp và chăm sóc", description: "Tắm, sấy, vệ sinh tai, cắt móng và tạo kiểu theo giống.", price: 200000, duration_minutes: 60, image_url: "/petcare-images/webp/dv-09-tam-goi-cat-tia.webp" },
  { id: "mock-rang-mieng", name: "Chăm sóc răng miệng", category: "Làm đẹp và chăm sóc", description: "Cạo vôi răng, đánh bóng và kiểm tra lợi dưới gây mê ngắn.", price: 750000, duration_minutes: 60, image_url: "/petcare-images/webp/dv-10-rang-mieng.webp" },
  { id: "mock-triet-san", name: "Triệt sản", category: "Phẫu thuật", description: "Phẫu thuật có gây mê hô hấp, theo dõi nhịp tim và hậu phẫu.", price: 1200000, duration_minutes: 90, image_url: "/petcare-images/webp/dv-11-triet-san.webp" },
  { id: "mock-be-cao-tuoi", name: "Chăm sóc bé cao tuổi", category: "Phòng bệnh", description: "Gói kiểm tra định kỳ cho chó mèo trên 7 tuổi.", price: 900000, duration_minutes: 90, image_url: "/petcare-images/webp/dv-12-be-cao-tuoi.webp" },
];

const apiBaseUrl = import.meta.env.VITE_SERVICE_CATALOG_API_URL as string | undefined;

export async function fetchServiceCatalog(): Promise<ServiceSummary[]> {
  if (apiBaseUrl) {
    const response = await fetch(apiBaseUrl);
    if (!response.ok) throw new Error("Không tải được danh sách dịch vụ.");
    return (await response.json()) as ServiceSummary[];
  }

  const { data, error } = await supabase
    .from("services")
    .select("id,name,category,description,price,duration_minutes,image_url")
    .eq("is_active", true)
    .order("category");
  if (error) throw error;
  return data?.length ? data : MOCK_SERVICES;
}

const CACHE_KEY = "petcare-services-cache";

function readCachedCatalog(): ServiceSummary[] | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const saved = JSON.parse(window.localStorage.getItem(CACHE_KEY) ?? "null") as unknown;
    return Array.isArray(saved) && saved.length ? (saved as ServiceSummary[]) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Cấu hình dùng chung cho mọi nơi cần danh sách dịch vụ (trang Dịch vụ, Yêu thích, Đặt lịch).
 * Lần gọi đầu tới máy chủ mất khoảng 1–1,5 giây, nên hiện ngay danh sách đã lưu từ lần trước
 * (chưa có thì dùng dịch vụ mẫu), rồi thay bằng dữ liệu mới khi máy chủ trả về.
 */
export const serviceCatalogQuery = {
  queryKey: ["services"],
  queryFn: async () => {
    const list = await fetchServiceCatalog();
    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(list));
    } catch {
      // Không lưu được bộ nhớ đệm: lần sau vẫn tải bình thường
    }
    return list;
  },
  placeholderData: () => readCachedCatalog() ?? MOCK_SERVICES,
  // Trong 5 phút không gọi lại máy chủ khi chuyển qua lại giữa các trang
  staleTime: 5 * 60_000,
};