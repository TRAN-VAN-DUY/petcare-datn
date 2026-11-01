import { Search, X } from "lucide-react";
import { Input } from "@/FE/components/ui/input";
import { cn } from "@/FE/lib/utils";

// Token "quick" 200ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Thanh tìm kiếm theo tên, giống và nút lọc theo loài (kèm số bé mỗi loài) */
export function PetFilterBar({
  search,
  onSearchChange,
  species,
  onSpeciesChange,
  total,
  speciesCounts,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  species: string;
  onSpeciesChange: (value: string) => void;
  total: number;
  speciesCounts: { id: string; count: number }[];
}) {
  return (
    <div
      data-reveal
      className="flex flex-col gap-3 rounded-2xl bg-card p-3 ring-1 ring-border sm:flex-row sm:items-center"
    >
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Tìm theo tên hoặc giống, ví dụ: Mũm Mĩm, Husky…"
          aria-label="Tìm thú cưng"
          className="h-11 rounded-xl pl-10 pr-11"
        />
        {search && (
          <button
            type="button"
            aria-label="Xóa từ khóa"
            onClick={() => onSearchChange("")}
            className={`absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground ${focusRing}`}
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      <div
        className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]"
        role="tablist"
        aria-label="Lọc theo loài"
      >
        {[{ id: "all", count: total }, ...speciesCounts].map((item) => {
          const active = species === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSpeciesChange(item.id)}
              className={cn(
                `inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold transition-colors ${quick} ${focusRing}`,
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              {item.id === "all" ? "Tất cả" : item.id}
              <span
                className={cn(
                  "rounded-full px-1.5 text-xs tabular-nums",
                  active ? "bg-primary-foreground/20" : "bg-secondary",
                )}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
