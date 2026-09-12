import { useEffect, useState } from "react";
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
  PawPrint,
  type LucideIcon,
} from "lucide-react";
import slideExam from "@/assets/slide-exam.jpg";
import slideGroom from "@/assets/slide-groom.jpg";
import slideVaccine from "@/assets/slide-vaccine.jpg";
import slideDental from "@/assets/slide-dental.jpg";
import petVet from "@/assets/pet-vet.jpg";
import petSpa from "@/assets/pet-spa.jpg";

const slides = [
  { src: slideExam, label: "Khám tổng quát", icon: Stethoscope },
  { src: slideGroom, label: "Spa & Grooming", icon: Scissors },
  { src: slideVaccine, label: "Tiêm phòng", icon: Syringe },
  { src: slideDental, label: "Nha khoa thú cưng", icon: HeartPulse },
  { src: petVet, label: "Phẫu thuật", icon: Clapperboard },
  { src: petSpa, label: "Tắm & chăm sóc", icon: Sparkles },
];

const phrases = [
  "Đặt lịch khám cho bé Corgi của tôi...",
  "Tư vấn lịch tiêm phòng cho mèo...",
  "Đặt spa tắm gội cuối tuần này...",
  "Bác sĩ ơi, bé nhà tôi bỏ ăn...",
  "Xem hồ sơ bệnh án của bé...",
];

export function DirectorSlider() {
  const [index, setIndex] = useState(0);
  const [phrase, setPhrase] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;

  useEffect(() => {
    const t = setInterval(() => setPhrase((p) => (p + 1) % phrases.length), 3200);
    return () => clearInterval(t);
  }, []);

  // auto-advance like the reference — slides slide sideways on their own,
  // pausing while the user hovers/touches the slider
  useEffect(() => {
    if (paused) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % n), 3000);
    return () => clearInterval(t);
  }, [paused, n]);

  // 5 visible panels: active center, 2 each side
  const visible = [-2, -1, 0, 1, 2].map((off) => {
    const i = (index + off + n) % n;
    return { ...slides[i], off, key: i };
  });

  return (
    <section className="director-section relative overflow-hidden py-20" aria-label="Trải nghiệm PetCare">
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
            <linearGradient id="director-arc" x1="0" y1="0" x2="800" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="hsl(var(--primary))" stopOpacity="0" />
              <stop offset="0.5" stopColor="hsl(var(--primary))" />
              <stop offset="1" stopColor="hsl(var(--accent))" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* slider track */}
      <div
        className="director-track relative mx-auto mt-8 flex items-stretch justify-center gap-3 px-2"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setTimeout(() => setPaused(false), 4000)}
      >
        {visible.map((s) => {
          const abs = Math.abs(s.off);
          return (
            <div
              key={s.key}
              className={`director-panel ${abs === 0 ? "is-active" : ""} ${abs === 2 ? "is-edge" : ""}`}
              onClick={() => s.off !== 0 && setIndex((index + s.off + n) % n)}
              role={s.off !== 0 ? "button" : undefined}
              aria-label={s.off !== 0 ? s.label : undefined}
            >
              <div className="director-frame">
                <img
                  src={s.src}
                  alt={s.label}
                  loading="lazy"
                  width={768}
                  height={960}
                  className="h-full w-full object-cover"
                />
                <div className="director-shade" />
              </div>
              <div className="director-label">
                <span className="director-icon">
                  {(() => {
                    const Icon = s.icon as LucideIcon;
                    return <Icon className="h-4 w-4" />;
                  })()}
                </span>
                <span className="font-display text-sm font-semibold">{s.label}</span>
              </div>
            </div>
          );
        })}

        {/* nav arrows */}
        <button
          type="button"
          aria-label="Trước"
          onClick={() => setIndex((index - 1 + n) % n)}
          className="director-arrow left-3 sm:left-8"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label="Sau"
          onClick={() => setIndex((index + 1) % n)}
          className="director-arrow right-3 sm:right-8"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* prompt bar */}
      <div className="mx-auto mt-10 max-w-xl px-4">
        <Link
          to="/dat-lich"
          className="director-prompt group flex items-center gap-3 rounded-full border border-border/60 bg-card/70 py-2 pl-5 pr-2 backdrop-blur transition-colors hover:border-primary/50"
        >
          <PawPrint className="h-5 w-5 shrink-0 text-primary" />
          <span key={phrase} className="director-phrase flex-1 truncate text-left text-sm text-muted-foreground">
            {phrases[phrase]}
          </span>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.5)] transition-transform group-hover:scale-110">
            <ArrowUp className="h-5 w-5" />
          </span>
        </Link>
      </div>
    </section>
  );
}
