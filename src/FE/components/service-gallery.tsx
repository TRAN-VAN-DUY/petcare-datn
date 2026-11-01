import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { cn } from "@/FE/lib/utils";

// Token "quick" 200ms và "base" 300ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const base = "duration-300 ease-[cubic-bezier(.3,0,.1,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/**
 * Thư viện ảnh kiểu trang sản phẩm:
 * - Rê chuột lên ảnh lớn: phóng to 1,8 lần, vùng phóng đi theo con trỏ (chỉ với chuột, không áp dụng màn cảm ứng).
 * - Đổi ảnh (bấm ảnh nhỏ, mũi tên, phím trái/phải): ảnh mới hiện dần và thu nhẹ về đúng cỡ.
 * Mọi chuyển động tắt khi bật giảm chuyển động.
 */
export function ServiceGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const list = images.slice(0, 4);
  const current = list[active] ?? list[0];
  const many = list.length > 1;

  const go = (step: number) => setActive((index) => (index + step + list.length) % list.length);

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    setZoom({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!many) return;
    if (event.key === "ArrowRight") go(1);
    if (event.key === "ArrowLeft") go(-1);
  };

  return (
    <section aria-label={`Ảnh dịch vụ ${name}`} aria-roledescription="thư viện ảnh">
      <div
        tabIndex={many ? 0 : -1}
        onKeyDown={onKeyDown}
        onPointerMove={onMove}
        onPointerLeave={() => setZoom(null)}
        className={`group relative aspect-[4/3] overflow-hidden rounded-3xl bg-surface-2 shadow-[0_24px_56px_-36px_rgb(0_0_0/0.55)] ring-1 ring-border ${focusRing} ${zoom ? "cursor-zoom-in" : ""}`}
      >
        {current ? (
          // key đổi theo ảnh để chạy lại hiệu ứng hiện dần mỗi lần đổi ảnh
          <img
            key={current}
            src={current}
            alt={`${name} — ảnh ${active + 1}`}
            width={1200}
            height={900}
            className="gallery-img-in size-full object-cover transition-transform duration-300 ease-[cubic-bezier(.3,0,.1,1)] motion-reduce:transition-none"
            style={
              zoom
                ? { transform: "scale(1.8)", transformOrigin: `${zoom.x}% ${zoom.y}%` }
                : { transform: "scale(1)", transformOrigin: "50% 50%" }
            }
          />
        ) : (
          <div className="flex size-full items-center justify-center text-sm text-muted-foreground">
            Ảnh dịch vụ sẽ được cung cấp từ API
          </div>
        )}

        {/* Gợi ý phóng to, ẩn khi đang phóng */}
        {current && (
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
              onClick={() => go(-1)}
              className={`absolute left-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 shadow-md backdrop-blur transition-[opacity,transform] hover:scale-105 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 ${quick} ${focusRing}`}
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Ảnh sau"
              onClick={() => go(1)}
              className={`absolute right-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 shadow-md backdrop-blur transition-[opacity,transform] hover:scale-105 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 ${quick} ${focusRing}`}
            >
              <ChevronRight className="size-5" />
            </button>
            <span
              aria-live="polite"
              className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold tabular-nums text-white backdrop-blur"
            >
              {active + 1} / {list.length}
            </span>
          </>
        )}
      </div>

      {many && (
        <div className="mt-3 grid grid-cols-4 gap-3">
          {list.map((image, index) => {
            const selected = active === index;
            return (
              <button
                key={`${image}-${index}`}
                type="button"
                aria-label={`Xem ảnh ${index + 1}`}
                aria-pressed={selected}
                onClick={() => setActive(index)}
                className={cn(
                  `relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface-2 transition-[transform,box-shadow] hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 ${base} ${focusRing}`,
                  selected
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                    : "ring-1 ring-border",
                )}
              >
                <img
                  src={image}
                  alt=""
                  width={1200}
                  height={900}
                  loading="lazy"
                  className={cn(
                    `size-full object-cover transition-[opacity,transform] hover:scale-105 motion-reduce:hover:scale-100 ${base}`,
                    selected ? "opacity-100" : "opacity-70 hover:opacity-100",
                  )}
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
