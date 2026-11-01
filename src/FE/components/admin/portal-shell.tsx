import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  PawPrint,
  ShieldAlert,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth, type AppRole } from "@/FE/hooks/useAuth";
import { cn } from "@/FE/lib/utils";
import { IconButton, LoadingBlock, focusRing, quick } from "@/FE/components/admin/admin-ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/FE/components/ui/dropdown-menu";

export type PortalNavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  /** Số hiện cạnh mục menu (ví dụ đơn chờ duyệt) */
  badge?: number;
  badgeLabel?: string;
};

export type PortalNavGroup = { group: string; items: PortalNavItem[] };

/**
 * Xem thử giao diện khu nội bộ khi chưa đăng nhập: chỉ bật khi chạy `npm run dev`
 * và có VITE_UI_PREVIEW=true trong .env.local. Bản build (production) luôn là false.
 * Chỉ bỏ qua chặn ở giao diện; API vẫn kiểm tra quyền nên dữ liệu cần đăng nhập sẽ báo lỗi tải.
 */
export const UI_PREVIEW = import.meta.env.DEV && import.meta.env["VITE_UI_PREVIEW"] === "true";

/**
 * Khung chung cho các khu nội bộ (/admin, /bac-si, /y-ta): menu bên trên desktop,
 * menu trượt trên tablet/mobile, thanh trên, kiểm tra quyền và luôn dùng bộ màu nền sáng.
 */
