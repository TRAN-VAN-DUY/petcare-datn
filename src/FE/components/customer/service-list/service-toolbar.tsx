import { LayoutGrid, List, SlidersHorizontal } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/FE/components/ui/select";
import { cn } from "@/FE/lib/utils";
import {
  sortOptions,
  type ServiceView,
  type SortId,
} from "@/FE/components/customer/service-list/filter-options";

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Thanh công cụ: số kết quả, sắp xếp, đổi kiểu hiển thị */
export function ServiceToolbar({
  activeCount,
  onToggleFilters,
  resultCount,
  sort,
  onSortChange,
  view,
  onViewChange,
}: {
  activeCount: number;
  onToggleFilters: () => void;
  resultCount: number;
  sort: SortId;
  onSortChange: (sort: SortId) => void;
  view: ServiceView;
  onViewChange: (view: ServiceView) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/60 bg-card px-3 py-2.5 sm:gap-3 sm:px-4">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-10 lg:hidden"
          aria-haspopup="dialog"
          onClick={onToggleFilters}
        >
          <SlidersHorizontal className="size-4" />
          Bộ lọc{activeCount > 0 && ` (${activeCount})`}
        </Button>
        {/* Ẩn khỏi giao diện, chỉ để trình đọc màn hình báo số kết quả khi lọc */}
        <p className="sr-only" aria-live="polite">
          {resultCount === 0 ? "Không có dịch vụ phù hợp" : `Tìm thấy ${resultCount} dịch vụ`}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span className="hidden text-sm text-muted-foreground sm:inline">Sắp xếp:</span>
        <Select value={sort} onValueChange={(v) => onSortChange(v as SortId)}>
          <SelectTrigger className="h-10 w-[168px] sm:w-[190px]" aria-label="Sắp xếp dịch vụ">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map((o) => (
              <SelectItem key={o.id} value={o.id}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div
          className="flex rounded-lg border border-border/60 p-0.5"
          role="group"
          aria-label="Kiểu hiển thị"
        >
          {(
            [
              ["grid", LayoutGrid, "Dạng lưới"],
              ["list", List, "Dạng danh sách"],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              aria-label={label}
              aria-pressed={view === id}
              onClick={() => onViewChange(id)}
              className={cn(
                `flex size-10 items-center justify-center rounded-md transition-colors ${quick} ${focusRing}`,
                view === id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
