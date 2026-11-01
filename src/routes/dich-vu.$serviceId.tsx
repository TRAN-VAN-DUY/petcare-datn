import {
  createFileRoute,
  Link,
  useCanGoBack,
  useNavigate,
  useParams,
  useRouter,
} from "@tanstack/react-router";
import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Clock3,
  Heart,
  Home,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  Star,
} from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { useFavorites } from "@/FE/hooks/use-favorites";
import { http } from "@/FE/services/http-client";
import type { PublicReview, ReviewSummary } from "@/FE/types";
import { formatApiDate, formatVND } from "@/FE/lib/format";
import { useService, useServices } from "@/FE/hooks/queries/use-public";
import { cn } from "@/FE/lib/utils";
import { ServiceGallery } from "@/FE/components/service-gallery";
import { ServiceCard } from "@/FE/components/service-card";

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
  const reviews = useInfiniteQuery({
    queryKey: ["public-service-reviews-pages", serviceId],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      http.get<{ summary: ReviewSummary; items: PublicReview[] }>(`/services/${serviceId}/reviews`, {
        limit: REVIEW_PAGE,
        offset: pageParam,
      }),
    getNextPageParam: (last, pages) =>
      last.items.length < REVIEW_PAGE ? undefined : pages.length * REVIEW_PAGE,
  });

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
  const reviewItems = reviews.data?.pages.flatMap((p) => p.items) ?? [];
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

          {tab === "reviews" && (
            <>
              <h2 className="text-2xl font-bold">Đánh giá từ chủ nuôi</h2>
              {reviews.isLoading ? (
                <p role="status" className="mt-5 text-muted-foreground">
                  Đang tải đánh giá…
                </p>
              ) : reviews.isError ? (
                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <p className="text-muted-foreground">Chưa tải được đánh giá.</p>
                  <Button variant="outline" className="h-11" onClick={() => void reviews.refetch()}>
                    Thử lại
                  </Button>
                </div>
              ) : !summary || summary.count === 0 ? (
                <div className="mt-5 flex flex-col items-start gap-2 rounded-2xl border border-dashed border-border bg-card p-6">
                  <MessageSquareText className="size-6 text-primary" aria-hidden="true" />
                  <p className="font-semibold">Dịch vụ này chưa có đánh giá</p>
                  <p className="text-sm text-muted-foreground">
                    Sau khi bé cưng dùng dịch vụ xong, bạn có thể đánh giá trong trang của bé ở mục
                    Thú cưng của tôi.
                  </p>
                </div>
              ) : (
                <>
                  <RatingSummary summary={summary} />
                  <ul className="mt-8 space-y-6">
                    {reviewItems.map((review) => (
                      <ReviewItem key={review.id} review={review} />
                    ))}
                  </ul>
                  {reviews.hasNextPage && (
                    <Button
                      variant="outline"
                      className="mt-8 h-11"
                      disabled={reviews.isFetchingNextPage}
                      onClick={() => void reviews.fetchNextPage()}
                    >
                      {reviews.isFetchingNextPage ? "Đang tải…" : "Xem thêm đánh giá"}
                    </Button>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* Khối gợi ý tách riêng: nền khác màu, bo góc trên, chạy hết chiều ngang để không lẫn với phần tab phía trên */}
      <section className="relative mt-8 rounded-t-[40px] border-t border-primary/20 bg-[color-mix(in_oklab,var(--color-primary)_10%,var(--color-background))] pb-24 pt-16 shadow-[0_-24px_48px_-40px_rgb(0_0_0/0.35)] dark:bg-[color-mix(in_oklab,var(--color-primary)_6%,var(--color-card))] md:pt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">
            Gợi ý thêm
          </p>
          <h2 className="mt-2 text-balance font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
            Cùng loại dịch vụ
          </h2>
          <p className="mt-3 max-w-[65ch] text-[15px] leading-[1.65] text-muted-foreground md:text-base">
            Đặt chung trong một buổi để bé chỉ phải tới một lần.
          </p>
          {related.length > 0 ? (
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <li key={item.id}>
                  <ServiceCard
                    service={item}
                    isFav={favorites.isFavorite(item.id)}
                    onToggleFav={() => void favorites.toggle(item)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
              Chưa có dịch vụ cùng loại để gợi ý.{" "}
              <Link
                to="/dich-vu"
                className={`rounded font-semibold text-primary hover:underline ${focusRing}`}
              >
                Xem tất cả dịch vụ
              </Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

/** Điểm trung bình và số lượt theo từng mức sao */
function RatingSummary({ summary }: { summary: ReviewSummary }) {
  return (
    <div className="mt-6 grid gap-6 rounded-2xl border border-border bg-card p-6 sm:grid-cols-[auto_1fr] sm:items-center">
      <div className="text-center sm:pr-6">
        <p className="font-display text-5xl font-extrabold tracking-[-0.02em]">
          {summary.average !== null ? Number(summary.average).toFixed(1) : "—"}
        </p>
        <Stars rating={Math.round(Number(summary.average ?? 0))} className="mt-2 justify-center" />
        <p className="mt-2 text-sm text-muted-foreground">{summary.count} đánh giá</p>
      </div>
      <ul className="space-y-2" aria-label="Số lượt theo mức sao">
        {[5, 4, 3, 2, 1].map((star) => {
          const n = summary.distribution[String(star)] ?? 0;
          const pct = summary.count ? (n / summary.count) * 100 : 0;
          return (
            <li key={star} className="flex items-center gap-2 text-sm">
              <span className="w-10 tabular-nums text-muted-foreground">{star} sao</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                <span
                  className="block h-full rounded-full bg-warning"
                  style={{ width: `${pct}%` }}
                />
              </span>
              <span className="w-8 text-right tabular-nums text-muted-foreground">{n}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("flex gap-0.5", className)} aria-label={`${rating} trên 5 sao`} role="img">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn("size-4", i <= rating ? "fill-warning text-warning" : "text-border")}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

function ReviewItem({ review }: { review: PublicReview }) {
  return (
    <li className="border-t border-border pt-6">
      <div className="flex items-center gap-3">
        {review.customer_avatar ? (
          <img
            src={review.customer_avatar}
            alt={`Ảnh đại diện của ${review.customer_name}`}
            width={40}
            height={40}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="size-10 rounded-full object-cover"
          />
        ) : (
          <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
            {review.customer_name.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <p className="font-semibold">{review.customer_name}</p>
          <p className="text-xs text-muted-foreground">
            Chủ bé {review.pet_name} · {formatApiDate(review.created_at)}
          </p>
        </div>
      </div>
      <Stars rating={review.rating} className="mt-3" />
      {review.comment && (
        <p className="mt-2 max-w-[65ch] text-sm leading-[1.65] text-muted-foreground">
          {review.comment}
        </p>
      )}
    </li>
  );
}
