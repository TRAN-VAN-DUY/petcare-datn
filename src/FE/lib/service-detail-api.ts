import { supabase } from "@/integrations/supabase/client";
import { MOCK_SERVICES } from "@/FE/lib/service-catalog-api";

export type ServiceSummary = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  duration_minutes: number;
  image_url?: string | null;
};

export type ServiceDetailResponse = {
  service: ServiceSummary;
  gallery: string[];
  description: string[];
  when: string[];
  steps: { title: string; description: string }[];
  prep: string;
  reviews: { author: string; pet: string; date?: string; content: string }[];
  doctors: { id: string; name: string; experience: number; specialty: string; photoUrl?: string | null }[];
  related: ServiceSummary[];
};

const apiBaseUrl = import.meta.env.VITE_SERVICE_DETAIL_API_URL as string | undefined;

// Ảnh phụ trong thư viện ảnh chi tiết dịch vụ: ảnh chụp thật (Pexels), cảnh phòng khám chung.
// TODO: thay bằng ảnh chụp tại PetCare cho từng dịch vụ khi có.
const GALLERY_EXTRAS = [
  "/petcare-images/webp/dv-13-phong-kham.webp",
  "/petcare-images/webp/dv-14-kham-mat.webp",
  "/petcare-images/webp/dv-15-bac-si-va-be.webp",
];

function mockGallery(service: ServiceSummary): string[] {
  const primary = service.image_url ?? GALLERY_EXTRAS[0]!;
  return [primary, ...GALLERY_EXTRAS.filter((image) => image !== primary)].slice(0, 4);
}

export async function fetchServiceDetail(serviceId: string): Promise<ServiceDetailResponse> {
  if (apiBaseUrl) {
    const response = await fetch(`${apiBaseUrl.replace(/\/$/, "")}/${encodeURIComponent(serviceId)}`);
    if (!response.ok) throw new Error("Không tải được chi tiết dịch vụ.");
    return (await response.json()) as ServiceDetailResponse;
  }

  const { data: service, error } = await supabase
    .from("services")
    .select("id,name,category,description,price,duration_minutes,image_url")
    .eq("id", serviceId)
    .single();
  if (error || !service) {
    const mockService = MOCK_SERVICES.find((item) => item.id === serviceId);
    if (!mockService) throw error ?? new Error("Không tìm thấy dịch vụ.");
    return {
      service: mockService,
      gallery: mockGallery(mockService),
      description: mockService.description ? [mockService.description] : [],
      when: [],
      steps: [],
      prep: "Mang theo sổ tiêm nếu có. Nếu bé đang dùng thuốc, hãy báo cho bác sĩ khi đến.",
      reviews: [],
      doctors: [],
      // Ưu tiên dịch vụ cùng nhóm, thiếu thì bổ sung dịch vụ nhóm khác cho đủ 3 gợi ý
      related: [
        ...MOCK_SERVICES.filter((item) => item.category === mockService.category && item.id !== serviceId),
        ...MOCK_SERVICES.filter((item) => item.category !== mockService.category),
      ].slice(0, 3),
    };
  }

  const { data: related, error: relatedError } = await supabase
    .from("services")
    .select("id,name,category,description,price,duration_minutes,image_url")
    .eq("is_active", true)
    .eq("category", service.category)
    .neq("id", serviceId)
    .limit(3);
  if (relatedError) throw relatedError;

  return {
    service,
    gallery: mockGallery(service),
    description: service.description ? [service.description] : [],
    when: [],
    steps: [],
    prep: "",
    reviews: [],
    doctors: [],
    related: related ?? [],
  };
}