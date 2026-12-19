import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, ArrowUp, CalendarCheck, Clock, MapPin, PawPrint, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { scrollToTopIfHome } from "@/FE/lib/scroll-home";
import { useHome } from "@/FE/hooks/queries/use-public";
import {
  CLINIC_HOURS_TEXT,
  WEEKDAY_LABEL,
  addDaysIso,
  isClinicWorkday,
  weekdayOf,
} from "@/FE/lib/date";
import { todayVN } from "@/FE/lib/format";

const footerLinks = [
  { to: "/dich-vu", label: "Dịch vụ" },
  { to: "/gioi-thieu", label: "Về chúng tôi" },
  { to: "/yeu-thich", label: "Dịch vụ đã chọn" },
  { to: "/goc-cham-soc", label: "Góc chăm sóc" },
] as const;

// Giờ làm việc: Thứ 2 – Thứ 6, 08:00 – 17:00, Thứ 7 và Chủ nhật nghỉ (CLINIC_WORKDAYS trong lib/date)
const OPEN_HOUR = 8;
const CLOSE_HOUR = 17;

// Những trang không hiện thẻ "Bé cưng cần khám? Đặt lịch…" (đã có nút đặt lịch theo dịch vụ riêng)
const HIDE_CTA_ON = ["/dich-vu", "/thu-cung", "/ho-so-kham"];

// Những trang không có footer
const HIDE_FOOTER_ON = ["/yeu-thich", "/dat-lich"];

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const focusRingOnPrimary =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary";

