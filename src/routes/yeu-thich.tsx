import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, CalendarCheck, Clock, Eye, ListChecks, Tag, Trash2 } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Checkbox } from "@/FE/components/ui/checkbox";
import { useAuth } from "@/FE/hooks/useAuth";
import { useFavorites } from "@/FE/hooks/use-favorites";
import { formatVND } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import type { Service } from "@/FE/lib/api-types";

export const Route = createFileRoute("/yeu-thich")({
  head: () => ({
    meta: [
      { title: "Dịch vụ đã chọn — PetCare Clinic" },
      {
        name: "description",
        content:
          "Danh sách dịch vụ bạn đã chọn, tính tổng tiền, tổng thời gian và chuyển sang đặt lịch.",
      },
      { property: "og:title", content: "Dịch vụ đã chọn" },
      { property: "og:description", content: "Chọn dịch vụ đã lưu và đặt lịch chỉ với một chạm." },
    ],
  }),
  component: FavoritesPage,
});

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// Lưới cột dùng chung cho dòng tiêu đề và từng dòng dịch vụ (máy tính), giống bảng giỏ hàng
const cartColumns =
  "md:grid md:grid-cols-[44px_minmax(0,1fr)_130px_110px_100px] md:items-center md:gap-4";

const delay = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as CSSProperties;

