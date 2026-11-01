import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, PawPrint, UserRound, X } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/FE/components/ui/dropdown-menu";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { scrollToTopIfHome } from "@/FE/lib/scroll-home";
import { NotificationBell } from "@/FE/components/customer/notification-bell";

const navItems = [
  { to: "/", label: "Trang chủ" },
  { to: "/gioi-thieu", label: "Về chúng tôi" },
  { to: "/dich-vu", label: "Dịch vụ" },
  { to: "/yeu-thich", label: "Dịch vụ đã chọn" },
  { to: "/goc-cham-soc", label: "Góc chăm sóc" },
] as const;

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";

export function SiteHeader() {
  const { user, profile, hasRole, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Site chỉ dùng nền sáng: gỡ lựa chọn nền tối còn lưu từ bản trước
  useEffect(() => {
    document.documentElement.classList.remove("dark");
    try {
      window.localStorage.removeItem("petcare-theme");
    } catch {
      // trình duyệt chặn localStorage thì bỏ qua
    }
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Header dùng nền card (trắng) để tách khỏi nội dung bên dưới;
  // cuộn xuống thì đậm nền hơn, bóng rõ hơn và thu gọn chiều cao.
  const solid = scrolled || open;

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-[background-color,border-color,box-shadow] ${quick} ${
        solid
          ? "border-border bg-card/95 shadow-[0_12px_32px_-18px_rgb(0_0_0/0.4)] backdrop-blur-xl"
          : "border-border bg-card/90 shadow-[0_6px_20px_-16px_rgb(0_0_0/0.3)] backdrop-blur-md"
      }`}
    >
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 transition-[height] sm:px-6 ${quick} ${
          solid ? "h-16" : "h-20"
        }`}
      >
        <Link to="/" onClick={scrollToTopIfHome} className="group flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/15 text-primary transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110">
            <PawPrint className="size-5" />
          </span>
          <span className="whitespace-nowrap font-display text-lg font-bold tracking-tight sm:text-xl">
            PetCare Clinic
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={item.to === "/" ? scrollToTopIfHome : undefined}
              className="story-link whitespace-nowrap rounded-lg px-3 py-2 text-[15px] font-medium text-foreground/75 transition-colors hover:bg-secondary/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              activeProps={{ className: "bg-primary/12 font-semibold text-primary!" }}
              activeOptions={{ exact: item.to === "/" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {/* Chuông thông báo: chỉ hiện khi đã đăng nhập */}
          <NotificationBell />

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="secondary"
                  size="icon"
                  className="size-11 overflow-hidden rounded-full p-0"
                  aria-label={`Tài khoản của ${profile?.full_name || profile?.email || "bạn"}`}
                >
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt=""
                      width={44}
                      height={44}
                      referrerPolicy="no-referrer"
                      className="size-full object-cover"
                    />
                  ) : (
                    <UserRound className="size-5" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate">
                  {profile?.full_name || profile?.email || "Tài khoản"}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {/* Trang của khách: khách và admin đều xem được; bác sĩ, y tá dùng cổng riêng */}
                {canUseCustomerPages(user) && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link to="/tai-khoan">Thông tin cá nhân</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/thu-cung">Thú cưng của tôi</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/lich-hen">Lịch hẹn của tôi</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/tai-khoan" hash="cai-dat">
                        Cài đặt
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                {hasRole("doctor") && (
                  <DropdownMenuItem asChild>
                    <Link to="/bac-si">Cổng bác sĩ</Link>
                  </DropdownMenuItem>
                )}
                {hasRole("nurse") && (
                  <DropdownMenuItem asChild>
                    <Link to="/y-ta">Cổng y tá</Link>
                  </DropdownMenuItem>
                )}
                {hasRole("admin") && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin">Trang quản trị</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={async () => {
                    await signOut();
                    void navigate({ to: "/" });
                  }}
                >
                  Đăng xuất
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild size="sm">
              <Link to="/dang-nhap">Đăng nhập</Link>
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-border/60 bg-background lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col px-4 py-2">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => {
                  setOpen(false);
                  if (item.to === "/") scrollToTopIfHome();
                }}
                className="rounded-lg px-3 py-3 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
