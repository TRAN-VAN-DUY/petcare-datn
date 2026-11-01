import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/FE/lib/utils";

/** Thin progress bar at the very top that tracks page scroll. */
export function ScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div aria-hidden className="scroll-progress">
      <span style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}

/** Soft spotlight that follows the pointer (desktop only). */
export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const render = () => {
      frame = 0;
      const el = ref.current;
      if (el) el.style.transform = `translate3d(${x - 220}px, ${y - 220}px, 0)`;
    };
    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(render);
      ref.current?.classList.add("is-on");
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={ref} aria-hidden className="cursor-glow" />;
}

/** Counts a number up when it scrolls into view. */
export function CountUp({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 1400,
  className,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          setShown(value * eased);
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {shown.toLocaleString("vi-VN", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}

/** Horizontal slider with arrows + dots, like the reference page. */
export function Carousel({
  items,
  perView = 3,
  className,
}: {
  items: ReactNode[];
  perView?: number;
  className?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const scrollTo = useCallback((index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const child = track.children[index] as HTMLElement | undefined;
    if (!child) return;
    track.scrollTo({ left: child.offsetLeft - track.offsetLeft, behavior: "smooth" });
  }, []);

  const onScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    let nearest = 0;
    let best = Number.POSITIVE_INFINITY;
    Array.from(track.children).forEach((child, i) => {
      const distance = Math.abs(
        (child as HTMLElement).offsetLeft - track.offsetLeft - track.scrollLeft,
      );
      if (distance < best) {
        best = distance;
        nearest = i;
      }
    });
    setActive(nearest);
  };

  return (
    <div className={cn("relative", className)}>
      <div ref={trackRef} onScroll={onScroll} className="carousel-track">
        {items.map((item, i) => (
          <div
            key={i}
            className="carousel-item"
            style={{ ["--per-view" as string]: String(perView) }}
          >
            {item}
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          type="button"
          aria-label="Trước"
          onClick={() => scrollTo(Math.max(0, active - 1))}
          className="carousel-arrow"
        >
          <ChevronLeft className="size-4" />
        </button>
        <div className="flex items-center gap-2">
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Tới mục ${i + 1}`}
              onClick={() => scrollTo(i)}
              className={cn("carousel-dot", i === active && "is-active")}
            />
          ))}
        </div>
        <button
          type="button"
          aria-label="Tiếp"
          onClick={() => scrollTo(Math.min(items.length - 1, active + 1))}
          className="carousel-arrow"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

/** Auto-advancing tabs with a progress line, like the feature switcher. */
export function AutoTabs({
  tabs,
  interval = 6000,
  className,
}: {
  tabs: { id: string; label: string; content: ReactNode }[];
  interval?: number;
  className?: string;
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || tabs.length < 2) return;
    const id = window.setTimeout(() => setActive((a) => (a + 1) % tabs.length), interval);
    return () => window.clearTimeout(id);
  }, [active, paused, interval, tabs.length]);

  return (
    <div
      className={cn("", className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActive(i)}
            className={cn("auto-tab", i === active && "is-active")}
          >
            {tab.label}
            {i === active ? (
              <span
                className="auto-tab-progress"
                style={{
                  animationDuration: `${interval}ms`,
                  animationPlayState: paused ? "paused" : "running",
                }}
              />
            ) : null}
          </button>
        ))}
      </div>
      <div key={tabs[active]?.id} className="mt-6 animate-card-up">
        {tabs[active]?.content}
      </div>
    </div>
  );
}
