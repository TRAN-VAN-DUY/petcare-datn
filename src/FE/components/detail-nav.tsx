import { Link, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight, Home } from "lucide-react";
import { cn } from "@/FE/lib/utils";

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Các trang danh sách mà đường dẫn có thể trỏ về */
export type CrumbPath =
  "/" | "/dich-vu" | "/goc-cham-soc" | "/lich-hen" | "/thu-cung" | "/yeu-thich";

/** Một mục trên đường dẫn. Có `to` thì bấm được; mục cuối cùng là trang đang xem */
export type Crumb = { label: string; to?: CrumbPath; search?: Record<string, unknown> };

/**
 * Nút Quay lại + đường dẫn "Trang chủ > ... > trang đang xem" dùng chung cho các trang chi tiết.
 * Quay lại: về đúng trang vừa đứng trước đó (giữ bộ lọc, vị trí cuộn);
 * mở thẳng link (không có trang trước) thì về `fallback` hoặc chạy `onFallback`.
 */
export function DetailNav({
  crumbs,
  fallback = "/",
  onFallback,
  className,
}: {
  crumbs: Crumb[];
  fallback?: CrumbPath;
  onFallback?: () => void;
  className?: string;
}) {
  const router = useRouter();
  const navigate = useNavigate();
  const canGoBack = useCanGoBack();

  const goBack = () => {
    if (canGoBack) router.history.back();
    else if (onFallback) onFallback();
    else void navigate({ to: fallback });
  };

  const crumbLink = `inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground ${quick} ${focusRing}`;
  const separator = (
    <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" aria-hidden="true" />
  );

  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2", className)}>
      <button
        type="button"
        onClick={goBack}
        className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-border bg-card pl-3 pr-4 text-sm font-semibold text-foreground shadow-[0_8px_20px_-16px_rgb(0_0_0/0.5)] transition-[border-color,color,transform] hover:-translate-x-0.5 hover:border-primary/50 hover:text-primary motion-reduce:hover:translate-x-0 ${quick} ${focusRing}`}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Quay lại
      </button>

      <nav aria-label="Đường dẫn" className="min-w-0">
        <ol className="flex flex-wrap items-center text-sm">
          <li>
            <Link to="/" className={crumbLink}>
              <Home className="size-4" aria-hidden="true" />
              Trang chủ
            </Link>
          </li>
          {crumbs.map((crumb, i) => {
            const last = i === crumbs.length - 1;
            return (
              <li key={`${crumb.label}-${i}`} className="flex min-w-0 items-center">
                {separator}
                {last ? (
                  <span
                    aria-current="page"
                    title={crumb.label}
                    className="ml-1 max-w-[16rem] truncate rounded-lg bg-primary/12 px-2.5 py-1 font-semibold text-primary sm:max-w-md"
                  >
                    {crumb.label}
                  </span>
                ) : crumb.to ? (
                  <Link to={crumb.to} search={crumb.search ?? {}} className={crumbLink}>
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="px-2 text-muted-foreground">{crumb.label}</span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}
