import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/FE/lib/utils";

// Token chuyển động (CLAUDE.md): instant khi bấm, quick khi rê chuột / mở menu
export const instant =
  "duration-[120ms] ease-[cubic-bezier(.2,0,.4,1)] motion-reduce:transition-none";
export const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/* ---------- Nút: luôn cao tối thiểu 44px ---------- */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const buttonVariant: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  secondary: "border border-border bg-card text-foreground hover:bg-secondary",
  ghost: "text-muted-foreground hover:bg-secondary hover:text-foreground",
  danger: "border border-destructive/30 bg-card text-destructive hover:bg-destructive/10",
};

type AdminButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  icon?: LucideIcon;
  loading?: boolean;
};

export const AdminButton = forwardRef<HTMLButtonElement, AdminButtonProps>(
  ({ variant = "primary", icon: Icon, loading, className, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      disabled={disabled || loading}
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
        "transition-[background-color,color,transform]",
        instant,
        focusRing,
        buttonVariant[variant],
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
      ) : (
        Icon && <Icon className="size-4 shrink-0" aria-hidden />
      )}
      {children}
    </button>
  ),
);
AdminButton.displayName = "AdminButton";

/** Nút chỉ có icon: vùng bấm 44x44, bắt buộc có nhãn cho trình đọc màn hình */
export const IconButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string }
>(({ icon: Icon, label, className, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    aria-label={label}
    title={label}
    className={cn(
      "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
      quick,
      focusRing,
      className,
    )}
    {...props}
  >
    <Icon className="size-5" aria-hidden />
  </button>
));
IconButton.displayName = "IconButton";

/* ---------- Bố cục trang ---------- */

export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-balance font-display text-[28px] font-bold leading-tight tracking-[-0.02em] md:text-[32px]">
          {title}
        </h1>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(13_26_23/0.04),0_8px_24px_-16px_rgb(13_26_23/0.12)]",
        className,
      )}
    >
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-4 md:px-6">
          <div className="min-w-0">
            {title && (
              <h2 className="font-display text-lg font-bold tracking-[-0.02em]">{title}</h2>
            )}
          </div>
          {action}
        </div>
      )}
      <div className={cn("p-4 md:p-6", bodyClassName)}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "accent",
}: {
  label: string;
  value: ReactNode;
  hint?: string | undefined;
  icon: LucideIcon;
  tone?: Tone;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 md:p-6">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold leading-5 text-foreground">{label}</p>
        <span className={cn("grid size-10 place-items-center rounded-xl", toneClass[tone])}>
          <Icon className="size-5" aria-hidden />
        </span>
      </div>
      <p className="mt-2 font-display text-[28px] font-bold leading-none tracking-[-0.02em] tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-2 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

/* ---------- Nhãn trạng thái ---------- */

export type Tone = "accent" | "warn" | "danger" | "neutral";

const toneClass: Record<Tone, string> = {
  accent: "bg-accent text-primary",
  warn: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
  neutral: "bg-secondary text-muted-foreground",
};

export function StatusPill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 whitespace-nowrap rounded-full px-2 py-1 text-xs font-semibold leading-none",
        toneClass[tone],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  );
}

export const APPOINTMENT_TONE: Record<string, Tone> = {
  BOOKED: "warn",
  CHECKED_IN: "accent",
  IN_PROGRESS: "accent",
  COMPLETED: "accent",
  CANCELLED: "danger",
};

export const PAYMENT_TONE: Record<string, Tone> = { UNPAID: "warn", PAID: "accent" };

/* ---------- Trạng thái rỗng / lỗi / đang tải ---------- */

export function EmptyState({
  icon: Icon,
  title,
  action,
}: {
  icon: LucideIcon;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-accent text-primary">
        <Icon className="size-6" aria-hidden />
      </span>
      <p className="mt-4 font-display text-lg font-bold">{title}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingBlock({ label = "Đang tải dữ liệu…" }: { label?: string }) {
  return (
    <div
      className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"
      role="status"
    >
      <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
      {label}
    </div>
  );
}

export function ErrorBlock({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center" role="alert">
      <p className="text-sm text-muted-foreground">
        Chưa tải được dữ liệu. Bạn kiểm tra kết nối hoặc quyền truy cập rồi thử lại.
      </p>
      {onRetry && (
        <AdminButton variant="secondary" onClick={onRetry}>
          Thử lại
        </AdminButton>
      )}
    </div>
  );
}

/* ---------- Ô nhập ---------- */

export const fieldClass = cn(
  "min-h-11 w-full rounded-xl border border-input bg-card px-4 text-[15px] text-foreground placeholder:text-muted-foreground transition-colors hover:border-primary/40 disabled:opacity-60",
  quick,
  "focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/30",
);

export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  hint?: string | undefined;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder,
  label,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  /** Ví dụ lg:max-w-sm để ô tìm kiếm gọn lại, nhường chỗ cho bộ lọc cùng hàng */
  className?: string;
}) {
  return (
    <div className={cn("relative min-w-0 flex-1 basis-64", className)}>
      <Search
        className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        type="search"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(fieldClass, "pl-10")}
      />
    </div>
  );
}

