import { MessageSquareText, Star } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import type { useServiceReviewPages } from "@/FE/hooks/queries/use-public";
import type { PublicReview, ReviewSummary } from "@/FE/types";
import { formatApiDate } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";

// Tab Đánh giá ở trang chi tiết dịch vụ: tóm tắt số sao, danh sách nhận xét, nút Xem thêm

/** Nội dung tab Đánh giá; nhận kết quả hook useServiceReviewPages */
export function ServiceReviews({ reviews }: { reviews: ReturnType<typeof useServiceReviewPages> }) {
  const summary = reviews.data?.pages[0]?.summary;
  const reviewItems = reviews.data?.pages.flatMap((p) => p.items) ?? [];
  return (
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
            Sau khi bé cưng dùng dịch vụ xong, bạn có thể đánh giá trong trang của bé ở mục Thú cưng
            của tôi.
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
