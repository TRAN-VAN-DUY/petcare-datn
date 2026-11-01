import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Checkbox } from "@/FE/components/ui/checkbox";
import { Input } from "@/FE/components/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@/FE/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/FE/components/ui/select";
import { useFavorites } from "@/FE/hooks/use-favorites";
import { cn } from "@/FE/lib/utils";
import { useCategories, useServices } from "@/FE/hooks/queries/use-public";
import { ServiceCard } from "@/FE/components/service-card";

export const Route = createFileRoute("/dich-vu")({
  head: () => ({
    meta: [
      { title: "Bảng giá dịch vụ thú cưng — PetCare Clinic" },
      {
        name: "description",
        content:
          "Khám bệnh, tiêm phòng, spa, xét nghiệm và phẫu thuật cho chó mèo với giá công khai.",
      },
      { property: "og:title", content: "Dịch vụ & bảng giá — PetCare Clinic" },
      {
        property: "og:description",
        content:
          "Lọc dịch vụ theo loại và mức giá, thêm vào danh sách dịch vụ đã chọn để đặt lịch.",
      },
    ],
  }),
  component: ServicesRoute,
});

function ServicesRoute() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return pathname === "/dich-vu" ? <ServicesPage /> : <Outlet />;
}

// Nhóm thời lượng theo dữ liệu thật của dịch vụ (phút)
const durationBuckets = [
  { id: "short", label: "Tối đa 30 phút", test: (m: number) => m <= 30 },
  { id: "medium", label: "31 – 60 phút", test: (m: number) => m > 30 && m <= 60 },
  { id: "long", label: "Trên 60 phút", test: (m: number) => m > 60 },
] as const;

const sortOptions = [
  { id: "default", label: "Theo nhóm dịch vụ" },
  { id: "price-asc", label: "Giá thấp đến cao" },
  { id: "price-desc", label: "Giá cao đến thấp" },
  { id: "duration-asc", label: "Thời gian ngắn nhất" },
  { id: "name", label: "Tên A – Z" },
] as const;
type SortId = (typeof sortOptions)[number]["id"];

const PRICE_STEP = 50000;

/** Giữ giá trị cũ thêm một nhịp: gõ từ khoá hoặc kéo thanh giá xong 300ms mới gọi API */
function useDebouncedValue<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

// Số dịch vụ mỗi trang: đủ 2 hàng khi lưới 4 cột trên màn rộng
const PAGE_SIZE = 8;

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// useState lưu vào sessionStorage (mất khi đóng tab), dùng để giữ bộ lọc khi đi xem chi tiết rồi quay lại
function useSessionState<T>(key: string, initial: T) {
  const storageKey = `petcare-dich-vu:${key}`;
  const [value, setValue] = useState<T>(() => {
    if (typeof window === "undefined") return initial;
    try {
      const saved = window.sessionStorage.getItem(storageKey);
      return saved === null ? initial : (JSON.parse(saved) as T);
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      // Trình duyệt chặn bộ nhớ phiên: vẫn chạy bình thường, chỉ không nhớ bộ lọc
    }
  }, [storageKey, value]);
  return [value, setValue] as const;
}

