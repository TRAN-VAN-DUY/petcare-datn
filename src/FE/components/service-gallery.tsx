import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { cn } from "@/FE/lib/utils";

// Token "quick" 200ms và "base" 300ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const base = "duration-300 ease-[cubic-bezier(.3,0,.1,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
// Vuốt quá 15% bề rộng ảnh thì chuyển ảnh
const SWIPE_RATIO = 0.15;

/**
 * Thư viện ảnh kiểu trang sản phẩm:
 * - Ảnh lớn là dải trượt ngang: vuốt (cảm ứng), mũi tên hoặc phím trái/phải để đổi ảnh.
 * - Rê chuột lên ảnh lớn: phóng to 1,8 lần, vùng phóng đi theo con trỏ (chỉ với chuột).
 * - Bên dưới là dải ảnh nhỏ cuộn ngang, bấm ảnh nào xem ảnh đó; ảnh đang xem luôn được cuộn vào tầm nhìn.
 * Mọi chuyển động tắt khi bật giảm chuyển động.
 */
export function ServiceGallery({ images, name }: { images: string[]; name: string }) {
  const list = images.filter(Boolean);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  // Đang vuốt: khoảng kéo tính bằng px (ảnh đi theo ngón tay)
  const [drag, setDrag] = useState<number | null>(null);
  const startX = useRef(0);
  const stripRef = useRef<HTMLDivElement>(null);
  const many = list.length > 1;
  const index = Math.min(active, Math.max(list.length - 1, 0));

  const goTo = (next: number) => setActive((next + list.length) % list.length);

  // Dải ảnh nhỏ dài hơn khung thì mới hiện mũi tên cuộn (đo lại khi đổi cỡ màn hình)
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const measure = () => setOverflow(strip.scrollWidth > strip.clientWidth + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [list.length]);

  // Ảnh nhỏ đang chọn luôn nằm trong dải cuộn
  useEffect(() => {
    const thumb = stripRef.current?.querySelector<HTMLElement>(`[data-thumb="${index}"]`);
    thumb?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [index]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!many || event.pointerType === "mouse") return;
    startX.current = event.clientX;
    setDrag(0);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") {
      // Rê lên mũi tên chuyển ảnh thì không phóng to
      if ((event.target as HTMLElement).closest("button")) {
        setZoom(null);
        return;
      }
      const rect = event.currentTarget.getBoundingClientRect();
      setZoom({
        x: ((event.clientX - rect.left) / rect.width) * 100,
        y: ((event.clientY - rect.top) / rect.height) * 100,
      });
      return;
    }
    if (drag !== null) setDrag(event.clientX - startX.current);
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (drag === null) return;
    const width = event.currentTarget.getBoundingClientRect().width;
    if (Math.abs(drag) > width * SWIPE_RATIO) goTo(index + (drag < 0 ? 1 : -1));
    setDrag(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!many) return;
    if (event.key === "ArrowRight") goTo(index + 1);
    if (event.key === "ArrowLeft") goTo(index - 1);
  };

  const scrollStrip = (dir: 1 | -1) =>
    stripRef.current?.scrollBy({
      left: dir * stripRef.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  return (
    <section aria-label={`Ảnh dịch vụ ${name}`} aria-roledescription="thư viện ảnh">
      <div
        tabIndex={many ? 0 : -1}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setDrag(null)}
        onPointerLeave={() => {
          setZoom(null);
          setDrag(null);
        }}
        className={`group relative aspect-[4/3] touch-pan-y overflow-hidden rounded-3xl bg-surface-2 shadow-[0_24px_56px_-36px_rgb(0_0_0/0.55)] ring-1 ring-border ${focusRing} ${zoom ? "cursor-zoom-in" : ""}`}
      >
        {list.length ? (
          // Dải ảnh xếp ngang, trượt tới ảnh đang xem
          <div
            className={cn("flex size-full", drag === null && `transition-transform ${base}`)}
            style={{ transform: `translateX(calc(${-index * 100}% + ${drag ?? 0}px))` }}
          >
            {list.map((image, i) => (
              <div
                key={`${image}-${i}`}
                className="size-full shrink-0 overflow-hidden"
                aria-hidden={i !== index}
              >
                <img
                  src={image}
                  alt={`${name}, ảnh ${i + 1} trên ${list.length}`}
                  width={1200}
                  height={900}
                  loading={i === 0 ? "eager" : "lazy"}
                  draggable={false}
                  className={`size-full select-none object-cover transition-transform ${base}`}
                  style={
                    zoom && i === index
                      ? { transform: "scale(1.8)", transformOrigin: `${zoom.x}% ${zoom.y}%` }
                      : { transform: "scale(1)", transformOrigin: "50% 50%" }
                  }
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex size-full items-center justify-center text-sm text-muted-foreground">
            Dịch vụ chưa có ảnh
          </div>
        )}

        {/* Gợi ý phóng to, ẩn khi đang phóng */}
        {list.length > 0 && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute right-3 top-3 hidden items-center gap-1.5 rounded-full bg-background/85 px-3 py-1.5 text-xs font-medium shadow-sm backdrop-blur transition-opacity md:inline-flex ${quick} ${zoom ? "opacity-0" : "opacity-100"}`}
          >
            <ZoomIn className="size-3.5" />
            Rê chuột để phóng to
          </span>
        )}

        {many && (
          <>
            <button
              type="button"
              aria-label="Ảnh trước"
              onClick={() => goTo(index - 1)}
              className={`absolute left-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 shadow-md backdrop-blur transition-[opacity,transform] hover:scale-105 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 ${quick} ${focusRing}`}
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Ảnh sau"
              onClick={() => goTo(index + 1)}
              className={`absolute right-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 shadow-md backdrop-blur transition-[opacity,transform] hover:scale-105 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 ${quick} ${focusRing}`}
            >
              <ChevronRight className="size-5" />
            </button>
            <span
              aria-live="polite"
              className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold tabular-nums text-white backdrop-blur"
            >
              {index + 1} / {list.length}
            </span>
          </>
        )}
      </div>

      {/* Dải ảnh nhỏ cuộn ngang, bấm để xem ảnh đó */}
      {many && (
        <div className="relative mt-3">
          <div
            ref={stripRef}
            className="flex snap-x gap-3 overflow-x-auto scroll-smooth px-0.5 py-1.5 [scrollbar-width:none] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden"
          >
            {list.map((image, i) => {
              const selected = index === i;
              return (
                <button
                  key={`${image}-${i}`}
                  data-thumb={i}
                  type="button"
                  aria-label={`Xem ảnh ${i + 1}`}
                  aria-pressed={selected}
                  onClick={() => goTo(i)}
                  className={cn(
                    `relative aspect-[4/3] w-[calc((100%-36px)/4)] min-w-20 shrink-0 snap-start overflow-hidden rounded-2xl bg-surface-2 transition-shadow ${base} ${focusRing}`,
                    selected
                      ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                      : "ring-1 ring-border",
                  )}
                >
                  <img
                    src={image}
                    alt=""
                    width={320}
                    height={240}
                    loading="lazy"
                    draggable={false}
                    className={cn(
                      `size-full object-cover transition-[opacity,transform] hover:scale-105 motion-reduce:hover:scale-100 ${base}`,
                      selected ? "opacity-100" : "opacity-70 hover:opacity-100",
                    )}
                  />
                </button>
              );
            })}
          </div>
          {/* Hiện 4 ảnh nhỏ một lần; từ ảnh thứ 5 (dải dài hơn khung) thì có mũi tên lướt sang */}
          {overflow && (
            <>
              <button
                type="button"
                aria-label="Cuộn ảnh nhỏ sang trái"
                onClick={() => scrollStrip(-1)}
                className={`absolute -left-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/95 shadow-md transition-colors hover:bg-secondary ${quick} ${focusRing}`}
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Cuộn ảnh nhỏ sang phải"
                onClick={() => scrollStrip(1)}
                className={`absolute -right-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/95 shadow-md transition-colors hover:bg-secondary ${quick} ${focusRing}`}
              >
                <ChevronRight className="size-5" />
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
