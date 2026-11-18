import { useEffect, useRef, useState } from "react";
import { ArrowUp, ChevronDown, MessageSquareText, Star, Stethoscope } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import type { useServiceReviewPages } from "@/FE/hooks/queries/use-public";
import type { PublicReview, ReviewSummary, ServiceReviewFilter } from "@/FE/types";
import { formatApiDate } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";

// Tab Đánh giá ở trang chi tiết dịch vụ: cột trái tóm tắt số sao (bấm từng mức để lọc),
// cột phải là thanh lọc theo sao, sắp xếp, danh sách nhận xét và nút Xem thêm.

type Reviews = ReturnType<typeof useServiceReviewPages>;
type Star5 = 1 | 2 | 3 | 4 | 5;

const QUICK = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const SORTS: { value: NonNullable<ServiceReviewFilter["sort"]>; label: string }[] = [
  { value: "newest", label: "Mới nhất" },
  { value: "highest", label: "Sao cao trước" },
  { value: "lowest", label: "Sao thấp trước" },
];

/** Nội dung tab Đánh giá; nhận kết quả hook useServiceReviewPages và bộ lọc đang chọn */
export function ServiceReviews({
  reviews,
  filter,
  onFilterChange,
  showAll,
  onShowAll,
}: {
  reviews: Reviews;
  /** Đã bấm "Xem tất cả": tải dần toàn bộ khi cuộn trong khung */
  showAll: boolean;
  onShowAll: () => void;
  filter: ServiceReviewFilter;
  onFilterChange: (next: ServiceReviewFilter) => void;
}) {
  // Danh sách cuộn bên trong khung cao cố định: đổi bộ lọc không làm trang co giãn, không giật
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const summary = reviews.data?.pages[0]?.summary;
  const reviewItems = reviews.data?.pages.flatMap((p) => p.items) ?? [];
  const filterKey = JSON.stringify(filter);
  const isSwitching = reviews.isPlaceholderData;
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = reviews;

  // Chỉ thẻ mới tải thêm (cùng bộ lọc) mới chạy hiệu ứng trồi lên; đổi bộ lọc thì hiện ngay
  const seen = useRef({ key: filterKey, count: reviewItems.length });
  const animateFrom =
    !isSwitching && seen.current.key === filterKey ? seen.current.count : Number.POSITIVE_INFINITY;
  useEffect(() => {
    if (!isSwitching) seen.current = { key: filterKey, count: reviewItems.length };
  });

  // Chế độ Xem tất cả: cuộn tới cuối khung thì tự tải thêm
  useEffect(() => {
    const root = scrollerRef.current;
    const target = sentinelRef.current;
    if (!root || !target || !hasNextPage || !showAll) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !isFetchingNextPage) void fetchNextPage();
      },
      { root, rootMargin: "0px 0px 120px 0px" },
    );
    io.observe(target);
    return () => io.disconnect();
  }, [showAll, hasNextPage, isFetchingNextPage, fetchNextPage, reviewItems.length]);

  if (reviews.isLoading) {
    return (
      <>
        <h2 className="text-2xl font-bold">Đánh giá từ chủ nuôi</h2>
        <p role="status" className="mt-5 text-muted-foreground">
          Đang tải đánh giá…
        </p>
      </>
    );
  }

  if (reviews.isError && !summary) {
    return (
      <>
        <h2 className="text-2xl font-bold">Đánh giá từ chủ nuôi</h2>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <p className="text-muted-foreground">Chưa tải được đánh giá.</p>
          <Button variant="outline" className="h-11" onClick={() => void reviews.refetch()}>
            Thử lại
          </Button>
        </div>
      </>
    );
  }

  if (!summary || summary.count === 0) {
    return (
      <>
        <h2 className="text-2xl font-bold">Đánh giá từ chủ nuôi</h2>
        <div className="mt-5 flex flex-col items-start gap-2 rounded-2xl border border-dashed border-border bg-card p-6">
          <MessageSquareText className="size-6 text-primary" aria-hidden="true" />
          <p className="font-semibold">Dịch vụ này chưa có đánh giá</p>
          <p className="text-sm text-muted-foreground">
            Sau khi bé cưng dùng dịch vụ xong, bạn có thể đánh giá trong trang của bé ở mục Thú cưng
            của tôi.
          </p>
        </div>
      </>
    );
  }

  // Đổi bộ lọc: đưa khung về đầu danh sách ngay, không cuộn trang
  const changeFilter = (next: ServiceReviewFilter) => {
    scrollerRef.current?.scrollTo({ top: 0 });
    onFilterChange(next);
  };
  const setRating = (rating: Star5 | null) =>
    changeFilter({
      ...filter,
      rating: filter.rating === rating ? null : rating,
      withComment: false,
    });

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(300px,360px)_1fr] lg:items-start lg:gap-12">
      <aside>
        <RatingSummary summary={summary} active={filter.rating ?? null} onPick={setRating} />
      </aside>

      <div className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Đánh giá từ chủ nuôi</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Nhận xét của khách đã đưa bé cưng đến khám tại phòng khám.
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="whitespace-nowrap">Sắp xếp</span>
            <select
              value={filter.sort ?? "newest"}
              onChange={(e) =>
                changeFilter({ ...filter, sort: e.target.value as ServiceReviewFilter["sort"] })
              }
              className={cn(
                "min-h-11 rounded-xl border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:border-primary/50",
                QUICK,
                FOCUS,
              )}
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Thẻ lọc: Tất cả, từng mức sao, có nhận xét. Chọn lại thẻ đang chọn thì về Tất cả */}
        <div
          className="-mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-1"
          role="group"
          aria-label="Lọc theo số sao"
        >
          <FilterChip
            active={!filter.rating && !filter.withComment}
            onClick={() => changeFilter({ ...filter, rating: null, withComment: false })}
            label="Tất cả"
            count={summary.count}
          />
          {([5, 4, 3, 2, 1] as const).map((star) => (
            <FilterChip
              key={star}
              active={filter.rating === star}
              onClick={() => setRating(star)}
              count={summary.distribution[String(star)] ?? 0}
              label={
                <>
                  {star}
                  <Star className="size-3.5 fill-warning text-warning" aria-hidden="true" />
                  <span className="sr-only">sao</span>
                </>
              }
            />
          ))}
          {summary.withComment !== undefined && (
            <FilterChip
              active={!!filter.withComment}
              onClick={() =>
                changeFilter({ ...filter, rating: null, withComment: !filter.withComment })
              }
              label={
                <>
                  <MessageSquareText className="size-3.5" aria-hidden="true" />
                  Có nhận xét
                </>
              }
              count={summary.withComment}
            />
          )}
        </div>

        <div
          ref={scrollerRef}
          tabIndex={0}
          aria-label="Danh sách đánh giá"
          aria-busy={isSwitching}
          className={cn(
            "mt-5 h-[min(70vh,680px)] overflow-y-auto overscroll-contain rounded-2xl pr-2 transition-opacity [scrollbar-gutter:stable] [scrollbar-width:thin] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            QUICK,
            isSwitching && "opacity-60",
          )}
        >
          {reviewItems.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center">
              <Star className="size-6 text-muted-foreground" aria-hidden="true" />
              <p className="font-semibold">
                {filter.rating
                  ? `Chưa có đánh giá ${filter.rating} sao`
                  : "Chưa có đánh giá phù hợp"}
              </p>
              <Button
                variant="outline"
                className="h-11 rounded-full"
                onClick={() => changeFilter({ sort: filter.sort })}
              >
                Xem tất cả đánh giá
              </Button>
            </div>
          ) : (
            <ul className="grid gap-4">
              {reviewItems.map((review, i) => (
                <ReviewItem
                  key={review.id}
                  review={review}
                  animate={i >= animateFrom}
                  delay={Math.max(0, i - animateFrom) * 60}
                />
              ))}
              {reviews.isFetchingNextPage && [0, 1].map((k) => <ReviewSkeleton key={`sk-${k}`} />)}
            </ul>
          )}

          {reviewItems.length > 0 && (
            <LoadMore
              hasMore={!!reviews.hasNextPage}
              loading={reviews.isFetchingNextPage}
              showAll={showAll}
              onShowAll={onShowAll}
              onTop={() => scrollerRef.current?.scrollTo({ top: 0, behavior: "smooth" })}
              canGoTop={reviewItems.length > 5}
            />
          )}
          <div ref={sentinelRef} aria-hidden="true" className="h-px" />
        </div>
      </div>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: React.ReactNode;
  count: number;
}) {
  const empty = count === 0 && !active;
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={empty}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-[background-color,border-color,color,transform] active:scale-[0.97]",
        QUICK,
        FOCUS,
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-primary/5",
        empty && "cursor-not-allowed opacity-45 hover:border-border hover:bg-card",
      )}
    >
      {label}
      <span
        className={cn(
          "rounded-full px-1.5 text-xs tabular-nums",
          active ? "bg-primary-foreground/20" : "bg-secondary text-muted-foreground",
        )}
      >
        {count}
      </span>
    </button>
  );
}