function ServicesPage() {
  // Bộ lọc, cách xem và trang đang xem được giữ trong phiên: xem chi tiết rồi bấm "Quay lại" vẫn còn nguyên
  const [search, setSearch] = useSessionState("search", "");
  // Lọc theo một loại dịch vụ (API nhận một categoryId)
  const [categoryId, setCategoryId] = useSessionState<number | null>("categoryId", null);
  const [durations, setDurations] = useSessionState<string[]>("durations", []);
  // null = chưa chỉnh, dùng toàn bộ khoảng giá của dữ liệu
  const [priceRange, setPriceRange] = useSessionState<[number, number] | null>("price", null);
  const [sort, setSort] = useSessionState<SortId>("sort", "default");
  const [view, setView] = useSessionState<"grid" | "list">("view", "grid");
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Toàn bộ dịch vụ: dùng để tính khoảng giá và số dịch vụ của từng loại
  const allQuery = useServices();
  const { data: categoryList } = useCategories();
  const all = useMemo(() => allQuery.data ?? [], [allQuery.data]);

  // Khoảng giá lấy từ dữ liệu, làm tròn theo bước 50.000đ
  const bounds = useMemo<[number, number]>(() => {
    if (!all.length) return [0, PRICE_STEP];
    const prices = all.map((s) => s.price);
    return [
      Math.floor(Math.min(...prices) / PRICE_STEP) * PRICE_STEP,
      Math.ceil(Math.max(...prices) / PRICE_STEP) * PRICE_STEP,
    ];
  }, [all]);
  const [priceMin, priceMax] = priceRange ?? bounds;
  const priceTouched =
    priceRange !== null && (priceRange[0] !== bounds[0] || priceRange[1] !== bounds[1]);

  // Từ khoá, loại và khoảng giá lọc phía máy chủ: GET /services?keyword&categoryId&minPrice&maxPrice
  const debouncedSearch = useDebouncedValue(search.trim());
  const debouncedPrice = useDebouncedValue(priceTouched ? priceRange : null);
  const filteredQuery = useServices({
    keyword: debouncedSearch || undefined,
    categoryId: categoryId ?? undefined,
    minPrice: debouncedPrice?.[0],
    maxPrice: debouncedPrice?.[1],
  });

  const favorites = useFavorites();

  const categoryCounts = useMemo(
    () =>
      (categoryList ?? []).map((c) => ({
        id: c.id,
        name: c.name,
        count: all.filter((s) => s.category_id === c.id).length,
      })),
    [all, categoryList],
  );

  // Thời gian thực hiện và cách sắp xếp lọc ngay trên trình duyệt
  const filtered = useMemo(() => {
    const list = (filteredQuery.data ?? []).filter(
      (s) =>
        durations.length === 0 ||
        durationBuckets.some((b) => durations.includes(b.id) && b.test(s.duration_minutes)),
    );
    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (sort === "duration-asc") sorted.sort((a, b) => a.duration_minutes - b.duration_minutes);
    if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name, "vi"));
    if (sort === "default")
      sorted.sort((a, b) => a.category_name.localeCompare(b.category_name, "vi"));
    return sorted;
  }, [filteredQuery.data, durations, sort]);

  const isLoading = filteredQuery.isLoading;
  const isError = filteredQuery.isError;

  // Phân trang: đổi bộ lọc hoặc cách sắp xếp thì quay về trang 1
  const [page, setPage] = useSessionState("page", 1);
  const resultsRef = useRef<HTMLDivElement>(null);
  // Chỉ về trang 1 khi bộ lọc thật sự đổi, không phải khi trang vừa mở lại với bộ lọc đã khôi phục
  const filterKey = JSON.stringify([search, categoryId, durations, priceRange, sort]);
  const lastFilterKey = useRef(filterKey);
  useEffect(() => {
    if (lastFilterKey.current === filterKey) return;
    lastFilterKey.current = filterKey;
    setPage(1);
  }, [filterKey, setPage]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(pageStart, pageStart + PAGE_SIZE);
  const goToPage = (next: number) => {
    setPage(next);
    // Đưa người dùng về đầu danh sách khi sang trang
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultsRef.current?.scrollIntoView({ behavior: reduce ? "instant" : "smooth", block: "start" });
  };

  const toggleIn = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  const activeCount =
    (categoryId !== null ? 1 : 0) +
    durations.length +
    (priceTouched ? 1 : 0) +
    (search.trim() ? 1 : 0);

  const clearFilters = () => {
    setSearch("");
    setCategoryId(null);
    setDurations([]);
    setPriceRange(null);
  };

  const setPriceInput = (index: 0 | 1, raw: string) => {
    const value = Number(raw.replace(/\D/g, ""));
    if (Number.isNaN(value)) return;
    const next: [number, number] = [priceMin, priceMax];
    next[index] = Math.min(Math.max(value, bounds[0]), bounds[1]);
    if (next[0] > next[1]) next[index === 0 ? 1 : 0] = next[index];
    setPriceRange(next);
  };

  const filterPanel = (
    <div className="space-y-1">
      <div className="flex items-center justify-between pb-3">
        <h2 className="font-display text-lg font-bold tracking-[-0.02em]">Bộ lọc</h2>
        <button
          type="button"
          onClick={clearFilters}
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
              onChange={() => setCategoryId((current) => (current === id ? null : id))}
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
          onValueChange={(v) => setPriceRange([v[0]!, v[1]!])}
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
          <PriceInput label="Giá từ" value={priceMin} onChange={(v) => setPriceInput(0, v)} />
          <span className="text-muted-foreground" aria-hidden="true">
            –
          </span>
          <PriceInput label="Giá đến" value={priceMax} onChange={(v) => setPriceInput(1, v)} />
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
            onChange={() => setDurations((list) => toggleIn(list, b.id))}
          />
        ))}
      </FilterGroup>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 md:py-12 lg:px-10">
      <h1 className="font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
        Dịch vụ & bảng giá
      </h1>

      {/* Thanh tìm kiếm trải hết chiều ngang, dính ngay dưới thanh menu (cao 64px khi đã cuộn) */}
      <div className="sticky top-16 z-30 -mx-4 mt-6 bg-background px-4 py-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="relative">
          <Search
            className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Tìm dịch vụ"
            placeholder="Tìm theo tên dịch vụ, ví dụ: tiêm phòng, siêu âm, tắm…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-14 rounded-2xl border-border/70 bg-card pl-14 pr-14 text-base shadow-[0_16px_40px_-32px_rgb(0_0_0/0.45)] [&::-webkit-search-cancel-button]:hidden"
          />
          {search && (
            <button
              type="button"
              aria-label="Xóa từ khóa"
              onClick={() => setSearch("")}
              className={`absolute right-2 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground ${focusRing}`}
            >
              <X className="size-5" />
            </button>
          )}
        </form>
      </div>

      <div
        ref={resultsRef}
        className="mt-4 grid scroll-mt-40 items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8"
      >
        {/* Bộ lọc: cột trái cố định trên desktop; màn nhỏ dùng ngăn kéo ở cuối trang */}
        <aside
          aria-label="Bộ lọc dịch vụ"
          className="hidden rounded-2xl border border-border/60 bg-card p-5 shadow-[0_16px_40px_-32px_rgb(0_0_0/0.4)] [scrollbar-width:thin] lg:sticky lg:top-[152px] lg:block lg:max-h-[calc(100dvh-168px)] lg:overflow-y-auto lg:overscroll-contain"
        >
          {filterPanel}
        </aside>

        <div className="min-w-0">
          {/* Thanh công cụ: số kết quả, sắp xếp, đổi kiểu hiển thị */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/60 bg-card px-3 py-2.5 sm:gap-3 sm:px-4">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-10 lg:hidden"
                aria-haspopup="dialog"
                onClick={() => setFiltersOpen((v) => !v)}
              >
                <SlidersHorizontal className="size-4" />
                Bộ lọc{activeCount > 0 && ` (${activeCount})`}
              </Button>
              {/* Ẩn khỏi giao diện, chỉ để trình đọc màn hình báo số kết quả khi lọc */}
              <p className="sr-only" aria-live="polite">
                {filtered.length === 0
                  ? "Không có dịch vụ phù hợp"
                  : `Tìm thấy ${filtered.length} dịch vụ`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden text-sm text-muted-foreground sm:inline">Sắp xếp:</span>
              <Select value={sort} onValueChange={(v) => setSort(v as SortId)}>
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
                    onClick={() => setView(id)}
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

          {isLoading ? (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {Array.from({ length: 6 }, (_, i) => (
                <div
                  key={i}
                  className="h-[400px] animate-pulse rounded-2xl bg-surface-2 motion-reduce:animate-none"
                />
              ))}
            </div>
          ) : isError ? (
            <div
              role="alert"
              className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center"
            >
              <p className="font-display text-lg font-bold">Chưa tải được danh sách dịch vụ</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Bạn kiểm tra kết nối mạng rồi thử lại nhé.
              </p>
              <Button
                type="button"
                variant="outline"
                className="mt-6 h-11"
                onClick={() => void filteredQuery.refetch()}
              >
                Thử lại
              </Button>
            </div>
          ) : filtered.length === 0 ? (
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
              <Button type="button" variant="outline" className="mt-5" onClick={clearFilters}>
                Xóa tất cả bộ lọc
              </Button>
            </div>
          ) : (
            <ul
              className={cn(
                "mt-5 grid gap-5",
                view === "grid" ? "sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" : "grid-cols-1",
              )}
            >
              {pageItems.map((s) => (
                <li key={s.id}>
                  <ServiceCard
                    service={s}
                    view={view}
                    isFav={favorites.isFavorite(s.id)}
                    onToggleFav={() => void favorites.toggle(s)}
                  />
                </li>
              ))}
            </ul>
          )}

          {totalPages > 1 && (
            <Pagination page={currentPage} total={totalPages} onChange={goToPage} />
          )}
        </div>
      </div>

      {/* Bộ lọc trên màn nhỏ: ngăn kéo trượt từ trái */}
      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent
          side="left"
          className="flex w-[88vw] max-w-sm flex-col gap-0 overflow-y-auto p-5"
        >
          <SheetTitle className="sr-only">Bộ lọc dịch vụ</SheetTitle>
          <div className="flex-1">{filterPanel}</div>
          <Button
            type="button"
            className="sticky bottom-0 mt-4 h-12 w-full rounded-xl"
            onClick={() => setFiltersOpen(false)}
          >
            Xem {filtered.length} dịch vụ
          </Button>
        </SheetContent>
      </Sheet>
    </div>
  );
}

// Thanh phân trang: trang trước, số trang, trang sau (vùng bấm 44px)
function Pagination({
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
