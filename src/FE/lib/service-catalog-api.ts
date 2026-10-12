import { supabase } from "@/integrations/supabase/client";
import type { ServiceSummary } from "@/FE/lib/service-detail-api";

export const MOCK_SERVICES: ServiceSummary[] = [
  { id: "mock-kham-tong-quat", name: "Khám tổng quát", category: "Khám và điều trị", description: "Kiểm tra toàn thân, cân nặng, răng miệng và tư vấn dinh dưỡng.", price: 250000, duration_minutes: 30, image_url: "/petcare-images/png/dv-01-kham-tong-quat.png" },
  { id: "mock-kham-da-lieu", name: "Khám da liễu", category: "Khám và điều trị", description: "Soi da, kiểm tra ký sinh trùng và tìm nguyên nhân ngứa, rụng lông.", price: 320000, duration_minutes: 40, image_url: "/petcare-images/png/dv-02-kham-da-lieu.png" },
  { id: "mock-kham-tieu-hoa", name: "Khám tiêu hoá", category: "Khám và điều trị", description: "Đánh giá tình trạng nôn, tiêu chảy, bỏ ăn và sờ nắn ổ bụng.", price: 320000, duration_minutes: 40, image_url: "/petcare-images/png/dv-03-kham-tieu-hoa.png" },
  { id: "mock-tiem-phong", name: "Tiêm phòng", category: "Phòng bệnh", description: "Vắc-xin cho chó mèo, có sổ tiêm và lịch nhắc mũi tiếp theo.", price: 180000, duration_minutes: 15, image_url: "/petcare-images/png/dv-04-tiem-phong.png" },
  { id: "mock-tay-giun", name: "Tẩy giun và phòng ve rận", category: "Phòng bệnh", description: "Tẩy giun theo cân nặng và nhỏ gáy phòng ve, bọ chét, ghẻ.", price: 150000, duration_minutes: 15, image_url: "/petcare-images/png/dv-05-tay-giun-ve-ran.png" },
  { id: "mock-xet-nghiem-mau", name: "Xét nghiệm máu tổng quát", category: "Xét nghiệm và chẩn đoán", description: "Công thức máu và sinh hoá, trả kết quả trong 45 phút.", price: 350000, duration_minutes: 45, image_url: "/petcare-images/png/dv-06-xet-nghiem-mau.png" },
  { id: "mock-sieu-am", name: "Siêu âm ổ bụng", category: "Xét nghiệm và chẩn đoán", description: "Kiểm tra gan, thận, bàng quang, tử cung và đường ruột.", price: 400000, duration_minutes: 30, image_url: "/petcare-images/png/dv-07-sieu-am.png" },
  { id: "mock-x-quang", name: "Chụp X-quang", category: "Xét nghiệm và chẩn đoán", description: "Chụp xương, lồng ngực hoặc ổ bụng, đọc kết quả tại chỗ.", price: 300000, duration_minutes: 30, image_url: "/petcare-images/png/dv-08-x-quang.png" },
  { id: "mock-tam-goi", name: "Tắm gội và cắt tỉa", category: "Làm đẹp và chăm sóc", description: "Tắm, sấy, vệ sinh tai, cắt móng và tạo kiểu theo giống.", price: 200000, duration_minutes: 60, image_url: "/petcare-images/png/dv-09-tam-goi-cat-tia.png" },
  { id: "mock-rang-mieng", name: "Chăm sóc răng miệng", category: "Làm đẹp và chăm sóc", description: "Cạo vôi răng, đánh bóng và kiểm tra lợi dưới gây mê ngắn.", price: 750000, duration_minutes: 60, image_url: "/petcare-images/png/dv-10-rang-mieng.png" },
  { id: "mock-triet-san", name: "Triệt sản", category: "Phẫu thuật", description: "Phẫu thuật có gây mê hô hấp, theo dõi nhịp tim và hậu phẫu.", price: 1200000, duration_minutes: 90, image_url: "/petcare-images/png/dv-11-triet-san.png" },
  { id: "mock-be-cao-tuoi", name: "Chăm sóc bé cao tuổi", category: "Phòng bệnh", description: "Gói kiểm tra định kỳ cho chó mèo trên 7 tuổi.", price: 900000, duration_minutes: 90, image_url: "/petcare-images/png/dv-12-be-cao-tuoi.png" },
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
    .select("id,name,category,description,price,duration_minutes")
    .eq("is_active", true)
    .order("category");
  if (error) throw error;
  return data?.length ? data : MOCK_SERVICES;
}