// 90 -> "1 giờ 30 phút", 45 -> "45 phút"
const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} phút`;
  return rest ? `${hours} giờ ${rest} phút` : `${hours} giờ`;
};

function FavoritesPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const favorites = useFavorites();
  const [selected, setSelected] = useState<number[]>([]);

  useEffect(() => {
    if (!loading && !user) {
      void navigate({ to: "/dang-nhap", search: { returnTo: "/yeu-thich" } });
    }
  }, [loading, navigate, user]);

  // GET /me/favorites trả về đủ thông tin dịch vụ (tên, loại, giá, thời lượng)
  const items = favorites.services;

  // Gom theo loại dịch vụ, giống giỏ hàng gom theo cửa hàng
  const groups = useMemo(() => {
    const map = new Map<string, Service[]>();
    for (const item of items)
      map.set(item.category_name, [...(map.get(item.category_name) ?? []), item]);
    return Array.from(map, ([category, services]) => ({ category, services }));
  }, [items]);

  // Bỏ khỏi ô đã tích những dịch vụ vừa bị bỏ khỏi danh sách
  useEffect(() => {
    // Giữ nguyên mảng cũ khi không có gì thay đổi để không render lại vô ích
    setSelected((current) => {
      const next = current.filter((id) => favorites.ids.includes(id));
      return next.length === current.length ? current : next;
    });
  }, [favorites.ids]);

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để xem dịch vụ đã chọn</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Bạn cần đăng nhập để xem và quản lý danh sách dịch vụ đã chọn.
        </p>
        <Button asChild className="mt-6">
          <Link to="/dang-nhap" search={{ returnTo: "/yeu-thich" }}>
            Đăng nhập
          </Link>
        </Button>
      </div>
    );
  }

  // Tài khoản nhân viên không có danh sách dịch vụ đã chọn (API chỉ dành cho Khách)
  if (!loading && user && !favorites.isCustomer) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Chỉ dành cho tài khoản khách</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Danh sách dịch vụ đã chọn dùng để khách đặt lịch cho bé cưng.
        </p>
        <Button asChild className="mt-6 h-11">
          <Link to="/dich-vu">Xem dịch vụ</Link>
        </Button>
      </div>
    );
  }

  const busy = loading || favorites.isLoading;
  const chosen = items.filter((item) => selected.includes(item.id));
  const total = chosen.reduce((sum, item) => sum + item.price, 0);
  const totalMinutes = chosen.reduce((sum, item) => sum + item.duration_minutes, 0);
  const allSelected = items.length > 0 && selected.length === items.length;
  const hasItems = !busy && items.length > 0;

  const setMany = (ids: number[], on: boolean) =>
    setSelected((current) =>
      on ? Array.from(new Set([...current, ...ids])) : current.filter((id) => !ids.includes(id)),
    );
  const book = () => navigate({ to: "/dat-lich", search: { services: selected.join(",") } });

  return (
    <div className={cn("relative", hasItems ? "pb-44 md:pb-36" : "pb-16")}>
      {/* Đầu trang: chữ "đã chọn" tô màu chuyển sắc, gạch chân tự vẽ.
          Quầng màu nhạt (xanh bên trái, hồng bên phải) mờ dần về dưới, không có mép cắt cứng */}
      <section className="relative bg-[radial-gradient(55%_90%_at_0%_0%,color-mix(in_oklab,var(--color-primary)_14%,transparent),transparent_70%),radial-gradient(45%_80%_at_100%_0%,color-mix(in_oklab,var(--color-destructive)_10%,transparent),transparent_70%)]">
        <div className="relative mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-4 pb-4 pt-12 sm:px-6 md:pt-16">
          <div>
            <p
              data-reveal
              className="inline-flex items-center gap-2 rounded-full bg-card/80 px-3 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary ring-1 ring-primary/20 backdrop-blur"
            >
              <ListChecks className="fav-heart-beat size-3.5 text-primary" aria-hidden="true" />
              Danh sách của bạn
            </p>
            <h1
              data-reveal
              style={delay(80)}
              className="mt-4 text-balance font-display text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl"
            >
              Dịch vụ{" "}
              <span className="relative inline-block">
                <span className="bg-linear-to-r from-destructive via-[color-mix(in_oklab,var(--color-destructive)_50%,var(--color-primary))] to-primary bg-clip-text text-transparent">
                  đã chọn
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 200 12"
                  preserveAspectRatio="none"
                  className="absolute -bottom-2 left-0 h-3 w-full text-destructive/70"
                >
                  <path
                    className="draw-line"
                    d="M2 8 Q 60 2 110 6 T 198 4"
                    pathLength={1}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              {items.length > 0 && (
                <span className="ml-3 inline-flex translate-y-[-0.35em] items-center rounded-full bg-primary/12 px-3 py-1 align-middle font-sans text-sm font-semibold tracking-normal text-primary">
                  {items.length} dịch vụ
                </span>
              )}
            </h1>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {busy ? (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2].map((key) => (
              <div key={key} className="h-24 animate-pulse rounded-2xl bg-surface-2" />
            ))}
          </div>
        ) : favorites.isError ? (
          <div
            role="alert"
            className="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-12 text-center"
          >
            <p className="font-display text-xl font-bold">Chưa tải được danh sách</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Bạn kiểm tra kết nối mạng rồi thử lại nhé.
            </p>
            <Button
              variant="outline"
              className="mt-6 h-11"
              onClick={() => void favorites.refetch()}
            >
              Thử lại
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div
            data-reveal
            className="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-12 text-center"
          >
            <img
              src="/petcare-images/png/rong-03-yeu-thich-trong.png"
              alt="Hộp trống, chưa có dịch vụ nào được chọn"
              width={240}
              height={180}
              loading="lazy"
              className="h-36 w-auto"
            />
            <p className="mt-5 font-display text-xl font-bold tracking-[-0.01em]">
              Bạn chưa chọn dịch vụ nào
            </p>
            <p className="mt-2 max-w-[40ch] text-sm leading-[1.65] text-muted-foreground">
              Bấm nút thêm ở góc thẻ dịch vụ để đưa vào đây, rồi tích các dịch vụ muốn đặt cho bé
              cưng.
            </p>
            <Button asChild className="mt-6 h-11 gap-2 rounded-xl px-6">
              <Link to="/dich-vu">
                Xem dịch vụ
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        ) : (
          <>
            {/* Bảng gộp trong một thẻ: dòng tiêu đề cột, tiêu đề nhóm và các dòng dịch vụ */}
            <div
              data-reveal
              className="overflow-hidden rounded-[28px] bg-card shadow-[0_28px_64px_-44px_rgb(0_0_0/0.55)] ring-1 ring-border"
            >
              {/* Dòng tiêu đề cột (chỉ trên máy tính) */}
              <div
                className={cn(
                  "hidden border-b border-border bg-surface-2/70 px-5 py-3.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground",
                  cartColumns,
                )}
              >
                <span className="flex justify-center">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={(checked) =>
                      setSelected(checked ? items.map((item) => item.id) : [])
                    }
                    aria-label="Chọn tất cả dịch vụ"
                  />
                </span>
                <span>Dịch vụ</span>
                <span>Đơn giá</span>
                <span>Thời gian</span>
                <span className="text-right">Thao tác</span>
              </div>

              {groups.map((group, index) => {
                const groupIds = group.services.map((service) => service.id);
                const groupChecked = groupIds.every((id) => selected.includes(id));
                return (
                  <section
                    key={group.category}
                    aria-label={group.category}
                    className={cn(index > 0 && "border-t border-border")}
                  >
                    {/* Tiêu đề nhóm: chọn cả nhóm */}
                    <div className="flex items-center justify-between gap-3 bg-linear-to-r from-primary/8 via-primary/3 to-transparent px-5 py-1">
                      <label className="inline-flex min-h-12 cursor-pointer items-center gap-3">
                        <span className="flex justify-center md:w-[44px]">
                          <Checkbox
                            checked={groupChecked}
                            onCheckedChange={(checked) => setMany(groupIds, checked === true)}
                            aria-label={`Chọn cả nhóm ${group.category}`}
                          />
                        </span>
                        <span className="flex size-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
                          <Tag className="size-3.5" aria-hidden="true" />
                        </span>
                        <span className="text-sm font-semibold">{group.category}</span>
                      </label>
                      <span className="shrink-0 whitespace-nowrap rounded-full bg-background/80 px-2.5 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-border">
                        {group.services.length} dịch vụ
                      </span>
                    </div>

                    <ul className="divide-y divide-border/60">
                      {group.services.map((service) => (
                        <CartRow
                          key={service.id}
                          service={service}
                          checked={selected.includes(service.id)}
                          onCheck={(on) => setMany([service.id], on)}
                          onRemove={() => void favorites.toggle(service)}
                        />
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Thanh tổng cố định ở đáy màn hình như giỏ hàng. Gắn thẳng vào body vì lớp bọc trang có transform
          (hiệu ứng chuyển trang) làm "fixed" bám theo nội dung thay vì màn hình. */}
      {hasItems &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 shadow-[0_-16px_40px_-28px_rgb(0_0_0/0.45)] backdrop-blur-xl">
            {/* Lề phải chừa chỗ cho nút chat tròn ở góc dưới */}
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 pl-4 pr-20 sm:pl-6 xl:pr-6">
              <div className="flex items-center gap-1">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 pr-2 text-sm font-semibold">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={(checked) =>
                      setSelected(checked ? items.map((item) => item.id) : [])
                    }
                  />
                  Chọn tất cả ({items.length})
                </label>
                <button
                  type="button"
                  disabled={selected.length === 0}
                  onClick={() => void favorites.removeMany(selected)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-destructive disabled:pointer-events-none disabled:opacity-40 ${quick} ${focusRing}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  Xóa
                </button>
              </div>

              <div className="flex flex-1 items-center justify-between gap-3 sm:justify-end sm:gap-5">
                <div className="min-w-0 sm:text-right">
                  <p className="text-xs text-muted-foreground sm:text-sm">
                    Tổng ({selected.length} dịch vụ
                    {totalMinutes ? ` · ${formatDuration(totalMinutes)}` : ""}):
                  </p>
                  <p className="font-display text-xl font-extrabold tracking-[-0.02em] text-primary sm:text-2xl">
                    {formatVND(total)}
                  </p>
                  <p className="hidden text-xs text-muted-foreground lg:block">
                    Đặt xong danh sách vẫn giữ để bạn đặt tiếp cho bé cưng khác.
                  </p>
                </div>
                <Button
                  size="lg"
                  className="h-12 shrink-0 gap-2 rounded-xl px-5 sm:min-w-40"
                  disabled={selected.length === 0}
                  onClick={() => void book()}
                >
                  <CalendarCheck className="size-4" />
                  Đặt lịch
                </Button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

function CartRow({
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
  return (
    <li
      className={cn(
        `group relative flex items-start gap-3 px-5 py-4 transition-colors ${quick}`,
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
        <Link
          to="/dich-vu/$serviceId"
          params={{ serviceId: String(s.id) }}
          tabIndex={-1}
          aria-hidden="true"
          className="shrink-0 self-start overflow-hidden rounded-xl shadow-[0_8px_20px_-12px_rgb(0_0_0/0.5)] md:self-center"
        >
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
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            to="/dich-vu/$serviceId"
            params={{ serviceId: String(s.id) }}
            className={`rounded font-display text-[15px] font-bold tracking-[-0.01em] transition-colors hover:text-primary sm:text-base ${quick} ${focusRing}`}
          >
            {s.name}
          </Link>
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
          className={`hidden size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary md:flex ${quick} ${focusRing}`}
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