/** Nhóm nút lọc dạng tab, mỗi nút cao 44px */
export function FilterChips<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; count?: number }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors",
              quick,
              focusRing,
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            {o.label}
            {o.count !== undefined && (
              <span
                className={cn(
                  "rounded-full px-2 text-xs tabular-nums",
                  active ? "bg-primary-foreground/20" : "bg-secondary",
                )}
              >
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Bộ lọc dạng danh sách thả xuống (gọn hơn nhóm nút khi có nhiều lựa chọn); số lượng hiện trong ngoặc */
export function FilterSelect<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; count?: number }[];
  label: string;
  className?: string;
}) {
  return (
    // flex-1: các bộ lọc giãn đều cho kín một hàng, hẹp quá thì tự xuống dòng
    <label className={cn("flex min-w-0 flex-1 basis-52 items-center gap-2", className)}>
      <span className="shrink-0 whitespace-nowrap text-sm font-semibold text-muted-foreground">
        {label}
      </span>
      <span className="relative min-w-0 flex-1">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
          className={cn(fieldClass, "cursor-pointer appearance-none pr-10 font-semibold")}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
              {o.count !== undefined ? ` (${o.count})` : ""}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
      </span>
    </label>
  );
}

/** Nút chuyển kiểu liền khối (đổi cách xem, đổi tab), khác với nhóm nút lọc */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; icon?: LucideIcon }[];
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex rounded-xl border border-border bg-secondary p-1"
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors",
              quick,
              focusRing,
              active
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o.icon && <o.icon className="size-4" aria-hidden />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Bảng: khung riêng có chiều cao cố định, cuộn bên trong, hàng tên cột ghim trên đầu ---------- */