/** Cuối danh sách: nút Xem tất cả (chỉ hiện trước khi bấm), hoặc báo đã xem hết */
function LoadMore({
  hasMore,
  loading,
  showAll,
  onShowAll,
  onTop,
  canGoTop,
}: {
  hasMore: boolean;
  loading: boolean;
  showAll: boolean;
  onShowAll: () => void;
  onTop: () => void;
  canGoTop: boolean;
}) {
  // Sau khi bấm Xem tất cả, phần còn lại tự tải khi cuộn tới cuối khung (có thẻ chờ)
  if (showAll && hasMore) return null;
  return (
    <div className="mt-6 flex flex-col items-center gap-4 pb-2 text-center">
      {hasMore ? (
        <button
          type="button"
          onClick={onShowAll}
          disabled={loading}
          className={cn(
            "group inline-flex min-h-12 items-center gap-2 rounded-full border border-primary/40 bg-card px-7 text-sm font-semibold text-primary shadow-sm transition-[background-color,color,box-shadow,transform] hover:-translate-y-0.5 hover:bg-primary hover:text-primary-foreground hover:shadow-md active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-70",
            QUICK,
            FOCUS,
          )}
        >
          {loading ? "Đang tải…" : "Xem tất cả đánh giá"}
          <ChevronDown
            className={cn(
              "size-4 transition-transform group-hover:translate-y-0.5",
              QUICK,
              loading && "animate-bounce motion-reduce:animate-none",
            )}
            aria-hidden="true"
          />
        </button>
      ) : (
        canGoTop && (
          <div className="flex flex-col items-center gap-2">
            <p className="text-sm text-muted-foreground">Bạn đã xem hết đánh giá.</p>
            <button
              type="button"
              onClick={onTop}
              className={cn(
                "inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-primary transition-colors hover:bg-primary/10",
                QUICK,
                FOCUS,
              )}
            >
              <ArrowUp className="size-4" aria-hidden="true" />
              Lên đầu danh sách
            </button>
          </div>
        )
      )}
    </div>
  );
}

