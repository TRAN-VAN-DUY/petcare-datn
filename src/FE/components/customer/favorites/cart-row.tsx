import type { MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Clock, Eye, Trash2 } from "lucide-react";
import { Checkbox } from "@/FE/components/ui/checkbox";
import { formatVND } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import type { Service } from "@/FE/types";

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// Lưới cột dùng chung cho dòng tiêu đề và từng dòng dịch vụ (máy tính), giống bảng giỏ hàng
export const cartColumns =
  "md:grid md:grid-cols-[44px_minmax(0,1fr)_130px_110px_100px] md:items-center md:gap-4";

/** Một dòng dịch vụ trong bảng Dịch vụ đã chọn: ô chọn, ảnh, tên, thời gian, giá, nút bỏ */
export function CartRow({
  service: s,
  checked,
  onCheck,
  onRemove,
}: {
  service: Service;
  checked: boolean;
  onCheck: (on: boolean) => void;
  onRemove: () => void;
}) {
  // Bấm vào chỗ nào trong dòng cũng tick ô chọn, trừ các nút và liên kết riêng (ô chọn, xem chi tiết, bỏ).
  // Bàn phím vẫn dùng ô chọn như cũ nên dòng không cần nhận focus.
  const toggleRow = (e: MouseEvent<HTMLLIElement>) => {
    if ((e.target as HTMLElement).closest("a, button, input, label")) return;
    if (window.getSelection()?.toString()) return; // đang bôi đen chữ thì không đổi
    onCheck(!checked);
  };

  return (
    <li
      onClick={toggleRow}
      className={cn(
        `group relative flex cursor-pointer items-start gap-3 px-5 py-4 transition-colors ${quick}`,
        cartColumns,
        checked ? "bg-primary/[0.05]" : "hover:bg-surface-2/50",
      )}
    >
      {/* Vạch xanh bên trái khi dòng được chọn */}
      <span
        aria-hidden="true"
        className={cn(
          `absolute inset-y-3 left-0 w-1 rounded-r-full bg-primary transition-opacity ${quick}`,
          checked ? "opacity-100" : "opacity-0",
        )}
      />
      <span className="flex min-h-11 items-center md:justify-center">
        <Checkbox
          checked={checked}
          onCheckedChange={(value) => onCheck(value === true)}
          aria-label={`Chọn ${s.name}`}
        />
      </span>

      {/* Ảnh + tên; trên điện thoại kèm giá và thời gian ngay dưới tên */}
      <div className="flex min-w-0 flex-1 items-center gap-3 md:gap-4">
        <div className="shrink-0 self-start overflow-hidden rounded-xl shadow-[0_8px_20px_-12px_rgb(0_0_0/0.5)] md:self-center">
          {s.image_url ? (
            <img
              src={s.image_url}
              alt={`Ảnh minh hoạ dịch vụ ${s.name}`}
              width={1200}
              height={900}
              loading="lazy"
              className={`aspect-[4/3] w-20 object-cover transition-transform group-hover:scale-105 motion-reduce:group-hover:scale-100 sm:w-24 ${quick}`}
            />
          ) : (
            <div className="aspect-[4/3] w-20 bg-surface-2 sm:w-24" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[15px] font-bold tracking-[-0.01em] sm:text-base">
            {s.name}
          </p>
          <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{s.description}</p>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm md:hidden">
            <span className="font-display font-extrabold">{formatVND(s.price)}</span>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="size-3" aria-hidden="true" />
              {s.duration_minutes} phút
            </span>
          </p>
        </div>
      </div>

      <span className="hidden font-display text-base font-extrabold tracking-[-0.01em] md:block">
        {formatVND(s.price)}
      </span>
      <span className="hidden items-center gap-1.5 text-sm text-muted-foreground md:inline-flex">
        <Clock className="size-4 text-primary/70" aria-hidden="true" />
        {s.duration_minutes} phút
      </span>

      {/* Thao tác: nút tròn, rê chuột mới đổi màu */}
      <div className="flex shrink-0 items-center gap-1 md:justify-end">
        <Link
          to="/dich-vu/$serviceId"
          params={{ serviceId: String(s.id) }}
          aria-label={`Xem chi tiết ${s.name}`}
          title="Xem chi tiết"
          className={`flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary ${quick} ${focusRing}`}
        >
          <Eye className="size-[18px]" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Bỏ ${s.name} khỏi dịch vụ đã chọn`}
          title="Bỏ khỏi dịch vụ đã chọn"
          className={`flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive ${quick} ${focusRing}`}
        >
          <Trash2 className="size-[18px]" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}