export function PortalShell({
  name,
  nav,
  roles,
  deniedTitle,
  headerActions,
}: {
  /** Tên khu, ví dụ "Trang quản trị" */
  name: string;
  nav: PortalNavGroup[];
  /** Vai trò được vào */
  roles: AppRole[];
  deniedTitle: string;
  /** Nút thêm trên thanh trên, cạnh menu tài khoản (ví dụ chuông thông báo) */
  headerActions?: ReactNode;
}) {
  const { user, profile, loading, hasRole, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  // Khu nội bộ luôn dùng bộ màu nền sáng, kể cả khi site khách đang ở nền tối
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("admin-theme");
    return () => html.classList.remove("admin-theme");
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  const closeMenu = () => {
    setMenuOpen(false);
    menuButton.current?.focus();
  };

  if (loading && !UI_PREVIEW) {
    return (
      <div className="admin-scope grid min-h-screen place-items-center bg-background">
        <LoadingBlock label="Đang kiểm tra quyền truy cập…" />
      </div>
    );
  }

  if (!UI_PREVIEW && (!user || !roles.some((r) => hasRole(r)))) {
    return (
      <div className="admin-scope grid min-h-screen place-items-center bg-background px-4">
        <div className="max-w-md text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent text-primary">
            <ShieldAlert className="size-6" aria-hidden />
          </span>
          <h1 className="mt-4 text-balance font-display text-2xl font-bold tracking-[-0.02em]">
            {deniedTitle}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {user
              ? "Tài khoản của bạn không có quyền vào khu này."
              : "Bạn đăng nhập bằng tài khoản được cấp quyền để tiếp tục."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {!user && (
              <Link
                to="/dang-nhap"
                className={cn(
                  "inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground",
                  focusRing,
                )}
              >
                Đăng nhập
              </Link>
            )}
            <Link
              to="/"
              className={cn(
                "inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold",
                focusRing,
              )}
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const items = nav.flatMap((g) => g.items);
  const displayName = profile?.full_name || profile?.email || name;
  const home = items[0]?.to ?? "/";

  const logout = async () => {
    await signOut();
    void navigate({ to: "/" });
  };

  const sidebar = <SidebarContent name={name} nav={nav} pathname={pathname} />;

  return (
    <div className="admin-scope min-h-screen bg-background text-[15px] leading-[1.65] text-foreground md:text-base">
      <a
        href="#portal-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Bỏ qua menu
      </a>

      {/* Menu bên — desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-border bg-card lg:flex lg:flex-col">
        {sidebar}
      </aside>

      {/* Menu bên — tablet/mobile */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={`Menu ${name.toLowerCase()}`}
          onKeyDown={(e) => e.key === "Escape" && closeMenu()}
        >
          <button
            type="button"
            aria-label="Đóng menu"
            tabIndex={-1}
            className="admin-fade-in absolute inset-0 cursor-default bg-foreground/40"
            onClick={closeMenu}
          />
          <aside className="admin-drawer-in relative flex h-full w-[288px] max-w-[85vw] flex-col border-r border-border bg-card">
            <div className="absolute right-2 top-2">
              <IconButton icon={X} label="Đóng menu" onClick={closeMenu} autoFocus />
            </div>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-[264px]">
        {/* Thanh trên nền trắng như menu bên, tách khỏi nền xanh nhạt của trang bằng viền và bóng nhẹ */}
        <header className="sticky top-0 z-20 border-b border-border bg-card/95 shadow-[0_1px_2px_rgb(13_26_23/0.04),0_8px_24px_-20px_rgb(13_26_23/0.18)] backdrop-blur">
          <div className="mx-auto flex h-16 max-w-[1680px] items-center gap-2 px-4 md:px-6 lg:px-8">
            <IconButton
              ref={menuButton}
              icon={Menu}
              label="Mở menu"
              className="-ml-2 lg:hidden"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            />
            <div className="flex-1" />
            {headerActions}
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Mở menu tài khoản"
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card py-1 pl-1 pr-2 transition-colors hover:bg-secondary sm:pr-4",
                  quick,
                  focusRing,
                )}
              >
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt=""
                    width={32}
                    height={32}
                    referrerPolicy="no-referrer"
                    className="size-8 rounded-lg object-cover"
                  />
                ) : (
                  <span className="grid size-8 place-items-center rounded-lg bg-accent font-display text-sm font-bold text-primary">
                    {displayName.trim().charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-[160px] truncate text-sm font-semibold sm:block">
                  {displayName}
                </span>
                <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {profile?.email && (
                  <>
                    <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
                      {profile.email}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem asChild className="min-h-11 cursor-pointer gap-2">
                  <Link to={home}>
                    <LayoutDashboard className="size-4" aria-hidden />
                    {name}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="min-h-11 cursor-pointer gap-2">
                  <Link to="/">
                    <ArrowUpRight className="size-4" aria-hidden />
                    Xem trang khách
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="min-h-11 cursor-pointer gap-2 text-destructive focus:text-destructive"
                  onSelect={() => void logout()}
                >
                  <LogOut className="size-4" aria-hidden />
                  Đăng xuất
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main
          id="portal-main"
          className="mx-auto max-w-[1680px] px-4 pb-16 pt-6 md:px-6 md:pt-8 lg:px-8"
        >
          {UI_PREVIEW && !user && (
            <p
              role="status"
              className="mb-6 rounded-xl border border-warning/30 bg-warning/10 px-4 py-2 text-sm text-warning"
            >
              Xem thử, chưa đăng nhập: không tải được dữ liệu.
            </p>
          )}
          <div key={pathname} className="admin-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

function SidebarContent({
  name,
  nav,
  pathname,
}: {
  name: string;
  nav: PortalNavGroup[];
  pathname: string;
}) {
  return (
    <>
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-border px-6">
        <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
          <PawPrint className="size-4" aria-hidden />
        </span>
        <div className="leading-tight">
          <p className="font-display font-extrabold tracking-[-0.02em]">PetCare Clinic</p>
          <p className="text-xs text-muted-foreground">{name}</p>
        </div>
      </div>
      <nav aria-label={name} className="flex-1 overflow-y-auto px-4 py-4">
        {nav.map((group) => (
          <div key={group.group} className="mb-4 last:mb-0">
            <p className="admin-label px-2 pb-2 text-muted-foreground">{group.group}</p>
            <ul>
              {group.items.map((item) => {
                const isActive = item.exact ? pathname === item.to : pathname.startsWith(item.to);
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold transition-colors",
                        quick,
                        focusRing,
                        isActive
                          ? "bg-accent text-primary"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-8 place-items-center rounded-lg",
                          isActive ? "bg-card" : "bg-transparent",
                        )}
                      >
                        <item.icon className="size-4" aria-hidden />
                      </span>
                      <span className="flex-1">{item.label}</span>
                      {!!item.badge && (
                        <span className="rounded-full bg-warning px-2 text-xs font-bold tabular-nums text-warning-foreground">
                          {item.badge}
                          {item.badgeLabel && <span className="sr-only"> {item.badgeLabel}</span>}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </>
  );
}
