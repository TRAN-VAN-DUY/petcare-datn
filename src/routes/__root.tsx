import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useNavigate,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { startPublicCache } from "@/FE/lib/public-cache";

import appCss from "../styles.css?url";
import { reportLovableError } from "@/FE/lib/lovable-error-reporting";
import { AuthProvider, staffPortalPath, useAuth, useRememberedPortal } from "@/FE/hooks/useAuth";
import { useScrollReveal } from "@/FE/hooks/use-scroll-reveal";
import { useRealtime } from "@/FE/hooks/use-realtime";
import { SiteHeader } from "@/FE/components/layout/site-header";
import { AnnouncementBar } from "@/FE/components/layout/announcement-bar";
import { SiteFooter } from "@/FE/components/layout/site-footer";
import { ChatWidget } from "@/FE/components/customer/chat-widget";
import { GutterDoodles } from "@/FE/components/gutter-doodles";
import { Toaster } from "@/FE/components/ui/sonner";
import { CursorGlow, ScrollProgress } from "@/FE/components/motion-extra";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Không tìm thấy trang</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Trang bạn tìm không tồn tại hoặc đã được chuyển đi.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "PetCare Clinic — Phòng khám & chăm sóc thú cưng" },
      {
        name: "description",
        content:
          "Đặt lịch khám, chăm sóc thú cưng và theo dõi hồ sơ bệnh án cùng trợ lý ảo thông minh.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,700;12..96,800&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function AnimatedMain() {
  // Dùng địa chỉ của trang đang được vẽ (match cuối), không dùng location: location đổi ngay lúc bấm link,
  // khi trang mới chưa tải xong, làm trang cũ bị dựng lại và nháy hiệu ứng một lần trước khi sang trang mới.
  // (resolvedLocation thì lại đổi chậm hơn lúc trang mới hiện, làm trang mới nháy thêm một lần.)
  const pathname = useRouterState({
    select: (s) => s.matches[s.matches.length - 1]?.pathname ?? s.location.pathname,
  });
  // overflow-x-clip: quầng sáng trang trí (page-aura) rộng hơn màn hẹp, cắt ở mép màn hình để không cuộn ngang
  return (
    <main className="flex-1 overflow-x-clip">
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <div key={pathname} className="page-enter">
        <Outlet />
      </div>
    </main>
  );
}

// Tải lại trang: xóa vị trí cuộn TanStack Router lưu trong sessionStorage (khóa "tsr-scroll-restoration-..."),
// tắt việc trình duyệt tự khôi phục vị trí, rồi cuộn lên đầu (thêm một lần sau khi tải xong ảnh, phòng trình duyệt cuộn lại).
const RELOAD_TO_TOP = `(function(){try{
var nav=performance.getEntriesByType&&performance.getEntriesByType("navigation")[0];
if(!nav||nav.type!=="reload")return;
for(var i=sessionStorage.length-1;i>=0;i--){var k=sessionStorage.key(i);if(k&&k.indexOf("tsr-scroll-restoration")===0)sessionStorage.removeItem(k);}
if("scrollRestoration" in history)history.scrollRestoration="manual";
window.scrollTo(0,0);
window.addEventListener("load",function(){window.scrollTo(0,0);});
}catch(e){}})();`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        {/* Bấm tải lại trang (F5) thì luôn về đầu trang. Chạy trước khi router tải để xóa vị trí cuộn router đã lưu;
            nút Back/Forward và nút "Quay lại" vẫn giữ vị trí cũ như bình thường. */}
        <script dangerouslySetInnerHTML={{ __html: RELOAD_TO_TOP }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/**
 * Admin, bác sĩ, y tá chỉ dùng cổng của mình: mở bất kỳ trang nào của khách (trang chủ, dịch vụ, đặt lịch...)
 * thì chuyển ngay về /admin, /bac-si hoặc /y-ta, không hiện trang khách.
 * Trong lúc chờ API kiểm tra đăng nhập, dùng vai trò đã nhớ của lần trước để chuyển luôn (không thấy trang chủ chớp lên).
 */
function CustomerSiteGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const rememberedPortal = useRememberedPortal();
  // Đã có kết quả từ API thì theo kết quả đó (phiên hết hạn thì hiện lại trang khách)
  const portal = loading ? (staffPortalPath(user) ?? rememberedPortal) : staffPortalPath(user);
  useEffect(() => {
    if (portal) void navigate({ to: portal, replace: true });
  }, [portal, navigate]);
  return portal ? null : <>{children}</>;
}

/** Kết nối Socket.IO: thông báo mới hiện ngay, không chờ lần hỏi lại định kỳ */
function Realtime() {
  useRealtime();
  return null;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Các cổng nội bộ (quản trị, bác sĩ, y tá) có khung riêng, không dùng header/footer của site khách
  const isPortal = ["/admin", "/bac-si", "/y-ta"].some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  useScrollReveal(!isPortal);
  // Tải lại trang: hiện ngay dữ liệu công khai lần trước (số liệu, dịch vụ, giới thiệu) trong lúc chờ API
  useEffect(() => startPublicCache(queryClient), [queryClient]);

  if (isPortal) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Realtime />
          <Outlet />
          <Toaster position="top-right" richColors />
        </AuthProvider>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Realtime />
        <CustomerSiteGate>
          <ScrollProgress />
          <CursorGlow />
          <div className="relative z-10 flex min-h-screen flex-col">
            {/* Hoạ tiết dễ thương ở hai bên lề trống của trang (chỉ màn rộng) */}
            <GutterDoodles />
            <AnnouncementBar />
            <SiteHeader />
            <AnimatedMain />
            <SiteFooter />
          </div>
          <ChatWidget />
        </CustomerSiteGate>
        <Toaster position="top-right" richColors />
      </AuthProvider>
    </QueryClientProvider>
  );
}