export function DataTable({
  children,
  minWidth = 720,
  scrollKey,
  busy = false,
  fitViewport = false,
}: {
  children: ReactNode;
  minWidth?: number;
  /** Đổi giá trị này (ví dụ số trang) thì bảng cuộn về đầu */
  scrollKey?: unknown;
  /** Đang tải lại theo bộ lọc mới: giữ nguyên hàng tên cột, chỉ làm mờ phần dữ liệu và hiện thanh tải */
  busy?: boolean;
  /**
   * Khung bảng cao vừa phần còn lại của màn hình (chừa chỗ cho thanh phân trang bên dưới),
   * để không phải cuộn cả trang: các dòng cuộn bên trong, hàng tên cột luôn nằm yên trên đầu.
   */
  fitViewport?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [fitHeight, setFitHeight] = useState<number | null>(null);
  useEffect(() => {
    box.current?.scrollTo({ top: 0 });
  }, [scrollKey]);
  useEffect(() => {
    if (!fitViewport) return;
    // 96px: thanh phân trang (~60px) cộng lề dưới trang
    const measure = () => {
      const el = box.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      setFitHeight(Math.max(280, window.innerHeight - top - 96));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [fitViewport]);
  return (
    <div className="relative -mx-4 md:-mx-6" aria-busy={busy}>
      {/* overscroll-contain: cuộn tới cuối bảng thì trang bên ngoài không cuộn theo
          rounded-t-[15px]: bo theo góc khung ngoài (16px trừ viền 1px) để dải tiêu đề không lòi góc vuông;
          đáy bảng là thanh phân trang */}
      <div
        ref={box}
        className={cn(
          "max-h-[min(640px,calc(100dvh-300px))] min-h-64 overflow-auto overscroll-contain rounded-t-[15px] [scrollbar-color:color-mix(in_oklab,var(--color-primary)_35%,transparent)_transparent] [scrollbar-width:thin]",
          "[&_tbody]:transition-opacity [&_tbody]:duration-200 [&_tbody]:ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:[&_tbody]:transition-none",
          busy && "[&_tbody]:pointer-events-none [&_tbody]:opacity-40",
        )}
        style={fitHeight !== null ? { maxHeight: fitHeight } : undefined}
      >
        {/* border-separate để hàng tiêu đề sticky giữ được nền và viền khi cuộn */}
        <table
          className="w-full border-separate border-spacing-0 text-left text-sm"
          style={{ minWidth }}
        >
          {children}
        </table>
      </div>
      {busy && (
        <>
          {/* Thanh tải chạy ngang ngay dưới hàng tên cột (cao 46px) */}
          <div className="pointer-events-none absolute inset-x-0 top-[46px] z-20 h-0.5 overflow-hidden bg-primary/15">
            <div className="table-busy-bar h-full w-2/5 bg-primary" />
          </div>
          <div
            role="status"
            className="pointer-events-none absolute left-1/2 top-[70px] z-20 inline-flex -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold shadow-md"
          >
            <Loader2
              className="size-4 animate-spin text-primary motion-reduce:animate-none"
              aria-hidden
            />
            Đang tải dữ liệu…
          </div>
        </>
      )}
    </div>
  );
}

/** Dòng báo rỗng nằm trong bảng: hàng tên cột vẫn giữ nguyên, kèm nút xoá bộ lọc nếu đang lọc */
export function TableEmptyRow({
  colSpan,
  icon: Icon,
  title,
  onClear,
}: {
  colSpan: number;
  icon: LucideIcon;
  title: string;
  /** Có truyền thì hiện nút Xoá bộ lọc */
  onClear?: (() => void) | undefined;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="border-b border-border px-4 py-12 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent text-primary">
          <Icon className="size-6" aria-hidden />
        </span>
        <p className="mt-4 font-display text-lg font-bold">{title}</p>
        {onClear && (
          <AdminButton variant="secondary" icon={X} className="mt-4" onClick={onClear}>
            Xoá bộ lọc
          </AdminButton>
        )}
      </td>
    </tr>
  );
}

/**
 * Nút xoá hết bộ lọc một lần, đặt cuối hàng bộ lọc. Luôn hiện để hàng không bị xô lệch:
 * đang lọc thì viền đỏ nổi rõ, chưa lọc gì thì mờ đi và không bấm được.
 */
export function ClearFiltersButton({ active, onClear }: { active: boolean; onClear: () => void }) {
  return (
    <AdminButton
      variant={active ? "danger" : "secondary"}
      icon={X}
      disabled={!active}
      onClick={onClear}
      className="shrink-0 px-5"
    >
      Xoá bộ lọc
    </AdminButton>
  );
}

export const thClass =
  "admin-label sticky top-0 z-10 whitespace-nowrap bg-primary px-4 py-3.5 font-bold text-primary-foreground first:pl-4 md:first:pl-6 last:pr-4 md:last:pr-6";
export const tdClass =
  "border-b border-border px-4 py-2 align-middle first:pl-4 md:first:pl-6 last:pr-4 md:last:pr-6";
/** Cột số thứ tự: hẹp, căn giữa */
export const sttThClass = cn(thClass, "w-16 text-center md:first:pl-4");
export function SttCell({ n }: { n: number }) {
  return (
    <td
      className={cn(tdClass, "w-16 text-center tabular-nums text-muted-foreground md:first:pl-4")}
    >
      {n}
    </td>
  );
}
// Dòng chẵn tô nhạt cho dễ dò theo hàng ngang
export const trClass = cn("transition-colors even:bg-surface-2/50 hover:bg-accent/60", quick);

/**
 * Bấm vào bất kỳ chỗ nào trên dòng để mở chi tiết. Bấm trúng nút, liên kết hay ô nhập bên trong dòng
 * thì để phần tử đó tự xử lý. Nút trên dòng vẫn giữ để dùng được bằng bàn phím.
 */
export function rowProps(onOpen: () => void) {
  return {
    onClick: (e: { target: EventTarget | null }) => {
      if ((e.target as HTMLElement | null)?.closest("button, a, input, select, textarea, label"))
        return;
      // Đang bôi đen chữ để sao chép thì không mở
      if (window.getSelection()?.toString()) return;
      onOpen();
    },
    className: "cursor-pointer",
  };
}

/* ---------- Phân trang phía máy khách cho các bảng ---------- */

const PAGE_SIZES = [10, 20, 50, 100];

export type Paged<T> = {
  items: T[];
  /** Số dòng đứng trước trang đang xem, dùng để đánh số thứ tự */
  offset: number;
  page: number;
  pages: number;
  size: number;
  total: number;
  setPage: (page: number) => void;
  setSize: (size: number) => void;
};

/**
 * Cắt danh sách theo trang. Số dòng đổi (lọc, tìm kiếm), resetKey đổi hoặc đổi số dòng mỗi trang thì về trang 1.
 * Không theo dõi chính mảng rows vì nơi gọi thường tạo mảng mới mỗi lần vẽ.
 */
export function usePaged<T>(rows: T[], initialSize = 20, resetKey?: unknown): Paged<T> {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(initialSize);
  useEffect(() => setPage(1), [rows.length, size, resetKey]);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  return {
    items: rows.slice((current - 1) * size, current * size),
    offset: (current - 1) * size,
    page: current,
    pages,
    size,
    total: rows.length,
    setPage,
    setSize,
  };
}

/** Số trang hiện ra: trang đầu, cuối và hai trang quanh trang đang xem, chỗ bị bỏ là "…" */
function pageList(page: number, pages: number): (number | "gap")[] {
  const keep = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
  const sorted = [...keep].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1]! > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

/** Thanh phân trang đặt ngay dưới DataTable */
export function Pagination({ page, pages, size, total, setPage, setSize }: Paged<unknown>) {
  if (total === 0) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(page * size, total);
  const pageButton = cn(
    "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-sm font-semibold tabular-nums transition-colors",
    instant,
    focusRing,
  );
  return (
    <div className="-mx-4 flex flex-col gap-3 rounded-b-[15px] border-t border-border bg-surface-2/60 px-4 py-2 sm:flex-row sm:items-center sm:justify-between md:-mx-6 md:px-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <p aria-live="polite">
          Hiển thị{" "}
          <span className="font-semibold tabular-nums text-foreground">
            {from}–{to}
          </span>{" "}
          trong <span className="font-semibold tabular-nums text-foreground">{total}</span>
        </p>
        <label className="flex items-center gap-2">
          Mỗi trang
          {/* Cùng kiểu với ô lọc (FilterSelect): bỏ mũi tên mặc định của trình duyệt, dùng icon riêng */}
          <span className="relative">
            <select
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className={cn(
                "h-11 w-[88px] cursor-pointer appearance-none rounded-xl border border-input bg-card pl-4 pr-9 text-sm font-semibold tabular-nums text-foreground shadow-xs transition-colors hover:border-primary/50",
                instant,
                focusRing,
              )}
            >
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
          </span>
        </label>
      </div>
      <nav aria-label="Phân trang" className="flex flex-wrap items-center gap-1">
        <IconButton
          icon={ChevronLeft}
          label="Trang trước"
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
          className="disabled:cursor-not-allowed disabled:opacity-40"
        />
        {pageList(page, pages).map((p, i) =>
          p === "gap" ? (
            <span key={`gap-${i}`} className="px-1 text-muted-foreground" aria-hidden>
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              aria-label={`Trang ${p}`}
              aria-current={p === page ? "page" : undefined}
              onClick={() => setPage(p)}
              className={cn(
                pageButton,
                p === page
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-secondary",
              )}
            >
              {p}
            </button>
          ),
        )}
        <IconButton
          icon={ChevronRight}
          label="Trang sau"
          disabled={page === pages}
          onClick={() => setPage(page + 1)}
          className="disabled:cursor-not-allowed disabled:opacity-40"
        />
      </nav>
    </div>
  );
}

/* ---------- Hộp thoại: nút đóng 44px, thân cuộn được trên điện thoại ---------- */

export function AdminDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string | undefined;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="admin-fade-in fixed inset-0 z-50 bg-foreground/40" />
        <DialogPrimitive.Content
          className={cn(
            "admin-enter fixed inset-x-4 top-1/2 z-50 mx-auto flex max-h-[calc(100dvh-32px)] -translate-y-1/2 flex-col rounded-2xl border border-border bg-card text-foreground shadow-xl focus:outline-none",
            wide ? "max-w-3xl" : "max-w-lg",
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-border py-2 pl-4 pr-2 md:pl-6">
            <div className="min-w-0 py-2">
              <DialogPrimitive.Title className="text-balance font-display text-lg font-bold tracking-[-0.02em]">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-2 text-sm text-muted-foreground">
                  {description}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">
                  {title}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close asChild>
              <IconButton icon={X} label="Đóng" />
            </DialogPrimitive.Close>
          </div>
          <div className="overflow-y-auto px-4 py-4 md:px-6 md:py-6">{children}</div>
          {footer && (
            <div className="flex flex-col-reverse gap-2 border-t border-border px-4 py-4 sm:flex-row sm:justify-end md:px-6">
              {footer}
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** Dòng "Nhãn: giá trị" trong khung chi tiết */
export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-0 border-b border-border py-2 last:border-b-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-right text-sm font-semibold">{children}</dd>
    </div>
  );
}
