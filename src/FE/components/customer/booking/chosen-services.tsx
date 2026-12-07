import { Link } from "@tanstack/react-router";
import { Clock } from "lucide-react";
import { Hint, focusRing } from "@/FE/components/customer/booking/booking-parts";
import { formatDuration } from "@/FE/components/customer/booking/booking-format";
import { formatVND } from "@/FE/lib/format";
import type { Service } from "@/FE/types";

/** Dịch vụ sử dụng: danh sách đã chọn kèm tổng thời gian và tạm tính */
export function ChosenServices({
  chosen,
  loading,
  droppedCount = 0,
  totalMinutes,
  totalPrice,
}: {
  chosen: Service[];
  loading: boolean;
  /** Số dịch vụ đã chọn nhưng không còn cung cấp (đã bỏ khỏi danh sách) */
  droppedCount?: number;
  totalMinutes: number;
  totalPrice: number;
}) {
  return (
    <div id="field-services" className="scroll-mt-28 space-y-2 sm:col-span-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">Dịch vụ sử dụng ({chosen.length})</span>
        <Link
          to="/yeu-thich"
          search={chosen.length ? { selected: chosen.map((s) => s.id).join(",") } : {}}
          className={`inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-primary hover:underline ${focusRing}`}
        >
          Đổi dịch vụ
        </Link>
      </div>
      {loading ? (
        <div className="h-24 animate-pulse rounded-2xl bg-surface-2 motion-reduce:animate-none" />
      ) : chosen.length === 0 ? (
        <>
          <Hint warn>
            Không tìm thấy dịch vụ đã chọn, có thể dịch vụ đã ngừng cung cấp. Bạn chọn lại ở trang
            Dịch vụ nhé.
          </Hint>
          <Link
            to="/dich-vu"
            className={`inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-primary hover:underline ${focusRing}`}
          >
            Chọn dịch vụ
          </Link>
        </>
      ) : (
        <>
          {droppedCount > 0 && (
            <Hint warn>
              {droppedCount} dịch vụ bạn chọn đã ngừng cung cấp nên chúng tôi đã bỏ ra khỏi lịch
              này.
            </Hint>
          )}
          <div className="overflow-hidden rounded-2xl ring-1 ring-border">
            <ul className="divide-y divide-border">
              {chosen.map((s) => (
                <li key={s.id} className="flex items-center gap-3 bg-card p-3">
                  {s.image_url ? (
                    <img
                      src={s.image_url}
                      alt={`Ảnh minh hoạ dịch vụ ${s.name}`}
                      width={160}
                      height={120}
                      loading="lazy"
                      className="aspect-[4/3] w-16 shrink-0 rounded-lg object-cover sm:w-20"
                    />
                  ) : (
                    <span className="aspect-[4/3] w-16 shrink-0 rounded-lg bg-surface-2 sm:w-20" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-primary">{s.category_name}</p>
                    <p className="font-semibold leading-snug">{s.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="size-3.5" aria-hidden="true" />
                      {s.duration_minutes} phút
                    </p>
                  </div>
                  <span className="shrink-0 font-display font-extrabold">{formatVND(s.price)}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-2/60 px-3 py-2.5 text-sm">
              <span className="text-muted-foreground">
                Tổng thời gian <b className="text-foreground">{formatDuration(totalMinutes)}</b>
              </span>
              <span className="text-muted-foreground">
                Tạm tính{" "}
                <b className="font-display text-base text-primary">{formatVND(totalPrice)}</b>
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
