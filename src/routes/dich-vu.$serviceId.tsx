import {
  createFileRoute,
  Link,
  useCanGoBack,
  useNavigate,
  useParams,
  useRouter,
} from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Clock3,
  Heart,
  Home,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { useFavorites } from "@/FE/hooks/use-favorites";
import { formatVND } from "@/FE/lib/format";
import { useService, useServiceReviewPages, useServices } from "@/FE/hooks/queries/use-public";
import { cn } from "@/FE/lib/utils";
import { ServiceGallery } from "@/FE/components/service-gallery";
import { ServiceReviews } from "@/FE/components/customer/service-detail/service-reviews";
import { RelatedServices } from "@/FE/components/customer/service-detail/related-services";

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const REVIEW_PAGE = 5;

export const Route = createFileRoute("/dich-vu/$serviceId")({
  head: () => ({
    meta: [
      { title: "Chi tiết dịch vụ — PetCare Clinic" },
      {
        name: "description",
        content: "Mô tả, giá, thời lượng và đánh giá của dịch vụ tại PetCare Clinic.",
      },
    ],
  }),
  component: ServiceDetailPage,
});

function ServiceDetailPage() {
  const { serviceId } = useParams({ from: "/dich-vu/$serviceId" });
  const navigate = useNavigate();
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const [tab, setTab] = useState<"description" | "reviews">("description");

  const { data: service, isLoading, isError, refetch } = useService(serviceId);
  // Danh sách dịch vụ đầy đủ đã có sẵn trong bộ nhớ đệm khi đi từ trang Dịch vụ sang
  const { data: allServices } = useServices();

  // Đánh giá tải từng trang 5 nhận xét (limit/offset), bấm "Xem thêm" để tải tiếp
  const reviews = useServiceReviewPages(serviceId, REVIEW_PAGE);

  const favorites = useFavorites();

  if (isLoading) {
    return (
      <div role="status" className="px-4 py-24 text-center text-muted-foreground">
        Đang tải dịch vụ…
      </div>
    );
  }

  if (isError || !service) {
    return (
      <div className="px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Không tìm thấy dịch vụ</h1>
        <p className="mt-2 text-muted-foreground">
          Dịch vụ có thể đã ngừng cung cấp, hoặc kết nối đang gián đoạn.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button variant="outline" className="h-11" onClick={() => void refetch()}>
            Thử lại
          </Button>
          <Button asChild className="h-11">
            <Link to="/dich-vu">Quay lại bảng giá</Link>
          </Button>
        </div>
      </div>
    );
  }

  const isFavorite = favorites.isFavorite(service.id);
  const related = (allServices ?? [])
    .filter((s) => s.category_id === service.category_id && s.id !== service.id)
    .slice(0, 3);
  const summary = reviews.data?.pages[0]?.summary;
  const ratingCount = summary?.count ?? service.rating_count;
  const ratingAvg = summary?.average ?? (service.rating_avg ? Number(service.rating_avg) : null);

  // Quay lại đúng chỗ đã đứng ở trang trước (giữ bộ lọc, trang đang xem); mở thẳng link thì về trang Dịch vụ
  const goBack = () => {
    if (canGoBack) router.history.back();
    else void navigate({ to: "/dich-vu" });
  };

  const crumbLink = `inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground ${quick} ${focusRing}`;

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <button
            type="button"
            onClick={goBack}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-border bg-card pl-3 pr-4 text-sm font-semibold shadow-[0_8px_20px_-16px_rgb(0_0_0/0.5)] transition-[border-color,color,transform] hover:-translate-x-0.5 hover:border-primary/50 hover:text-primary motion-reduce:hover:translate-x-0 ${quick} ${focusRing}`}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Quay lại
          </button>

          {/* Đường dẫn: Trang chủ > Dịch vụ > loại > dịch vụ đang xem */}
          <nav aria-label="Đường dẫn" className="min-w-0">
            <ol className="flex flex-wrap items-center text-sm">
              <li>
                <Link to="/" className={crumbLink}>
                  <Home className="size-4" aria-hidden="true" />
                  Trang chủ
                </Link>
              </li>
              <li className="flex items-center">
                <ChevronRight className="size-4 text-muted-foreground/60" aria-hidden="true" />
                <Link to="/dich-vu" className={crumbLink}>
                  Dịch vụ
                </Link>
              </li>
              <li className="flex items-center">
                <ChevronRight className="size-4 text-muted-foreground/60" aria-hidden="true" />
                <span className="px-2 text-muted-foreground">{service.category_name}</span>
              </li>
              <li className="flex min-w-0 items-center">
                <ChevronRight
                  className="size-4 shrink-0 text-muted-foreground/60"
                  aria-hidden="true"
                />
                <span
                  aria-current="page"
                  className="ml-1 truncate rounded-lg bg-primary/12 px-2.5 py-1 font-semibold text-primary"
                >
                  {service.name}
                </span>
              </li>
            </ol>
          </nav>
        </div>

        <div className="mt-5 grid gap-7 lg:grid-cols-[1.15fr_1fr] lg:items-start">
          {service.image_url ? (
            <ServiceGallery images={[service.image_url]} name={service.name} />
          ) : (
            <div className="aspect-[4/3] w-full rounded-2xl bg-surface-2" aria-hidden="true" />
          )}

          <aside className="rounded-2xl border border-border bg-surface p-5 lg:sticky lg:top-20">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">
              {service.category_name}
            </p>
            <h1 className="mt-2 text-balance text-3xl font-bold leading-tight">{service.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              {ratingCount > 0 && ratingAvg !== null ? (
                <button
                  type="button"
                  onClick={() => setTab("reviews")}
                  className={`inline-flex min-h-11 items-center gap-1 rounded-lg text-warning hover:underline ${focusRing}`}
                >
                  <Star className="size-4 fill-current" aria-hidden="true" />
                  <span className="font-semibold">{ratingAvg.toFixed(1)}</span>
                  <span className="text-muted-foreground">({ratingCount} đánh giá)</span>
                </button>
              ) : (
                <span>Chưa có đánh giá</span>
              )}
              <span>{service.duration_minutes} phút</span>
            </div>
            <div className="mt-5 rounded-xl bg-primary/10 p-4">
              <p className="font-display text-3xl font-bold text-primary">
                {formatVND(service.price)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Giá giữ nguyên cho lịch đã đặt, kể cả khi bảng giá thay đổi sau đó
              </p>
            </div>
            <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
              <li className="flex gap-2">
                <Clock3 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  <b className="text-foreground">{service.duration_minutes} phút</b> · dùng để tìm
                  bác sĩ rảnh đủ lâu
                </span>
              </li>
              <li className="flex gap-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  Kết quả và ghi chú được lưu vào <b className="text-foreground">hồ sơ khám bệnh</b>
                </span>
              </li>
              <li className="flex gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>120 Nguyễn Trãi, Thanh Xuân, Hà Nội</span>
              </li>
            </ul>
            <div className="mt-6 flex gap-3">
              <Button
                variant="outline"
                className="size-11 shrink-0 p-0"
                aria-label={isFavorite ? "Bỏ khỏi dịch vụ đã chọn" : "Thêm vào dịch vụ đã chọn"}
                title={isFavorite ? "Đã có trong dịch vụ đã chọn" : "Thêm vào dịch vụ đã chọn"}
                aria-pressed={isFavorite}
                onClick={() => void favorites.toggle(service)}
              >
                <Heart
                  key={String(isFavorite)}
                  aria-hidden="true"
                  className={cn(
                    isFavorite &&
                      "fav-heart-beat fill-destructive text-destructive [animation-delay:0ms]",
                  )}
                />
              </Button>
              <Button asChild className="h-11 flex-1">
                <Link to="/dat-lich" search={{ services: String(service.id) }}>
                  <CalendarDays className="size-4" /> Đặt lịch dịch vụ này
                </Link>
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Bạn chọn bé cưng, ngày giờ và bác sĩ ở bước tiếp theo. Chưa trừ tiền ở bước này.
            </p>
          </aside>
        </div>

        {/* Thanh tab hiện cả khối một lần: không để hiệu ứng cuộn ẩn từng nút tab khi bấm đổi tab */}
        <div data-reveal className="mt-12 border-b border-border">
          <div className="flex gap-2 overflow-x-auto" role="tablist">
            {(
              [
                ["description", "Mô tả"],
                ["reviews", `Đánh giá${ratingCount ? ` (${ratingCount})` : ""}`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`min-h-11 whitespace-nowrap rounded-t-md border-b-2 px-4 py-3 text-sm font-medium transition-colors duration-200 ease-[cubic-bezier(.2,0,.2,1)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none ${tab === key ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Nội dung tab đổi theo lựa chọn: hiện ngay, không gắn hiệu ứng cuộn cho từng đoạn */}
        <div data-reveal role="tabpanel" className="max-w-3xl py-8">
          {tab === "description" && (
            <>
              <h2 className="text-2xl font-bold">Dịch vụ này làm gì</h2>
              {service.description ? (
                <p className="mt-4 max-w-[65ch] whitespace-pre-line leading-[1.65] text-muted-foreground">
                  {service.description}
                </p>
              ) : (
                <p className="mt-4 text-muted-foreground">Dịch vụ này chưa có mô tả.</p>
              )}
            </>
          )}

          {tab === "reviews" && <ServiceReviews reviews={reviews} />}
        </div>
      </div>

      <RelatedServices
        related={related}
        isFavorite={favorites.isFavorite}
        onToggleFav={(item) => void favorites.toggle(item)}
      />
    </>
  );
}
