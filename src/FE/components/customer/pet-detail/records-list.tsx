import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight, Stethoscope } from "lucide-react";
import { Badge } from "@/FE/components/ui/badge";
import type { PetHistoryItem } from "@/FE/hooks/queries/use-customer";
import {
  APPT_STATUS,
  PAY_STATUS,
  formatApiDate,
  formatApiTime,
  formatVND,
  parseApiDate,
} from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";

// Token "quick" 200ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Danh sách thẻ lịch hẹn nằm ngang, tự cuộn dọc trong khung riêng (không kéo cả trang) */
export function RecordsList({
  items,
  selectedId,
  onSelect,
}: {
  items: PetHistoryItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  const track = useRef<HTMLUListElement>(null);
  // Còn thẻ phía dưới chưa thấy thì hiện lớp mờ ở đáy khung để báo cuộn được
  const [moreBelow, setMoreBelow] = useState(false);

  const updateEdge = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setMoreBelow(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  }, []);

  useEffect(() => {
    updateEdge();
    const el = track.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateEdge);
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateEdge, items.length]);

  // Thẻ đang chọn luôn nằm trong vùng nhìn thấy của khung (chỉ cuộn khung, không cuộn trang)
  useEffect(() => {
    const el = track.current;
    const card = el?.querySelector<HTMLElement>(`[data-appt="${selectedId}"]`);
    if (!el || !card) return;
    const outside =
      card.offsetTop < el.scrollTop ||
      card.offsetTop + card.offsetHeight > el.scrollTop + el.clientHeight;
    if (outside) el.scrollTo({ top: card.offsetTop - 4, behavior: scrollBehavior() });
  }, [selectedId]);

  return (
    <div>
      <p className="mb-2 text-sm text-muted-foreground">
        {items.length} lịch hẹn
        <span className="hidden sm:inline"> · chọn một thẻ để xem chi tiết</span>
      </p>
      <div className="relative">
        <ul
          ref={track}
          onScroll={updateEdge}
          aria-label="Các lần khám của bé"
          className="relative max-h-[360px] space-y-2 overflow-y-auto overscroll-contain p-1 [scrollbar-width:thin] lg:max-h-[528px]"
        >
          {items.map((a) => {
            const active = a.id === selectedId;
            const cancelled = a.status === "CANCELLED";
            const start = parseApiDate(a.start_at);
            return (
              <li key={a.id} data-appt={a.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  aria-controls="record-detail"
                  onClick={() => onSelect(a.id)}
                  className={cn(
                    `flex w-full items-center gap-3 rounded-2xl p-3 text-left ring-1 transition-[background-color,box-shadow] sm:gap-4 sm:p-4 ${quick} ${focusRing}`,
                    active
                      ? "bg-primary/8 shadow-md ring-2 ring-primary"
                      : "bg-card ring-border hover:bg-surface-2/50 hover:shadow-sm",
                    cancelled && !active && "opacity-75",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-14 shrink-0 place-items-center rounded-xl text-center",
                      cancelled
                        ? "bg-surface-2 text-muted-foreground"
                        : "bg-primary/10 text-primary",
                    )}
                    aria-hidden
                  >
                    <span>
                      <span className="block font-display text-xl font-extrabold leading-none tabular-nums">
                        {vnDay.format(start)}
                      </span>
                      <span className="mt-1 block text-[11.5px] font-semibold uppercase tracking-[0.12em]">
                        Th{vnMonth.format(start)}
                      </span>
                    </span>
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="sr-only">{formatApiDate(a.start_at)}, </span>
                    <span className="flex items-center gap-2">
                      <span className="font-display text-base font-bold tabular-nums sm:text-lg">
                        {formatApiTime(a.start_at)} – {formatApiTime(a.end_at)}
                      </span>
                      {a.record && (
                        <Stethoscope
                          className="size-4 shrink-0 text-primary"
                          aria-label="Có ghi chú của bác sĩ"
                        />
                      )}
                    </span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {a.doctor_name}
                    </span>
                    {/* Màn hẹp: số tiền và mã nằm ở đây thay cho cột bên phải */}
                    <span className="block text-sm text-muted-foreground sm:hidden">
                      {formatVND(a.total_amount)} · Mã TC{a.id}
                    </span>
                    <span className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Badge variant={cancelled ? "outline" : "secondary"}>
                        {APPT_STATUS[a.status] ?? a.status}
                      </Badge>
                      {!cancelled && (
                        <Badge variant={a.payment_status === "PAID" ? "default" : "outline"}>
                          {PAY_STATUS[a.payment_status] ?? a.payment_status}
                        </Badge>
                      )}
                    </span>
                  </span>

                  <span className="hidden shrink-0 flex-col items-end gap-1 text-right sm:flex">
                    <span className="font-semibold tabular-nums">{formatVND(a.total_amount)}</span>
                    <span className="text-xs text-muted-foreground">Mã TC{a.id}</span>
                  </span>
                  <ChevronRight
                    className={cn(
                      "size-5 shrink-0",
                      active ? "text-primary" : "text-muted-foreground/60",
                    )}
                    aria-hidden
                  />
                </button>
              </li>
            );
          })}
        </ul>
        {moreBelow && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 rounded-b-2xl bg-linear-to-t from-card to-transparent"
            aria-hidden
          />
        )}
      </div>
    </div>
  );
}

const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

const vnDay = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit" });
const vnMonth = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  month: "2-digit",
});
