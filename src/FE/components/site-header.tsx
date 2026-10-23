import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Menu, Moon, PawPrint, Sun, UserRound, X } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/FE/components/ui/dropdown-menu";
import { useAuth } from "@/FE/hooks/useAuth";
import { scrollToTopIfHome } from "@/FE/lib/scroll-home";
import { NotificationBell } from "@/FE/components/notification-bell";

const navItems = [
  { to: "/", label: "Trang chủ" },
  { to: "/gioi-thieu", label: "Về chúng tôi" },
  { to: "/dich-vu", label: "Dịch vụ" },
  { to: "/yeu-thich", label: "Yêu thích" },
  { to: "/goc-cham-soc", label: "Góc chăm sóc" },
] as const;

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";

export function SiteHeader() {
  const { user, profile, isStaff, hasRole, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("petcare-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = savedTheme ? savedTheme === "dark" : prefersDark;
    document.documentElement.classList.toggle("dark", isDark);
    setDarkMode(isDark);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggleTheme = () => {
    const nextDarkMode = !darkMode;
    const applyTheme = () => {
      document.documentElement.classList.toggle("dark", nextDarkMode);
      window.localStorage.setItem("petcare-theme", nextDarkMode ? "dark" : "light");
      // Cập nhật icon ngay trong lần chụp ảnh của view transition
      flushSync(() => setDarkMode(nextDarkMode));
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      applyTheme();
      return;
    }

    // Hoà mờ cả trang từ ảnh chụp nền cũ sang nền mới: không phần tử nào tự chuyển màu nên header không nháy.
    if (typeof document.startViewTransition === "function") {
      document.startViewTransition(applyTheme);
      return;
    }

    // Trình duyệt chưa có View Transitions: chuyển dần các token màu như trước.
    const root = document.documentElement;
    root.classList.add("theme-smooth");
    applyTheme();
    window.setTimeout(() => root.classList.remove("theme-smooth"), 700);
  };

  // Header dùng nền card (trắng ở nền sáng, sáng hơn nền trang ở nền tối) để tách khỏi nội dung bên dưới;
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
          <Button
            variant="ghost"
            size="icon"
            aria-label={darkMode ? "Chuyển sang nền sáng" : "Chuyển sang nền tối"}
            title={darkMode ? "Nền sáng" : "Nền tối"}
            onClick={toggleTheme}
          >
            {darkMode ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </Button>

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
                {/* Các trang /me/* của API chỉ dành cho tài khoản khách */}
                {!isStaff && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link to="/tai-khoan">Thông tin cá nhân</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/thu-cung">Thú cưng của tôi</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/ho-so-kham">Hồ sơ khám bệnh</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/tai-khoan" hash="cai-dat">
                        Cài đặt
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                {isStaff && !hasRole("admin") && (
                  <DropdownMenuItem asChild>
                    <Link to="/quan-tri">Khu vực nhân viên</Link>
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