/** Điểm trung bình và số lượt theo từng mức sao; bấm một dòng để lọc theo mức sao đó */
function RatingSummary({
  summary,
  active,
  onPick,
}: {
  summary: ReviewSummary;
  active: Star5 | null;
  onPick: (star: Star5) => void;
}) {
  const avg = summary.average !== null ? Number(summary.average) : null;
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card">
      <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-6">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Điểm trung bình
        </p>
        <div className="mt-3 flex items-end gap-3">
          <p className="font-display text-6xl font-extrabold leading-none tracking-[-0.02em]">
            {avg !== null ? avg.toFixed(1) : "—"}
          </p>
          <p className="pb-1 text-sm text-muted-foreground">/ 5</p>
        </div>
        <Stars rating={avg ?? 0} className="mt-3" size="size-5" />
        <p className="mt-2 text-sm text-muted-foreground">
          Dựa trên <span className="font-semibold text-foreground">{summary.count}</span> đánh giá
          {summary.satisfiedPercent != null && (
            <>
              {" · "}
              <span className="font-semibold text-foreground">{summary.satisfiedPercent}%</span> hài
              lòng
            </>
          )}
        </p>
      </div>
      <ul className="space-y-1 p-3" aria-label="Số lượt theo mức sao, bấm để lọc">
        {([5, 4, 3, 2, 1] as const).map((star) => {
          const n = summary.distribution[String(star)] ?? 0;
          const pct = summary.count ? (n / summary.count) * 100 : 0;
          const on = active === star;
          return (
            <li key={star}>
              <button
                type="button"
                aria-pressed={on}
                disabled={n === 0 && !on}
                onClick={() => onPick(star)}
                className={cn(
                  "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                  QUICK,
                  FOCUS,
                  on ? "bg-primary/10" : "hover:bg-secondary",
                )}
              >
                <span className="flex w-9 items-center gap-1 tabular-nums text-muted-foreground">
                  {star}
                  <Star className="size-3.5 fill-warning text-warning" aria-hidden="true" />
                </span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                  <span
                    className="block h-full rounded-full bg-warning transition-[width] duration-300 ease-[cubic-bezier(.3,0,.1,1)] motion-reduce:transition-none"
                    style={{ width: `${pct}%` }}
                  />
                </span>
                <span className="w-10 text-right tabular-nums text-muted-foreground">{n}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Dãy 5 sao; hỗ trợ nửa sao cho điểm trung bình */
function Stars({
  rating,
  className,
  size = "size-4",
}: {
  rating: number;
  className?: string;
  size?: string;
}) {
  return (
    <span
      className={cn("flex gap-0.5", className)}
      aria-label={`${Number(rating.toFixed(1))} trên 5 sao`}
      role="img"
    >
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, rating - (i - 1)));
        return (
          <span key={i} className={cn("relative", size)} aria-hidden="true">
            <Star className={cn("absolute inset-0 text-border", size)} />
            {fill > 0 && (
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fill * 100}%` }}
              >
                <Star className={cn("fill-warning text-warning", size)} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

function ReviewItem({
  review,
  animate,
  delay,
}: {
  review: PublicReview;
  animate: boolean;
  delay: number;
}) {
  // Chốt lúc thẻ vừa gắn vào: lần vẽ lại sau không bật/tắt hiệu ứng giữa chừng
  const [enter] = useState(animate);
  return (
    <li
      className={cn(
        enter && "review-enter",
        "rounded-2xl border border-border bg-card p-5 transition-colors duration-200 ease-[cubic-bezier(.2,0,.2,1)] hover:border-primary/30 motion-reduce:transition-none sm:p-6",
      )}
      style={{ "--review-delay": `${delay}ms` } as React.CSSProperties}
    >
      <div className="flex items-start gap-3">
        {review.customer_avatar ? (
          <img
            src={review.customer_avatar}
            alt={`Ảnh đại diện của ${review.customer_name}`}
            width={44}
            height={44}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="size-11 shrink-0 rounded-full object-cover ring-2 ring-background"
          />
        ) : (
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
            {review.customer_name.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <p className="font-semibold">{review.customer_name}</p>
            <Stars rating={review.rating} />
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Chủ bé {review.pet_name} · {formatApiDate(review.created_at)}
          </p>
        </div>
      </div>
      {review.comment ? (
        <p className="mt-4 max-w-[65ch] leading-[1.65] text-foreground/85">{review.comment}</p>
      ) : (
        <p className="mt-4 text-sm italic text-muted-foreground">
          Khách chỉ chấm sao, không để lại nhận xét.
        </p>
      )}
      {review.reply && (
        <div className="mt-4 rounded-xl border-l-2 border-primary bg-primary/5 px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-primary">
            <Stethoscope className="size-3.5" aria-hidden="true" />
            Phản hồi từ PetCare Clinic
          </p>
          <p className="mt-1 max-w-[65ch] text-sm leading-[1.65] text-muted-foreground">
            {review.reply}
          </p>
        </div>
      )}
    </li>
  );
}

function ReviewSkeleton() {
  return (
    <li
      aria-hidden="true"
      className="animate-pulse rounded-2xl border border-border bg-card p-5 motion-reduce:animate-none sm:p-6"
    >
      <div className="flex items-center gap-3">
        <span className="size-11 rounded-full bg-secondary" />
        <div className="flex-1 space-y-2">
          <span className="block h-3 w-40 rounded bg-secondary" />
          <span className="block h-2.5 w-24 rounded bg-secondary" />
        </div>
      </div>
      <span className="mt-5 block h-3 w-full rounded bg-secondary" />
      <span className="mt-2 block h-3 w-2/3 rounded bg-secondary" />
    </li>
  );
}
