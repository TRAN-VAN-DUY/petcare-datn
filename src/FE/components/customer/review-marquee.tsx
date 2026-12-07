import { MessageCircleHeart, Quote, Star } from "lucide-react";
import { Marquee } from "@/FE/components/motion-3d";
import type { CSSProperties } from "react";
import type { PublicReview } from "@/FE/types";
import { useLatestReviews } from "@/FE/hooks/queries/use-public";

function Stars({ rating, className = "mt-4" }: { rating: number; className?: string }) {
  return (
    <div
      className={`flex items-center gap-0.5 ${className}`}
      role="img"
      aria-label={`Đánh giá ${rating} trên 5 sao`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          aria-hidden="true"
          className={`size-4 ${index < rating ? "fill-warning text-warning" : "text-muted-foreground/40"}`}
        />
      ))}
    </div>
  );
}

function ReviewCard({ review }: { review: PublicReview }) {
  return (
    <article className="doctor-marquee-card w-[min(360px,calc(100vw-2rem))] shrink-0 rounded-2xl p-5 glass-card">
      <div className="doctor-marquee-card-top">
        <div className="doctor-marquee-avatar" aria-hidden="true">
          {review.customer_avatar ? (
            <img src={review.customer_avatar} alt="" width={56} height={56} loading="lazy" />
          ) : (
            <span>{(review.pet_name || review.customer_name).slice(0, 1)}</span>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold">
            {review.customer_name}
            {review.pet_name ? `, chủ bé ${review.pet_name}` : ""}
          </h3>
          <p className="mt-1 text-sm text-primary">{review.service_name}</p>
        </div>
        <Quote className="doctor-marquee-quote" aria-hidden="true" />
      </div>
      <Stars rating={review.rating} />
      <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-muted-foreground">
        {review.comment ? `“${review.comment}”` : "Khách chấm điểm, không để lại lời nhắn."}
      </p>
    </article>
  );
}

export function ReviewMarquee() {
  const { reviews, average: averageRating, totalCount, loading } = useLatestReviews();
  const half = Math.ceil(reviews.length / 2);
  const topRow = reviews.slice(0, half);
  const bottomRow = reviews.slice(half);

  return (
    <section className="doctor-marquee-section" aria-labelledby="review-title">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <header
          data-reveal
          className="mx-auto flex max-w-3xl flex-col items-center text-center"
          style={{ "--reveal-delay": "120ms" } as CSSProperties}
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">
            <MessageCircleHeart className="size-4" aria-hidden="true" />
            Khách hàng nói gì
          </p>
          <h2
            id="review-title"
            className="mt-4 text-balance font-display text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl lg:text-6xl"
          >
            Cảm nhận của{" "}
            <span className="relative inline-block">
              <span className="text-gradient">chủ nuôi</span>
              {/* Gạch chân cong dưới chữ nhấn */}
              <svg
                className="absolute -bottom-2 left-0 h-3 w-full text-primary"
                viewBox="0 0 200 12"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M2 9 Q100 -2 198 9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h2>
          <p className="mt-6 max-w-[65ch] text-base leading-[1.65] text-muted-foreground">
            Những chia sẻ của chủ nuôi sau khi đưa bé cưng đến phòng khám.
          </p>
          {totalCount > 0 && (
            <div className="mt-6 inline-flex items-center gap-3 rounded-full bg-card px-5 py-2 shadow-sm">
              <Stars rating={Math.round(averageRating)} className="" />
              <span className="text-sm font-semibold">
                {averageRating.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}/5
              </span>
              <span className="text-sm text-muted-foreground">từ {totalCount} lượt đánh giá</span>
            </div>
          )}
        </header>
      </div>

      {loading ? (
        <p
          className="mx-auto mt-10 max-w-7xl px-4 text-sm text-muted-foreground sm:px-6"
          role="status"
        >
          Đang tải nhận xét…
        </p>
      ) : reviews.length === 0 ? (
        <p className="mx-auto mt-10 max-w-7xl px-4 text-sm text-muted-foreground sm:px-6">
          Chưa có nhận xét nào. Sau lần khám đầu tiên, bạn có thể để lại cảm nhận cho bé cưng.
        </p>
      ) : (
        <div className="mt-10 space-y-4" aria-label="Nhận xét của khách hàng">
          <div data-reveal style={{ "--reveal-delay": "220ms" } as CSSProperties}>
            <Marquee duration={48} className="doctor-marquee-row">
              {[...topRow, ...topRow].map((review, index) => (
                <ReviewCard key={`top-${review.id}-${index}`} review={review} />
              ))}
            </Marquee>
          </div>
          {bottomRow.length > 0 && (
            <div data-reveal style={{ "--reveal-delay": "320ms" } as CSSProperties}>
              <Marquee duration={54} className="doctor-marquee-row doctor-marquee-row-reverse">
                {[...bottomRow, ...bottomRow].map((review, index) => (
                  <ReviewCard key={`bottom-${review.id}-${index}`} review={review} />
                ))}
              </Marquee>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
