import { supabase } from "@/integrations/supabase/client";
import { MOCK_SERVICES } from "@/FE/lib/service-catalog-api";
import petVet from "@/FE/assets/pet-vet.jpg";
import petSpa from "@/FE/assets/pet-spa.jpg";
import slideExam from "@/FE/assets/slide-exam.jpg";
import slideVaccine from "@/FE/assets/slide-vaccine.jpg";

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

function mockGallery(service: ServiceSummary): string[] {
  const primary = service.image_url ?? (service.category.includes("Phòng")
    ? slideVaccine
    : service.category.includes("đẹp")
      ? petSpa
      : service.category.includes("Xét")
        ? slideExam
        : petVet);
  return [primary, petVet, petSpa, slideExam];
}

export async function fetchServiceDetail(serviceId: string): Promise<ServiceDetailResponse> {
  if (apiBaseUrl) {
    const response = await fetch(`${apiBaseUrl.replace(/\/$/, "")}/${encodeURIComponent(serviceId)}`);
    if (!response.ok) throw new Error("Không tải được chi tiết dịch vụ.");
    return (await response.json()) as ServiceDetailResponse;
  }

  const { data: service, error } = await supabase
    .from("services")
    .select("id,name,category,description,price,duration_minutes")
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
      related: MOCK_SERVICES.filter((item) => item.category === mockService.category && item.id !== serviceId).slice(0, 3),
    };
  }

  const { data: related, error: relatedError } = await supabase
    .from("services")
    .select("id,name,category,description,price,duration_minutes")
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