// Trạng thái mở cửa theo giờ Hà Nội, không phụ thuộc múi giờ máy người xem.
// Chỉ tính sau khi mount để HTML máy chủ và máy khách khớp nhau.
// Trả về null khi chưa tính, chuỗi rỗng khi đang mở cửa, hoặc lúc mở cửa lại ("lúc 08:00", "08:00 Thứ 2").
function useOpenNow() {
  const [open, setOpen] = useState<boolean | null>(null);
  const [reopen, setReopen] = useState("lúc 08:00");
  useEffect(() => {
    const check = () => {
      const now = new Date();
      const hour = Number(
        new Intl.DateTimeFormat("en-GB", {
          hour: "numeric",
          hourCycle: "h23",
          timeZone: "Asia/Ho_Chi_Minh",
        }).format(now),
      );
      const today = todayVN();
      const workday = isClinicWorkday(today);
      setOpen(workday && hour >= OPEN_HOUR && hour < CLOSE_HOUR);
      if (workday && hour < OPEN_HOUR) {
        setReopen("lúc 08:00");
      } else {
        let next = addDaysIso(today, 1);
        while (!isClinicWorkday(next)) next = addDaysIso(next, 1);
        setReopen(
          next === addDaysIso(today, 1)
            ? "08:00 sáng mai"
            : `08:00 ${WEEKDAY_LABEL[weekdayOf(next)]}`,
        );
      }
    };
    check();
    const timer = window.setInterval(check, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return { open, reopen };
}

export function SiteFooter() {
  const { open: openNow, reopen } = useOpenNow();
  // Hotline và đoạn giới thiệu do Admin sửa ở mục Nội dung trang chủ (GET /home → contents)
  const { data: home } = useHome();
  const hotline = home?.contents?.hotline?.body?.trim() ?? "";
  const telHref = `tel:${hotline.replace(/[^\d+]/g, "")}`;
  // Trang Yêu thích đã có nút đặt lịch riêng cho dịch vụ đã chọn, nên không lặp lại thẻ kêu gọi đặt lịch
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // Ẩn cả ở trang con, ví dụ /dich-vu/kham-tong-quat
  const showCta = !HIDE_CTA_ON.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  // Trang Yêu thích (thanh tổng cố định như giỏ hàng) và trang Đặt lịch (form điền thông tin) bỏ hẳn footer
  if (HIDE_FOOTER_ON.includes(pathname)) return null;

  const scrollToTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
  };

  return (
    <footer
      className={`relative ${showCta ? "mt-36" : "mt-24"} border-t border-primary/35 bg-[color-mix(in_oklab,var(--color-primary)_24%,var(--color-background))] dark:bg-[color-mix(in_oklab,var(--color-primary)_9%,var(--color-card))]`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Thẻ kêu gọi đặt lịch nổi lên trên mép footer */}
        {showCta && (
          <div className="relative -mt-24 overflow-hidden rounded-[32px] bg-linear-to-br from-primary to-[color-mix(in_oklab,var(--color-primary)_68%,black)] px-6 dark:from-[color-mix(in_oklab,var(--color-primary)_55%,black)] dark:to-[color-mix(in_oklab,var(--color-primary)_30%,black)] py-10 text-white shadow-[0_32px_64px_-32px_var(--color-primary)] sm:px-12 sm:py-12">
            {/* Họa tiết trang trí */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full border-[40px] border-white/10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-32 right-40 size-56 rounded-full bg-white/10 blur-2xl"
            />
            <PawPrint
              aria-hidden="true"
              className="pointer-events-none absolute bottom-6 right-8 size-24 -rotate-12 text-white/10"
            />

            <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
              <div className="max-w-xl">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-white/80">
                  Phòng khám PetCare
                </p>
                <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.02em] text-balance sm:text-4xl">
                  Bé cưng cần khám? Đặt lịch chỉ trong vài phút.
                </h2>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/dich-vu"
                  className={`group inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[color-mix(in_oklab,var(--color-primary)_70%,black)] shadow-[0_12px_24px_-12px_rgb(0_0_0/0.5)] transition-transform hover:-translate-y-0.5 active:translate-y-0 ${quick} ${focusRingOnPrimary}`}
                >
                  <CalendarCheck className="size-4" />
                  Đặt lịch ngay
                  <ArrowRight
                    className={`size-4 transition-transform group-hover:translate-x-1 ${quick}`}
                  />
                </Link>
                {hotline && (
                  <a
                    href={telHref}
                    className={`inline-flex min-h-12 items-center gap-2 rounded-full border border-white/40 px-6 text-sm font-semibold transition-colors hover:bg-white/10 ${quick} ${focusRingOnPrimary}`}
                  >
                    <Phone className="size-4" />
                    {hotline}
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-10 pb-12 pt-14 md:grid-cols-12 md:gap-8">
          {/* Thương hiệu */}
          <div className="md:col-span-5">
            <Link
              to="/"
              onClick={scrollToTopIfHome}
              className={`group inline-flex items-center gap-3 rounded-xl ${focusRing}`}
            >
              <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground transition-transform duration-300 group-hover:rotate-12 motion-reduce:transition-none">
                <PawPrint className="size-5" />
              </span>
              <span className="font-display text-xl font-bold tracking-[-0.02em]">
                PetCare Clinic
              </span>
            </Link>
            <p className="mt-5 max-w-sm text-[15px] leading-[1.65] text-foreground/75">
              {home?.contents?.intro?.body ||
                "Phòng khám thú cưng với đội ngũ bác sĩ tận tâm, trang thiết bị hiện đại và trợ lý ảo hỗ trợ bạn 24/7."}
            </p>
            <div className="mt-6 flex items-center gap-3">
              {/* Trạng thái mở cửa theo giờ Hà Nội; ẩn tới khi tính xong để không nháy sai */}
              <p
                className={`inline-flex min-h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold ${
                  openNow === false ? "bg-warning/15 text-warning" : "bg-primary/12 text-primary"
                } ${openNow === null ? "invisible" : ""}`}
              >
                <span className="relative flex size-2.5">
                  {openNow && (
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
                  )}
                  <span
                    className={`relative inline-flex size-2.5 rounded-full ${openNow === false ? "bg-warning" : "bg-primary"}`}
                  />
                </span>
                {openNow === false ? `Đã đóng cửa · mở lại ${reopen}` : "Đang mở cửa · đến 17:00"}
              </p>
              <button
                type="button"
                onClick={scrollToTop}
                aria-label="Lên đầu trang"
                className={`flex size-11 items-center justify-center rounded-full border border-border bg-background text-foreground transition-[transform,color,border-color] hover:-translate-y-0.5 hover:border-primary/50 hover:text-primary ${quick} ${focusRing}`}
              >
                <ArrowUp className="size-5" />
              </button>
            </div>
          </div>

          {/* Liên kết */}
          <nav aria-label="Liên kết chân trang" className="md:col-span-3">
            <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">
              Khám phá
            </h3>
            <ul className="mt-3">
              {footerLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={`group -mx-2 flex min-h-11 items-center rounded-lg px-2 text-[15px] font-medium text-foreground/80 transition-colors hover:text-primary ${quick} ${focusRing}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-px w-0 bg-primary transition-[width,margin] group-hover:mr-2 group-hover:w-4 ${quick}`}
                    />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Liên hệ */}
          <div className="md:col-span-4">
            <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">
              Liên hệ
            </h3>
            <ul className="mt-4 space-y-3">
              <li className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/18 text-primary">
                  <MapPin className="size-5" />
                </span>
                <span className="pt-2 text-[15px]">120 Nguyễn Trãi, Thanh Xuân, Hà Nội</span>
              </li>
              {hotline && (
                <li>
                  <a
                    href={telHref}
                    className={`group -m-1 flex min-h-11 items-center gap-3 rounded-xl p-1 ${focusRing}`}
                  >
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/18 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground ${quick}`}
                    >
                      <Phone className="size-5" />
                    </span>
                    <span className="text-[15px] font-semibold">
                      <span className="sr-only">
                        {home?.contents?.hotline?.title || "Hotline"}:{" "}
                      </span>
                      {hotline}
                    </span>
                  </a>
                </li>
              )}
              <li className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/18 text-primary">
                  <Clock className="size-5" />
                </span>
                <span className="text-[15px]">{CLINIC_HOURS_TEXT}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
