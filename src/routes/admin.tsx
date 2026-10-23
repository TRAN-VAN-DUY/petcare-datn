import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  CalendarClock,
  CalendarOff,
  CalendarRange,
  LayoutDashboard,
  LogOut,
  Menu,
  FileText,
  Newspaper,
  PawPrint,
  ShieldAlert,
  Star,
  Stethoscope,
  UserCog,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/FE/hooks/useAuth";
import { usePendingLeaveCount } from "@/FE/lib/admin-api";
import { cn } from "@/FE/lib/utils";
import { IconButton, LoadingBlock, focusRing, quick } from "@/FE/components/admin/admin-ui";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Trang quản trị — PetCare Clinic" },
      {
        name: "description",
        content: "Quản trị lịch hẹn, thanh toán, bác sĩ, dịch vụ và nội dung.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLayout,
});

type NavItem = { to: string; label: string; icon: LucideIcon; exact?: boolean; badge?: "leaves" };

const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Tổng quan",
    items: [{ to: "/admin", label: "Bảng điều khiển", icon: LayoutDashboard, exact: true }],
  },
  {
    group: "Vận hành",
    items: [
      { to: "/admin/lich-hen", label: "Lịch hẹn", icon: CalendarClock },
      { to: "/admin/thanh-toan", label: "Thanh toán", icon: Wallet },
      { to: "/admin/lich-bac-si", label: "Lịch bác sĩ", icon: CalendarRange },
      { to: "/admin/lich-nghi", label: "Duyệt lịch nghỉ", icon: CalendarOff, badge: "leaves" },
    ],
  },
  {
    group: "Danh mục",
    items: [
      { to: "/admin/dich-vu", label: "Dịch vụ", icon: Stethoscope },
      { to: "/admin/thu-cung", label: "Thú cưng", icon: PawPrint },
    ],
  },
  {
    group: "Tài khoản",
    items: [
      { to: "/admin/khach-hang", label: "Khách hàng", icon: Users },
      { to: "/admin/nhan-vien", label: "Bác sĩ và y tá", icon: UserCog },
    ],
  },
  {
    group: "Nội dung",
    items: [
      { to: "/admin/noi-dung", label: "Trang chủ", icon: FileText },
      { to: "/admin/tin-tuc", label: "Tin tức", icon: Newspaper },
      { to: "/admin/danh-gia", label: "Đánh giá", icon: Star },
    ],
  },
];

const ALL_ITEMS = NAV.flatMap((g) => g.items);

function currentItem(pathname: string) {
  return (
    ALL_ITEMS.find((i) => !i.exact && pathname.startsWith(i.to)) ??
    ALL_ITEMS.find((i) => i.to === pathname)
  );
}

function AdminLayout() {
  const { user, profile, loading, hasRole, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  // Khu quản trị luôn dùng bộ màu nền sáng, kể cả khi site khách đang ở nền tối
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

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <LoadingBlock label="Đang kiểm tra quyền truy cập…" />
      </div>
    );
  }

  if (!user || !hasRole("admin")) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4">
        <div className="max-w-md text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent text-primary">
            <ShieldAlert className="size-6" aria-hidden />
          </span>
          <h1 className="mt-4 text-balance font-display text-2xl font-bold tracking-[-0.02em]">
            Trang này chỉ dành cho quản trị viên
          </h1>
          <p className="mt-2 text-muted-foreground">
            {user
              ? "Tài khoản của bạn chưa được cấp quyền quản trị."
              : "Bạn đăng nhập bằng tài khoản quản trị để tiếp tục."}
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

  const active = currentItem(pathname);
  const displayName = profile?.full_name || profile?.email || "Quản trị viên";

  const logout = async () => {
    await signOut();
    void navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen bg-background text-[15px] leading-[1.65] text-foreground md:text-base">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Bỏ qua menu
      </a>

      {/* Menu bên — desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-border bg-card lg:flex lg:flex-col">
        <SidebarContent pathname={pathname} />
      </aside>

      {/* Menu bên — tablet/mobile */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu quản trị"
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
            <SidebarContent pathname={pathname} />
          </aside>
        </div>
      )}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-[1180px] items-center gap-2 px-4 md:px-6 lg:px-8">
            <IconButton
              ref={menuButton}
              icon={Menu}
              label="Mở menu"
              className="-ml-2 lg:hidden"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            />
            <p className="min-w-0 flex-1 truncate font-display font-bold">
              <span className="hidden text-muted-foreground sm:inline">Quản trị / </span>
              {active?.label ?? "Quản trị"}
            </p>
            <Link
              to="/"
              className={cn(
                "hidden min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground md:inline-flex",
                quick,
                focusRing,
              )}
            >
              Xem trang khách
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-card py-1 pl-1 pr-2 sm:pr-4">
              <span className="grid size-8 place-items-center rounded-lg bg-accent font-display text-sm font-bold text-primary">
                {displayName.trim().charAt(0).toUpperCase()}
              </span>
              <span className="hidden max-w-[160px] truncate text-sm font-semibold sm:block">
                {displayName}
              </span>
            </div>
            <IconButton icon={LogOut} label="Đăng xuất" onClick={() => void logout()} />
          </div>
        </header>

        <main
          id="admin-main"
          className="mx-auto max-w-[1180px] px-4 pb-16 pt-8 md:px-6 md:pt-10 lg:px-8"
        >
          <div key={pathname} className="admin-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

function SidebarContent({ pathname }: { pathname: string }) {
  const pendingLeaves = usePendingLeaveCount();

  return (
    <>
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-border px-6">
        <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
          <PawPrint className="size-4" aria-hidden />
        </span>
        <div className="leading-tight">
          <p className="font-display font-extrabold tracking-[-0.02em]">PetCare Clinic</p>
          <p className="text-xs text-muted-foreground">Trang quản trị</p>
        </div>
      </div>
      <nav aria-label="Quản trị" className="flex-1 overflow-y-auto px-4 py-4">
        {NAV.map((group) => (
          <div key={group.group} className="mb-4 last:mb-0">
            <p className="admin-label px-2 pb-2 text-muted-foreground">{group.group}</p>
            <ul>
              {group.items.map((item) => {
                const isActive = item.exact ? pathname === item.to : pathname.startsWith(item.to);
                const badge = item.badge === "leaves" ? pendingLeaves : undefined;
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
                      {!!badge && (
                        <span className="rounded-full bg-warning px-2 text-xs font-bold tabular-nums text-warning-foreground">
                          <span className="sr-only">Có </span>
                          {badge}
                          <span className="sr-only"> đơn chờ duyệt</span>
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
      <div className="border-t border-border p-4">
        <p className="text-xs text-muted-foreground">120 Nguyễn Trãi, Thanh Xuân, Hà Nội</p>
      </div>
    </>
  );
}
