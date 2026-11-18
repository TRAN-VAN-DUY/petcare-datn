import { useEffect, useRef } from "react";
import heroPets from "@/FE/assets/hero-pets.jpg";
import petCorgi from "@/FE/assets/pet-corgi.jpg";
import petCat from "@/FE/assets/pet-cat.jpg";
import petVet from "@/FE/assets/pet-vet.jpg";
import petRabbit from "@/FE/assets/pet-rabbit.jpg";
import petSpa from "@/FE/assets/pet-spa.jpg";
import slideGroom from "@/FE/assets/slide-groom.jpg";

type Card = {
  src: string;
  /** vị trí tản ra (đơn vị px, quy chiếu khung 1200px) */
  sx: number;
  sy: number;
  /** vị trí khi tụ lại thành chồng ảnh */
  gx: number;
  gy: number;
  rot: number;
  z: number;
  dur: number;
  ay: number;
  ax: number;
  depth: number;
  hideSm?: boolean;
  /** neo dọc theo khối chữ: sy/gy tính bằng px thật, không co theo chiều cao hero */
  textAnchored?: boolean;
};

const CARDS: Card[] = [
  {
    src: petCorgi,
    sx: -520,
    sy: -25,
    gx: -205,
    gy: -160,
    rot: 22,
    z: 8,
    dur: 7000,
    ay: 8,
    ax: 6,
    depth: 0.5,
  },
  {
    src: petCat,
    sx: -470,
    sy: 195,
    gx: -192,
    gy: 44,
    rot: -10,
    z: 6,
    dur: 6500,
    ay: 8,
    ax: 6,
    depth: 0.8,
  },
  {
    src: petVet,
    sx: -355,
    sy: -215,
    gx: -141,
    gy: -140,
    rot: 6,
    z: 1,
    dur: 7500,
    ay: 10,
    ax: 0,
    depth: 0.35,
    hideSm: true,
  },
  {
    src: heroPets,
    sx: -145,
    sy: 305,
    gx: -51,
    gy: 82,
    rot: 0,
    z: 10,
    dur: 5500,
    ay: 6,
    ax: 6,
    depth: 1,
  },
  {
    // Đối xứng với ảnh chó và mèo ở dưới
    src: slideGroom,
    sx: 145,
    sy: 305,
    gx: 51,
    gy: 82,
    rot: 0,
    z: 9,
    dur: 5800,
    ay: 6,
    ax: 6,
    depth: 1,
  },
  {
    // Nằm ngay trên dòng "Trợ lý ảo thông minh hỗ trợ 24/7"
    src: petSpa,
    sx: 0,
    sy: -336,
    gx: 90,
    gy: -191,
    rot: -20,
    z: 7,
    dur: 6000,
    ay: 4,
    ax: 6,
    depth: 0.45,
    hideSm: true,
    textAnchored: true,
  },
  {
    src: petRabbit,
    sx: 480,
    sy: 210,
    gx: 160,
    gy: 57,
    rot: -14,
    z: 2,
    dur: 6000,
    ay: 10,
    ax: 0,
    depth: 0.7,
  },
  {
    src: petCat,
    sx: 540,
    sy: -40,
    gx: 192,
    gy: -3,
    rot: 8,
    z: 3,
    dur: 7000,
    ay: 8,
    ax: 0,
    depth: 0.6,
    hideSm: true,
  },
  {
    src: petVet,
    sx: 400,
    sy: -225,
    gx: 199,
    gy: -134,
    rot: 12,
    z: 4,
    dur: 5000,
    ay: 8,
    ax: 0,
    depth: 0.4,
    hideSm: true,
  },
];

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function HeroGather() {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.dataset["ready"] = "true";
      return;
    }

    const nodes = Array.from(root.querySelectorAll<HTMLElement>("[data-gather-card]"));
    // Chỉ cho các tấm ảnh hiện dần khi ảnh đã giải mã xong, tránh khung trống khi máy đang bận
    // (ví dụ vừa quay lại từ trang Dịch vụ nhiều ảnh). Chờ tối đa 1,5 giây rồi vẫn hiện.
    let start = Number.POSITIVE_INFINITY;
    let cancelled = false;
    const images = nodes.map((node) => node.querySelector("img")).filter((img) => img !== null);
    void Promise.race([
      Promise.all(images.map((img) => img.decode().catch(() => undefined))),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]).then(() => {
      if (!cancelled) start = performance.now();
    });
    let mx = 0;
    let my = 0;
    let targetMx = 0;
    let targetMy = 0;
    let gatherProgress = 0;
    let previousNow = performance.now();
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      targetMx = (e.clientX - (r.left + r.width / 2)) / r.width;
      targetMy = (e.clientY - (r.top + r.height / 2)) / r.height;
    };
    if (window.matchMedia("(pointer: fine)").matches) {
      window.addEventListener("pointermove", onMove, { passive: true });
    }

    const tick = (now: number) => {
      const t = Math.max(0, now - start);
      const frameSeconds = Math.min(0.05, (now - previousNow) / 1000);
      const follow = 1 - Math.exp(-8 * frameSeconds);
      previousNow = now;
      // hiện dần các tấm ảnh khi vừa vào trang (vẫn đang tản ra)
      const appear = easeOut(clamp01((t - 150) / 900));
      const r = root.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // Hero đã cuộn khuất hẳn: không cập nhật các tấm ảnh, đỡ tốn tài nguyên
      if (r.bottom < 0) {
        raf = requestAnimationFrame(tick);
        return;
      }
      // tiến trình "tụ lại" điều khiển bằng cuộn chuột: 0 = tản ra, 1 = chồng ảnh
      // tốc độ thu nhanh hơn: cuộn 1/2 màn hình là đã tụ hoàn toàn
      const sc = clamp01(-r.top / (vh * 0.5));
      const targetGather = easeOut(sc);
      gatherProgress += (targetGather - gatherProgress) * follow;
      const gather = gatherProgress;
      mx += (targetMx - mx) * follow;
      my += (targetMy - my) * follow;
      // sau khi tụ xong thì trôi đi và mờ dần
      const after = clamp01((-r.top - vh * 0.5) / (vh * 0.55));
      // Use the extra desktop width for the fan instead of leaving empty gutters.
      const scale = Math.min(1.25, Math.max(1, r.width / 1050));
      // Vị trí dọc thiết kế cho hero cao ~870px; hero thấp hơn thì co lại để ảnh không chui dưới header.
      const scaleY = scale * Math.min(1, r.height / 870);

      nodes.forEach((node, i) => {
        const c = CARDS[i]!;
        const x = (c.sx + (c.gx - c.sx) * gather) * scale;
        const y = (c.sy + (c.gy - c.sy) * gather) * (c.textAnchored ? 1 : scaleY);
        const bobY = Math.sin((t / c.dur) * Math.PI * 2) * c.ay;
        const bobX = Math.cos((t / c.dur) * Math.PI * 2) * c.ax;
        const px = mx * 26 * c.depth;
        const py = my * 20 * c.depth;
        const drift = after * 180 * c.depth;
        const rot = c.rot * gather + mx * 3 * c.depth;
        const s = (1.06 - 0.06 * gather) * (1 - after * 0.1);
        node.style.transform = `translate3d(${x + bobX + px}px, ${y + bobY + py - drift}px, 0) rotate(${rot}deg) scale(${s})`;
        node.style.opacity = String(appear * (1 - after * 0.95));
        node.style.zIndex = String(c.z);
      });

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div ref={rootRef} className="gather-stage" aria-hidden="true">
      {CARDS.map((c, i) => (
        <div
          key={i}
          data-gather-card
          className={`gather-card${c.hideSm ? " fan-hide-sm" : ""}`}
          style={{ zIndex: c.z }}
        >
          <img src={c.src} alt="" loading="eager" decoding="async" width={768} height={512} />
        </div>
      ))}
      <div className="fan-dim" />
    </div>
  );
}
