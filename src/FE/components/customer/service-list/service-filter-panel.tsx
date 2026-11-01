import { useState, type ReactNode } from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { ChevronDown } from "lucide-react";
import { Checkbox } from "@/FE/components/ui/checkbox";
import { Input } from "@/FE/components/ui/input";
import { cn } from "@/FE/lib/utils";
import type { Service } from "@/FE/types";
import { PRICE_STEP, durationBuckets } from "@/FE/components/customer/service-list/filter-options";

// Bộ lọc trang Dịch vụ: loại dịch vụ, khoảng giá, thời gian thực hiện

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Khung bộ lọc, dùng ở cột trái (desktop) và trong ngăn kéo (màn nhỏ) */
export function ServiceFilterPanel({
  all,
  activeCount,
  onClear,
  categoryCounts,
  categoryId,
  onCategoryToggle,
  bounds,
  priceMin,
  priceMax,
  onPriceRangeChange,
  onPriceInput,
  durations,
  onDurationToggle,
}: {
  all: Service[];
  activeCount: number;
  onClear: () => void;
  categoryCounts: { id: number; name: string; count: number }[];
  categoryId: number | null;
  onCategoryToggle: (id: number) => void;
  bounds: [number, number];
  priceMin: number;
  priceMax: number;
  onPriceRangeChange: (range: [number, number]) => void;
  onPriceInput: (index: 0 | 1, raw: string) => void;
  durations: string[];
  onDurationToggle: (id: string) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between pb-3">
        <h2 className="font-display text-lg font-bold tracking-[-0.02em]">Bộ lọc</h2>
        <button
          type="button"
          onClick={onClear}
          disabled={activeCount === 0}
          className={`-mr-2 min-h-11 rounded-lg px-2 text-sm font-semibold text-primary transition-opacity hover:underline disabled:cursor-default disabled:opacity-40 disabled:no-underline ${quick} ${focusRing}`}
        >
          Xóa lọc
        </button>
      </div>

      <FilterGroup title="Loại dịch vụ">
        {categoryCounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có loại dịch vụ.</p>
        ) : (
          categoryCounts.map(({ id, name, count }) => (
            <FilterCheck
              key={id}
              id={`cat-${id}`}
              label={name}
              count={count}
              checked={categoryId === id}
              onChange={() => onCategoryToggle(id)}
            />
          ))
        )}
      </FilterGroup>

      <FilterGroup title="Khoảng giá">
        <SliderPrimitive.Root
          min={bounds[0]}
          max={bounds[1]}
          step={PRICE_STEP}
          minStepsBetweenThumbs={0}
          value={[priceMin, priceMax]}
          onValueChange={(v) => onPriceRangeChange([v[0]!, v[1]!])}
          className="relative mt-2 flex h-6 w-full touch-none select-none items-center"
        >
          <SliderPrimitive.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-primary/20">
            <SliderPrimitive.Range className="absolute h-full bg-primary" />
          </SliderPrimitive.Track>
          {(["Giá thấp nhất", "Giá cao nhất"] as const).map((label) => (
            <SliderPrimitive.Thumb
              key={label}
              aria-label={label}
              className={`block size-5 rounded-full border-2 border-primary bg-background shadow transition-transform hover:scale-110 ${quick} ${focusRing}`}
            />
          ))}
        </SliderPrimitive.Root>
        <div className="mt-4 flex items-center gap-2">
          <PriceInput label="Giá từ" value={priceMin} onChange={(v) => onPriceInput(0, v)} />
          <span className="text-muted-foreground" aria-hidden="true">
            –
          </span>
          <PriceInput label="Giá đến" value={priceMax} onChange={(v) => onPriceInput(1, v)} />
        </div>
      </FilterGroup>

      <FilterGroup title="Thời gian thực hiện">
        {durationBuckets.map((b) => (
          <FilterCheck
            key={b.id}
            id={`dur-${b.id}`}
            label={b.label}
            count={all.filter((s) => b.test(s.duration_minutes)).length}
            checked={durations.includes(b.id)}
            onChange={() => onDurationToggle(b.id)}
          />
        ))}
      </FilterGroup>
    </div>
  );
}

// Một nhóm lọc có thể thu gọn
function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border-t border-border/60 py-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`flex min-h-11 w-full items-center justify-between rounded-lg text-left text-sm font-semibold ${focusRing}`}
      >
        {title}
        <ChevronDown
          className={cn(
            `size-4 text-muted-foreground transition-transform ${quick}`,
            open && "rotate-180",
          )}
        />
      </button>
      {open && <div className="pb-1 pt-1">{children}</div>}
    </div>
  );
}

function FilterCheck({
  id,
  label,
  count,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  count: number;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      htmlFor={id}
      className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-1 text-sm text-foreground/85 hover:text-foreground"
    >
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        className="size-[18px] rounded-[5px]"
      />
      <span className="flex-1">{label}</span>
      <span className="text-xs tabular-nums text-muted-foreground">({count})</span>
    </label>
  );
}

function PriceInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (raw: string) => void;
}) {
  return (
    <label className="relative flex-1">
      <span className="sr-only">{label}</span>
      <Input
        inputMode="numeric"
        value={value.toLocaleString("vi-VN")}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 pr-6 text-sm tabular-nums"
      />
      <span
        className="pointer-events-none absolute right-2.5 top-2.5 text-sm text-muted-foreground"
        aria-hidden="true"
      >
        đ
      </span>
    </label>
  );
}
