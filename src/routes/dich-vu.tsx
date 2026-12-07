import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Input } from "@/FE/components/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@/FE/components/ui/sheet";
import { useFavorites } from "@/FE/hooks/use-favorites";
import { useDebounced } from "@/FE/hooks/use-debounced";
import { useCategories, useServices } from "@/FE/hooks/queries/use-public";
import {
  PRICE_STEP,
  durationBuckets,
  type ServiceView,
  type SortId,
} from "@/FE/components/customer/service-list/filter-options";
import { ServiceFilterPanel } from "@/FE/components/customer/service-list/service-filter-panel";
import { ServiceToolbar } from "@/FE/components/customer/service-list/service-toolbar";
import { Pagination, ServiceResults } from "@/FE/components/customer/service-list/service-results";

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
  // ?loai=<id loại dịch vụ>: mở trang và lọc sẵn đúng loại đó (ví dụ bấm tên loại trên đường dẫn ở trang chi tiết)
  validateSearch: (search: Record<string, unknown>): { loai?: number } => {
    const loai = Number(search["loai"]);
    return Number.isInteger(loai) && loai > 0 ? { loai } : {};
  },
  component: ServicesRoute,
});

function ServicesRoute() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return pathname === "/dich-vu" ? <ServicesPage /> : <Outlet />;
}

// Số dịch vụ mỗi trang: đủ 2 hàng khi lưới 4 cột trên màn rộng
const PAGE_SIZE = 8;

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
  const [view, setView] = useSessionState<ServiceView>("view", "grid");
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Đến từ đường dẫn có ?loai=: bỏ các bộ lọc cũ, chỉ lọc đúng loại đó, rồi xoá tham số khỏi địa chỉ
  const { loai } = Route.useSearch();
  const navigate = useNavigate();
  useEffect(() => {
    if (loai === undefined) return;
    setSearch("");
    setDurations([]);
    setPriceRange(null);
    setCategoryId(loai);
    void navigate({ to: "/dich-vu", search: {}, replace: true, resetScroll: false });
  }, [loai, navigate, setSearch, setDurations, setPriceRange, setCategoryId]);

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
  const debouncedSearch = useDebounced(search.trim());
  const debouncedPrice = useDebounced(priceTouched ? priceRange : null);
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
    <ServiceFilterPanel
      all={all}
      activeCount={activeCount}
      onClear={clearFilters}
      categoryCounts={categoryCounts}
      categoryId={categoryId}
      onCategoryToggle={(id) => setCategoryId((current) => (current === id ? null : id))}
      bounds={bounds}
      priceMin={priceMin}
      priceMax={priceMax}
      onPriceRangeChange={setPriceRange}
      onPriceInput={setPriceInput}
      durations={durations}
      onDurationToggle={(id) => setDurations((list) => toggleIn(list, id))}
    />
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
          className="hidden rounded-2xl border border-border/60 bg-card p-5 shadow-[0_16px_40px_-32px_rgb(0_0_0/0.4)] [scrollbar-gutter:stable] [scrollbar-width:thin] lg:sticky lg:top-[152px] lg:block lg:max-h-[calc(100dvh-168px)] lg:overflow-y-auto lg:overscroll-contain"
        >
          {filterPanel}
        </aside>

        <div className="min-w-0">
          <ServiceToolbar
            activeCount={activeCount}
            onToggleFilters={() => setFiltersOpen((v) => !v)}
            resultCount={filtered.length}
            sort={sort}
            onSortChange={setSort}
            view={view}
            onViewChange={setView}
          />

          <ServiceResults
            isLoading={isLoading}
            isError={isError}
            onRetry={() => void filteredQuery.refetch()}
            total={filtered.length}
            onClearFilters={clearFilters}
            items={pageItems}
            view={view}
            isFavorite={favorites.isFavorite}
            onToggleFav={(s) => void favorites.toggle(s)}
          />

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
