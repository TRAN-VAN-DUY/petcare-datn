import { Link } from "@tanstack/react-router";
import { ServiceCard } from "@/FE/components/customer/service-card";
import { CalendarCheck2 } from "lucide-react";
import type { OftenBookedService, Service } from "@/FE/types";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/**
 * Khối gợi ý cuối trang chi tiết dịch vụ.
 * Ưu tiên "Dịch vụ thường đi kèm" (đếm từ lịch hẹn thật có đặt chung); chưa có dữ liệu thì
 * gợi ý các dịch vụ cùng danh mục. Tiêu đề luôn là "Dịch vụ thường đi kèm".
 * Khối gợi ý tách riêng: nền khác màu, bo góc trên, chạy hết chiều ngang để không lẫn với phần tab phía trên
 */
export function RelatedServices({
  often,
  loading,
  related,
  isFavorite,
  onToggleFav,
}: {
  often: OftenBookedService[];
  loading: boolean;
  related: Service[];
  isFavorite: (serviceId: number) => boolean;
  onToggleFav: (service: Service) => void;
}) {
  const showOften = loading || often.length > 0;
  const items: (Service & { together_count?: number })[] = showOften ? often : related;
  return (
    <section className="relative mt-8 rounded-t-[40px] border-t border-primary/20 bg-[color-mix(in_oklab,var(--color-primary)_10%,var(--color-background))] pb-24 pt-16 shadow-[0_-24px_48px_-40px_rgb(0_0_0/0.35)] dark:bg-[color-mix(in_oklab,var(--color-primary)_6%,var(--color-card))] md:pt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">
          Gợi ý thêm
        </p>
        <h2 className="mt-2 text-balance font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
          Dịch vụ thường đi kèm
        </h2>
        <p className="mt-3 max-w-[65ch] text-[15px] leading-[1.65] text-muted-foreground md:text-base">
          Đặt chung một lần để khám chữa và chăm sóc được hiệu quả nhất.
        </p>
        {loading ? (
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
            {[0, 1, 2].map((k) => (
              <li
                key={k}
                className="h-[480px] animate-pulse rounded-3xl bg-card motion-reduce:animate-none"
              />
            ))}
          </ul>
        ) : items.length > 0 ? (
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <li key={item.id} className="flex flex-col">
                {item.together_count !== undefined && (
                  <p className="mb-3 inline-flex items-center gap-1.5 self-start rounded-full bg-card px-3 py-1 text-xs font-medium text-primary">
                    <CalendarCheck2 className="size-3.5" aria-hidden="true" />
                    Đặt chung trong {item.together_count} lịch hẹn
                  </p>
                )}
                <ServiceCard
                  service={item}
                  isFav={isFavorite(item.id)}
                  onToggleFav={() => onToggleFav(item)}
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
  );
}
