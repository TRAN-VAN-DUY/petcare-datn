import { Link } from "@tanstack/react-router";
import { CalendarCheck, Clock, Heart, Star } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { formatVND } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import type { Service } from "@/FE/types";

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Điểm đánh giá trung bình, ẩn khi dịch vụ chưa có lượt đánh giá nào */
export function ServiceRating({ service: s, className }: { service: Service; className?: string }) {
  if (!s.rating_count || !s.rating_avg) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs text-muted-foreground", className)}>
      <Star className="size-3.5 fill-warning text-warning" aria-hidden="true" />
      <span className="font-semibold text-foreground">{Number(s.rating_avg).toFixed(1)}</span>
      <span>({s.rating_count} đánh giá)</span>
    </span>
  );
}

// Thẻ dịch vụ dùng chung cho trang Dịch vụ và mục "Cùng nhóm dịch vụ" ở trang chi tiết
export function ServiceCard({
  service: s,
  view = "grid",
  isFav,
  onToggleFav,
}: {
  service: Service;
  view?: "grid" | "list";
  /** Dịch vụ đã nằm trong danh sách Dịch vụ đã chọn */
  isFav: boolean;
  onToggleFav: () => void;
}) {
  const list = view === "list";
  const id = String(s.id);
  return (
    <article
      className={cn(
        `group relative flex h-full gap-4 rounded-2xl border border-border/60 bg-card p-3 shadow-[0_12px_32px_-28px_rgb(0_0_0/0.5)] transition-[transform,box-shadow,border-color] hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_24px_40px_-28px_rgb(0_0_0/0.5)] motion-reduce:hover:translate-y-0 ${quick}`,
        list ? "flex-col sm:flex-row" : "flex-col",
      )}
    >
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-xl bg-surface-2",
          list && "sm:w-64",
        )}
      >
        {/* Ảnh không cần link riêng: lớp phủ của tên dịch vụ (bên dưới) đã phủ cả thẻ */}
        {s.image_url ? (
          <img
            src={s.image_url}
            alt={`Ảnh minh hoạ dịch vụ ${s.name}`}
            width={600}
            height={450}
            loading="lazy"
            className={`aspect-[4/3] h-full w-full object-cover transition-transform group-hover:scale-[1.05] motion-reduce:group-hover:scale-100 ${quick}`}
          />
        ) : (
          <div className="aspect-[4/3] w-full" />
        )}
        {s.category_name && (
          <span className="absolute left-2.5 top-2.5 max-w-[70%] truncate rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur">
            {s.category_name}
          </span>
        )}
        <button
          type="button"
          aria-label={
            isFav ? `Bỏ ${s.name} khỏi dịch vụ đã chọn` : `Thêm ${s.name} vào dịch vụ đã chọn`
          }
          title={isFav ? "Đã có trong dịch vụ đã chọn" : "Thêm vào dịch vụ đã chọn"}
          aria-pressed={isFav}
          onClick={onToggleFav}
          className={`absolute right-1.5 top-1.5 z-10 flex size-11 items-center justify-center rounded-full ${focusRing}`}
        >
          <span
            className={`flex size-8 items-center justify-center rounded-full bg-background/90 shadow-sm backdrop-blur transition-transform group-hover:scale-105 ${quick}`}
          >
            {/* Đã chọn: tim đỏ tô kín, đập một nhịp lúc vừa bấm (đổi key để chạy lại hiệu ứng) */}
            <Heart
              key={String(isFav)}
              aria-hidden="true"
              className={cn(
                "size-4 transition-colors",
                isFav
                  ? "fav-heart-beat fill-destructive text-destructive [animation-delay:0ms]"
                  : "text-foreground/70",
              )}
            />
          </span>
        </button>
      </div>

      <div className={cn("flex flex-1 flex-col px-1 pb-1", list && "sm:py-2")}>
        {/* Lớp phủ ::after của link này trải kín cả thẻ: bấm chỗ nào cũng mở chi tiết.
            Nút tim và nút Đặt lịch có z-10 nên nằm trên lớp phủ, bấm vẫn làm việc riêng.
            Vòng focus bàn phím vẽ quanh cả thẻ. */}
        <Link
          to="/dich-vu/$serviceId"
          params={{ serviceId: id }}
          className={cn(
            "font-display text-base font-bold tracking-[-0.01em] group-hover:text-primary focus-visible:outline-none",
            "after:absolute after:inset-0 after:rounded-2xl after:content-['']",
            "focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-2 focus-visible:after:ring-offset-background",
            list && "sm:text-lg",
          )}
        >
          {s.name}
        </Link>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden="true" /> {s.duration_minutes} phút
          </span>
          <ServiceRating service={s} />
        </p>
        <p
          className={cn(
            "mt-2 text-sm leading-[1.6] text-muted-foreground",
            list ? "line-clamp-3" : "line-clamp-2",
          )}
        >
          {s.description}
        </p>

        <div
          className={cn("mt-auto pt-4", list && "sm:flex sm:items-end sm:justify-between sm:gap-4")}
        >
          <p className="font-display text-xl font-extrabold tracking-[-0.02em]">
            {formatVND(s.price)}
          </p>
          <Button
            asChild
            className={cn(
              "relative z-10 mt-3 h-11 w-full gap-2 rounded-xl",
              list && "sm:mt-0 sm:w-auto sm:px-6",
            )}
          >
            <Link to="/dat-lich" search={{ services: id }}>
              <CalendarCheck className="size-4" />
              Đặt lịch
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
