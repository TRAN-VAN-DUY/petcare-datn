import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { ServiceCard } from "@/FE/components/customer/service-card";
import type { ServiceView } from "@/FE/components/customer/service-list/filter-options";
import { cn } from "@/FE/lib/utils";
import type { Service } from "@/FE/types";

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Kết quả lọc dịch vụ: đang tải, lỗi, rỗng hoặc lưới thẻ dịch vụ của trang đang xem */
export function ServiceResults({
  isLoading,
  isError,
  onRetry,
  total,
  onClearFilters,
  items,
  view,
  isFavorite,
  onToggleFav,
}: {
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  total: number;
  onClearFilters: () => void;
  items: Service[];
  view: ServiceView;
  isFavorite: (serviceId: number) => boolean;
  onToggleFav: (service: Service) => void;
}) {
  if (isLoading) {
    return (
      <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="h-[400px] animate-pulse rounded-2xl bg-surface-2 motion-reduce:animate-none"
          />
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <div
        role="alert"
        className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center"
      >
        <p className="font-display text-lg font-bold">Chưa tải được danh sách dịch vụ</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Bạn kiểm tra kết nối mạng rồi thử lại nhé.
        </p>
        <Button type="button" variant="outline" className="mt-6 h-11" onClick={onRetry}>
          Thử lại
        </Button>
      </div>
    );
  }
  if (total === 0) {
    return (
      <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
        <img
          src="/petcare-images/png/rong-04-khong-tim-thay.png"
          alt="Minh họa không tìm thấy kết quả"
          width={1200}
          height={900}
          loading="lazy"
          className="w-48 rounded-xl"
        />
        <p className="mt-5 font-display text-lg font-bold">Không tìm thấy dịch vụ phù hợp</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Bạn thử bỏ bớt bộ lọc hoặc đổi từ khóa tìm kiếm.
        </p>
        <Button type="button" variant="outline" className="mt-5" onClick={onClearFilters}>
          Xóa tất cả bộ lọc
        </Button>
      </div>
    );
  }
  return (
    <ul
      className={cn(
        "mt-5 grid gap-5",
        view === "grid" ? "sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" : "grid-cols-1",
      )}
    >
      {items.map((s) => (
        <li key={s.id}>
          <ServiceCard
            service={s}
            view={view}
            isFav={isFavorite(s.id)}
            onToggleFav={() => onToggleFav(s)}
          />
        </li>
      ))}
    </ul>
  );
}

// Thanh phân trang: trang trước, số trang, trang sau (vùng bấm 44px)
export function Pagination({
  page,
  total,
  onChange,
}: {
  page: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const item = `flex min-w-11 h-11 items-center justify-center rounded-xl px-3 text-sm font-semibold transition-colors ${quick} ${focusRing}`;
  return (
    <nav
      aria-label="Phân trang dịch vụ"
      className="mt-8 flex flex-wrap items-center justify-center gap-1.5"
    >
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        className={`${item} gap-1 border border-border/60 bg-card hover:border-primary/40 hover:text-primary disabled:pointer-events-none disabled:opacity-40`}
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Trước
      </button>
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          aria-label={`Trang ${n}`}
          aria-current={n === page ? "page" : undefined}
          className={cn(
            item,
            n === page
              ? "bg-primary text-primary-foreground shadow-[0_8px_20px_-12px_var(--color-primary)]"
              : "border border-border/60 bg-card text-foreground/80 hover:border-primary/40 hover:text-primary",
          )}
        >
          {n}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page === total}
        className={`${item} gap-1 border border-border/60 bg-card hover:border-primary/40 hover:text-primary disabled:pointer-events-none disabled:opacity-40`}
      >
        Sau
        <ChevronRight className="size-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
