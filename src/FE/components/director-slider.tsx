import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  HeartPulse,
  Scissors,
  Sparkles,
  Stethoscope,
  Syringe,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";

import { useServices } from "@/FE/hooks/queries/use-public";
import type { Service } from "@/FE/types";
import { formatVND } from "@/FE/lib/format";

// Icon theo loại dịch vụ (tên loại lấy từ API)
function iconFor(service: Service): LucideIcon {
  const c = service.category_name.toLowerCase();
  if (c.includes("tiêm")) return Syringe;
  if (c.includes("spa") || c.includes("làm đẹp")) return Scissors;
  if (c.includes("phẫu")) return HeartPulse;
  if (c.includes("xét nghiệm") || c.includes("hình ảnh")) return Clapperboard;
  if (c.includes("khám")) return Stethoscope;
  return Sparkles;
}

const phrases = [
  "Đặt lịch khám cho bé Corgi của tôi...",
  "Tư vấn lịch tiêm phòng cho mèo...",
  "Đặt spa tắm gội cuối tuần này...",
  "Bác sĩ ơi, bé nhà tôi bỏ ăn...",
  "Xem hồ sơ bệnh án của bé...",
];

// spacing between cards along the arc (px)
const SPACING = 250;

export function DirectorSlider() {
  const [phrase, setPhrase] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const posRef = useRef(0);
  const pausedRef = useRef(false);
  const { data: services, isLoading, isError } = useServices();
  // Toàn bộ dịch vụ đang cung cấp (GET /services) — chỉ lấy dịch vụ có ảnh để thẻ không trống
  const slides = (services ?? []).filter((s) => s.image_url);
  const n = slides.length;

  useEffect(() => {
    const t = setInterval(() => setPhrase((p) => (p + 1) % phrases.length), 3200);
    return () => clearInterval(t);
  }, []);

  // Continuous horizontal glide: every card's coordinates (x along the arc,
  // y dip, rotation, scale, depth) are recomputed every frame — like the
  // reference "arc" carousel where cards never stop drifting sideways.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const cards = Array.from(track.querySelectorAll<HTMLElement>(".director-card"));
    if (!cards.length) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const speed = 0.42; // cards per second
    let raf = 0;
    let last = performance.now();

    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (!pausedRef.current && !reduced) posRef.current += speed * dt;
      const pos = posRef.current;
      const spacing = window.innerWidth >= 1280 ? 360 : window.innerWidth >= 1024 ? 320 : SPACING;
      cards.forEach((el, i) => {
        // wrapped offset of this card from the focal point, in [-n/2, n/2)
        let off = (((i - pos) % n) + n) % n;
        if (off > n / 2) off -= n;
        const x = off * spacing;
        const y = Math.pow(Math.abs(off), 1.7) * 26; // arc dip
        const rot = off * 5;
        const scale = Math.max(0.72, 1 - Math.abs(off) * 0.09);
        const fade = Math.max(0, 1 - Math.max(0, Math.abs(off) - 2) / 0.9);
        el.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) rotate(${rot}deg) scale(${scale})`;
        el.style.zIndex = String(100 - Math.round(Math.abs(off) * 10));
        el.style.opacity = String(fade);
        el.style.pointerEvents = fade < 0.3 ? "none" : "auto";
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [n]);

  const pause = (v: boolean) => {
    pausedRef.current = v;
  };
  const nudge = (dir: 1 | -1) => {
    posRef.current += dir;
  };

  return (
    <section
      className="director-section relative overflow-hidden py-20"
      aria-label="Trải nghiệm PetCare"
    >
      {/* heading with arc */}
      <div className="relative mx-auto max-w-4xl px-4 text-center">
        <h2 className="director-heading font-display text-4xl font-extrabold sm:text-5xl">
          Trải Nghiệm <span className="text-gradient">PetCare</span> Ngay
        </h2>
        <svg
          className="mx-auto -mt-1 block w-full max-w-2xl"
          viewBox="0 0 800 40"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M10 30 Q 400 -20 790 30"
            stroke="url(#director-arc)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient
              id="director-arc"
              x1="0"
              y1="0"
              x2="800"
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0" stopColor="hsl(var(--primary))" stopOpacity="0" />
              <stop offset="0.5" stopColor="hsl(var(--primary))" />
              <stop offset="1" stopColor="hsl(var(--accent))" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* arc track — cards glide continuously along the curve */}
      <div
        ref={trackRef}
        className="director-track"
        onMouseEnter={() => pause(true)}
        onMouseLeave={() => pause(false)}
        onTouchStart={() => pause(true)}
        onTouchEnd={() => setTimeout(() => pause(false), 4000)}
      >
        {slides.map((s) => {
          const Icon = iconFor(s);
          return (
            <Link
              key={s.id}
              to="/dich-vu/$serviceId"
              params={{ serviceId: String(s.id) }}
              className="director-card"
              aria-label={`${s.name}, ${formatVND(s.price)}`}
            >
              <div className="director-card-media-wrap">
                <div className="director-card-image">
                  <div className="director-card-zoom">
                    <img
                      className="director-card-media"
                      src={s.image_url ?? ""}
                      alt={`Ảnh minh hoạ dịch vụ ${s.name}`}
                      width={600}
                      height={400}
                      loading="lazy"
                    />
                  </div>
                  <div className="director-shade" />
                </div>
              </div>
              <span className="director-card-hover-cta" aria-hidden="true">
                <span>Đặt lịch ngay</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <span className="director-card-label">
                <span className="director-card-icon" aria-hidden="true">
                  <Icon className="h-4 w-4" />
                </span>
                <span>{s.name}</span>
              </span>
            </Link>
          );
        })}

        {n === 0 && (
          <p
            className="absolute inset-x-4 top-1/2 -translate-y-1/2 text-center text-sm text-muted-foreground"
            role="status"
          >
            {isLoading
              ? "Đang tải dịch vụ nổi bật…"
              : isError
                ? "Chưa tải được dịch vụ nổi bật. Bạn tải lại trang nhé."
                : "Phòng khám đang cập nhật dịch vụ nổi bật."}
          </p>
        )}

        {/* arrows nudge the flow */}
        {n > 1 && (
          <>
            <button
              className="director-arrow left-3 sm:left-8"
              onClick={() => nudge(-1)}
              aria-label="Dịch vụ trước"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              className="director-arrow right-3 sm:right-8"
              onClick={() => nudge(1)}
              aria-label="Dịch vụ sau"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* prompt-style bar */}
      <div className="relative z-10 mx-auto mt-10 flex max-w-3xl items-center gap-3 px-4">
        <Link
          to="/dich-vu"
          className="glass-card shine-hover flex min-h-14 flex-1 items-center gap-3 rounded-full px-6 py-4 text-sm text-muted-foreground transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-base"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-primary" />
          <span key={phrase} className="director-phrase truncate">
            {phrases[phrase]}
          </span>
        </Link>
        <Link
          to="/dich-vu"
          aria-label="Đặt lịch"
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-[transform,background-color] duration-200 ease-[cubic-bezier(.2,0,.2,1)] hover:-translate-y-0.5 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          <ArrowUp className="h-5 w-5" />
        </Link>
      </div>
    </section>
  );
}
