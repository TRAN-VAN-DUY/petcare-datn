import { Link } from "@tanstack/react-router";
import { CalendarCheck, Clock, Heart } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { formatVND } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import type { ServiceSummary } from "@/FE/lib/service-detail-api";

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// Thẻ dịch vụ dùng chung cho trang Dịch vụ và mục "Thường được đặt cùng" ở trang chi tiết
export function ServiceCard({
  service: s,
  view = "grid",
  isFav,
  onToggleFav,
}: {
  service: ServiceSummary;
  view?: "grid" | "list";
  isFav: boolean;
  onToggleFav: () => void;
}) {
  const list = view === "list";
  return (
    <article
      className={cn(
        `group flex h-full gap-4 rounded-2xl border border-border/60 bg-card p-3 shadow-[0_12px_32px_-28px_rgb(0_0_0/0.5)] transition-[transform,box-shadow,border-color] hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_24px_40px_-28px_rgb(0_0_0/0.5)] motion-reduce:hover:translate-y-0 ${quick}`,
        list ? "flex-col sm:flex-row" : "flex-col",
      )}
    >
      <div className={cn("relative shrink-0 overflow-hidden rounded-xl bg-surface-2", list && "sm:w-64")}>
        <Link to="/dich-vu/$serviceId" params={{ serviceId: s.id }} tabIndex={-1} aria-hidden="true">
          {s.image_url ? (
            <img
              src={s.image_url}
              alt={s.name}
              width={1200}
              height={900}
              loading="lazy"
              className={`aspect-[4/3] h-full w-full object-cover transition-transform group-hover:scale-[1.05] motion-reduce:group-hover:scale-100 ${quick}`}
            />
          ) : (
            <div className="aspect-[4/3] w-full" />
          )}
        </Link>
        <span className="absolute left-2.5 top-2.5 max-w-[70%] truncate rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur">
          {s.category}
        </span>
        <button
          type="button"
          aria-label={isFav ? `Bỏ ${s.name} khỏi yêu thích` : `Lưu ${s.name} vào yêu thích`}
          aria-pressed={isFav}
          onClick={onToggleFav}
          className={`absolute right-1.5 top-1.5 flex size-11 items-center justify-center rounded-full ${focusRing}`}
        >
          <span className={`flex size-8 items-center justify-center rounded-full bg-background/90 shadow-sm backdrop-blur transition-transform group-hover:scale-105 ${quick}`}>
            <Heart className={cn("size-4", isFav ? "fill-destructive text-destructive" : "text-foreground/70")} />
          </span>
        </button>
      </div>

      <div className={cn("flex flex-1 flex-col px-1 pb-1", list && "sm:py-2")}>
        <Link
          to="/dich-vu/$serviceId"
          params={{ serviceId: s.id }}
          className={`rounded font-display text-base font-bold tracking-[-0.01em] hover:text-primary ${focusRing} ${list ? "sm:text-lg" : ""}`}
        >
          {s.name}
        </Link>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="size-3.5" aria-hidden="true" /> {s.duration_minutes} phút
        </p>
        <p className={cn("mt-2 text-sm leading-[1.6] text-muted-foreground", list ? "line-clamp-3" : "line-clamp-2")}>
          {s.description}
        </p>

        <div className={cn("mt-auto pt-4", list && "sm:flex sm:items-end sm:justify-between sm:gap-4")}>
          <p className="flex items-baseline gap-1.5">
            <span className="text-xs text-muted-foreground">Từ</span>
            <span className="font-display text-xl font-extrabold tracking-[-0.02em]">{formatVND(s.price)}</span>
          </p>
          <Button asChild className={cn("mt-3 h-11 w-full gap-2 rounded-xl", list && "sm:mt-0 sm:w-auto sm:px-6")}>
            <Link to="/dat-lich" search={{ services: s.id }}>
              <CalendarCheck className="size-4" />
              Đặt lịch
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
