import type { CSSProperties, ReactNode } from "react";

/*
 * Vài hình vẽ đơn nét dễ thương đặt rải rác ở lề trống hai bên trang (không lặp kín lề).
 * Nét mảnh một màu theo token nên hợp nền sáng và nền tối. Chỉ hiện khi màn hình đủ rộng.
 */

const line = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** Chó tì cằm lên mép, hai chân thò xuống, đuôi vểnh phía sau */
function PeekingDog() {
  return (
    <svg viewBox="0 0 220 160" className="h-auto w-full">
      <g {...line}>
        <path d="M0 120c40-8 70 2 100-2s70-6 120 2" />
        <path d="M78 118c-8-28 6-54 32-56s42 22 36 50" />
        <path d="M84 76c-18-4-26 20-14 32 6-8 10-18 14-24" />
        <path d="M138 74c18-4 26 20 14 32-6-8-10-18-14-24" />
        <path d="M104 114q8 6 16 0M112 110v4" />
        <path d="M88 118c-2 14 4 22 12 22 6 0 8-8 6-22M122 118c-2 14 4 22 12 22 6 0 8-8 6-22" />
        <path d="M95 132v6M101 133v6M129 132v6M135 133v6" />
        <path d="M168 116c6-22 18-34 26-38" />
      </g>
      <g fill="currentColor">
        <circle cx="100" cy="92" r="3" />
        <circle cx="124" cy="92" r="3" />
        <path d="M106 104h12l-6 6z" />
      </g>
    </svg>
  );
}

/** Mèo ngồi nhắm mắt, đuôi cong */
function SittingCat() {
  return (
    <svg viewBox="0 0 170 230" className="h-auto w-full">
      <g {...line}>
        <path d="M58 54 52 22l22 18M102 54l6-32-22 18" />
        <path d="M56 56c-10 30 10 50 24 50s36-20 24-50c-8-14-40-14-48 0z" />
        <path d="M66 74q6 5 12 0M84 74q6 5 12 0" />
        <path d="M60 86H42M62 92l-16 4M100 86h18M98 92l16 4" />
        <path d="M60 104c-24 26-26 74-10 102h60c16-28 14-76-10-102" />
        <path d="M68 206v-28M92 206v-28" />
        <path d="M110 198c32-2 42-30 28-50-8-12-22-6-18 6" />
        <path d="M20 208h140" />
      </g>
      <path d="M77 82h6l-3 3z" fill="currentColor" />
    </svg>
  );
}

/** Chó nằm ngủ gác đầu lên chân, có chữ z */
function SleepingDog() {
  return (
    <svg viewBox="0 0 260 150" className="h-auto w-full">
      <g {...line}>
        <path d="M0 130h260" />
        <path d="M44 130c0-38 50-52 100-46 40 4 70 20 74 46" />
        <path d="M44 130c-22-2-28-26-12-36 14-8 32-2 36 12" />
        <path d="M34 94c-10 10-10 24 0 28" />
        <path d="M48 108q5 4 10 0" />
        <path d="M56 130c-4-8 4-14 14-10" />
        <path d="M218 128c22-2 32-18 26-30" />
        <path d="M150 52h12l-12 14h12M172 32h9l-9 10h9" />
      </g>
      <circle cx="26" cy="112" r="3" fill="currentColor" />
    </svg>
  );
}

function Doodle({
  children,
  side,
  top,
  width,
  delay = 0,
}: {
  children: ReactNode;
  side: "left" | "right";
  top: string;
  width: number;
  delay?: number;
}) {
  return (
    <div
      data-reveal
      className="absolute text-foreground/35 dark:text-foreground/30"
      style={
        {
          top,
          // Đặt giữa phần lề trống: (bề rộng trang - khung nội dung 1480px) / 4 - nửa bề rộng hình
          [side]: `max(16px, calc((100% - 1480px) / 4 - ${width / 2}px))`,
          width,
          "--reveal-delay": `${delay}ms`,
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}

/**
 * Lớp trang trí lề cho các trang của khách. Không bắt chuột, ẩn với trình đọc màn hình.
 */
export function GutterDoodles() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] hidden overflow-hidden min-[1560px]:block"
    >
      <Doodle side="right" top="16%" width={200}>
        <PeekingDog />
      </Doodle>
      <Doodle side="left" top="46%" width={150}>
        <SittingCat />
      </Doodle>
      <Doodle side="right" top="74%" width={210}>
        <SleepingDog />
      </Doodle>
    </div>
  );
}
