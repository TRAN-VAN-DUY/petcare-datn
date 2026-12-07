import { Link } from "@tanstack/react-router";
import type { CSSProperties, ReactNode } from "react";
import { ArrowRight, Heart, PawPrint } from "lucide-react";
import { Button } from "@/FE/components/ui/button";

// Hoạ tiết nền: dấu chân và trái tim mờ rải quanh khung (vị trí %, cỡ px, góc xoay)
const DECOR: { icon: "paw" | "heart"; top: string; left: string; size: number; rotate: number }[] =
  [
    { icon: "paw", top: "10%", left: "8%", size: 28, rotate: -20 },
    { icon: "heart", top: "18%", left: "86%", size: 22, rotate: 12 },
    { icon: "paw", top: "70%", left: "90%", size: 32, rotate: 18 },
    { icon: "heart", top: "78%", left: "6%", size: 18, rotate: -10 },
    { icon: "paw", top: "44%", left: "94%", size: 18, rotate: 30 },
    { icon: "heart", top: "40%", left: "3%", size: 16, rotate: 8 },
  ];

/**
 * Khung thẻ trạng thái rỗng dùng chung: nền thẻ, vệt màu mềm, dấu chân và trái tim mờ quanh viền.
 */
export function CuteEmptyCard({ children }: { children: ReactNode }) {
  return (
    <div
      data-reveal
      className="relative isolate mx-auto max-w-2xl overflow-hidden rounded-[32px] bg-card px-6 pb-12 pt-10 text-center shadow-[0_28px_64px_-44px_rgb(0_0_0/0.45)] ring-1 ring-border sm:px-12"
    >
      {/* Vệt màu mềm phía sau */}
      <div
        aria-hidden="true"
        className="absolute -left-24 -top-24 -z-10 size-72 rounded-full bg-primary/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-28 -right-20 -z-10 size-80 rounded-full bg-accent/20 blur-3xl"
      />
      {DECOR.map((d, i) => {
        const Icon = d.icon === "paw" ? PawPrint : Heart;
        return (
          <Icon
            key={i}
            aria-hidden="true"
            className={
              d.icon === "paw"
                ? "absolute -z-10 text-primary/20"
                : "absolute -z-10 text-destructive/25"
            }
            style={
              {
                top: d.top,
                left: d.left,
                width: d.size,
                height: d.size,
                transform: `rotate(${d.rotate}deg)`,
              } as CSSProperties
            }
          />
        );
      })}
      {children}
    </div>
  );
}

/**
 * Trạng thái rỗng của "Dịch vụ đã chọn": bé mèo ngủ trong giỏ trống, chờ bạn chọn dịch vụ.
 * Hình vẽ bằng SVG, màu lấy từ token nên hợp cả nền sáng và nền tối.
 */
export function EmptyFavorites() {
  return (
    <CuteEmptyCard>
      <SleepingCatBasket className="mx-auto h-44 w-auto sm:h-52" />

      <p className="mt-6 font-display text-2xl font-bold tracking-[-0.02em] text-balance">
        Giỏ của bé còn trống
      </p>
      <p className="mx-auto mt-2 max-w-[42ch] text-[15px] leading-[1.65] text-muted-foreground">
        Bấm nút thêm ở góc thẻ dịch vụ để đưa vào đây, rồi tích những dịch vụ muốn đặt cho bé cưng.
      </p>
      <Button asChild className="mt-6 h-11 gap-2 rounded-xl px-6">
        <Link to="/dich-vu">
          Xem dịch vụ
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Button>
    </CuteEmptyCard>
  );
}

// Hàng dấu chân băng qua đồi (toạ độ x, y, góc xoay)
const PAW_TRAIL: [number, number, number][] = [
  [420, 268, -18],
  [470, 252, -10],
  [520, 262, -4],
  [570, 246, 4],
  [620, 256, 10],
  [670, 240, 14],
  [720, 250, 18],
  [770, 236, 20],
  [820, 246, 16],
  [870, 232, 10],
  [920, 242, 6],
  [970, 228, 0],
];

function Paw({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`} className="fill-primary/25">
      <ellipse cx="0" cy="6" rx="7" ry="6" />
      <circle cx="-8" cy="-4" r="3" />
      <circle cx="-3" cy="-9" r="3" />
      <circle cx="3" cy="-9" r="3" />
      <circle cx="8" cy="-4" r="3" />
    </g>
  );
}

/**
 * Cảnh nền dưới trang khi danh sách trống: đồi xanh, bé chó và bé mèo ngồi hai bên,
 * hàng dấu chân băng qua, mây và trái tim. Chỉ để trang trí nên ẩn với trình đọc màn hình.
 */
export function EmptyFavoritesBackdrop() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 360"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[300px] w-full sm:h-[360px]"
    >
      {/* Mây */}
      {/* Dời xuống để màn rộng (ảnh bị cắt phần trên do slice) vẫn thấy trọn đám mây */}
      <g className="fill-card" transform="translate(0 110)">
        <path
          d="M400 70a28 28 0 0 1 52-12 22 22 0 0 1 36 18 18 18 0 0 1-6 35h-76a22 22 0 0 1-6-41z"
          opacity="0.9"
        />
        <path
          d="M960 50a24 24 0 0 1 44-10 19 19 0 0 1 31 15 15 15 0 0 1-5 30h-66a19 19 0 0 1-4-35z"
          opacity="0.9"
        />
      </g>
      {/* Trái tim nhỏ bay */}
      <path
        d="M330 150s-12-8-12-15a6 6 0 0 1 12-3 6 6 0 0 1 12 3c0 7-12 15-12 15z"
        className="fill-destructive/30"
      />
      <path
        d="M1100 130s-9-6-9-11a4.5 4.5 0 0 1 9-2 4.5 4.5 0 0 1 9 2c0 5-9 11-9 11z"
        className="fill-destructive/25"
      />
      <path
        d="M1290 190s-10-7-10-13a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 6-10 13-10 13z"
        className="fill-accent/50"
      />

      {/* Đồi phía sau và phía trước */}
      <path
        d="M0 250C180 190 360 210 540 236s360 30 540-6 300-50 360-40V360H0z"
        className="fill-[color-mix(in_oklab,var(--color-primary)_14%,var(--color-background))]"
      />
      <path
        d="M0 292c200-40 420-30 640-8s420 24 560-4 200-30 240-26V360H0z"
        className="fill-[color-mix(in_oklab,var(--color-primary)_24%,var(--color-background))]"
      />

      {/* Hoa nhỏ trên đồi */}
      {[
        [260, 300],
        [1010, 296],
        [1330, 300],
        [90, 318],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <path d="M0 0v18" className="stroke-primary/40" strokeWidth="2" />
          <circle cx="0" cy="-2" r="6" className="fill-accent/70" />
          <circle cx="0" cy="-2" r="2.5" className="fill-card" />
        </g>
      ))}

      {/* Hàng dấu chân */}
      {PAW_TRAIL.map(([x, y, r]) => (
        <Paw key={x} x={x} y={y} r={r} />
      ))}

      {/* Bé chó ngồi, đuôi vẫy (bên trái) */}
      <g
        transform="translate(170 196)"
        className="fill-[color-mix(in_oklab,var(--color-accent)_60%,var(--color-card))]"
      >
        <ellipse cx="40" cy="78" rx="44" ry="34" />
        <circle cx="40" cy="30" r="30" />
        <path
          d="M14 18c-14 4-18 30-6 38 6-10 10-24 6-38z"
          className="fill-[color-mix(in_oklab,var(--color-accent)_80%,black)]"
        />
        <path
          d="M66 18c14 4 18 30 6 38-6-10-10-24-6-38z"
          className="fill-[color-mix(in_oklab,var(--color-accent)_80%,black)]"
        />
        <path
          d="M84 78c18-4 26-20 20-30"
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          className="stroke-[color-mix(in_oklab,var(--color-accent)_60%,var(--color-card))]"
        />
        <circle cx="30" cy="28" r="3.5" className="fill-foreground/80" />
        <circle cx="50" cy="28" r="3.5" className="fill-foreground/80" />
        <ellipse cx="40" cy="40" rx="6" ry="4.5" className="fill-foreground/80" />
        <ellipse cx="24" cy="40" rx="5" ry="3" className="fill-destructive/30" />
        <ellipse cx="56" cy="40" rx="5" ry="3" className="fill-destructive/30" />
      </g>

      {/* Bé mèo ngồi, đuôi cong (bên phải) */}
      <g
        transform="translate(1150 200)"
        className="fill-[color-mix(in_oklab,var(--color-foreground)_70%,var(--color-card))]"
      >
        <ellipse cx="36" cy="76" rx="34" ry="32" />
        <circle cx="36" cy="32" r="26" />
        <path d="M14 18 12-6l18 14zM58 18l2-24-18 14z" />
        <path
          d="M66 92c26 4 34-24 18-34"
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          className="stroke-[color-mix(in_oklab,var(--color-foreground)_70%,var(--color-card))]"
        />
        <path
          d="M26 32q4 4 8 0M38 32q4 4 8 0"
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="stroke-card"
        />
        <ellipse cx="22" cy="40" rx="4.5" ry="2.5" className="fill-destructive/40" />
        <ellipse cx="50" cy="40" rx="4.5" ry="2.5" className="fill-destructive/40" />
      </g>
    </svg>
  );
}

/** Bé mèo cuộn tròn ngủ trong giỏ, trái tim "đập" một nhịp khi hiện ra */
function SleepingCatBasket({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 240"
      role="img"
      aria-label="Bé mèo ngủ cuộn tròn trong chiếc giỏ trống"
      className={className}
    >
      {/* Bóng dưới giỏ */}
      <ellipse cx="160" cy="214" rx="104" ry="12" className="fill-foreground/10" />

      {/* Thân mèo cuộn tròn nhô lên khỏi miệng giỏ */}
      <ellipse
        cx="168"
        cy="128"
        rx="78"
        ry="44"
        className="fill-[color-mix(in_oklab,var(--color-accent)_55%,var(--color-card))]"
      />
      {/* Đuôi vắt qua thân */}
      <path
        d="M228 132c22-6 30-24 18-34"
        fill="none"
        strokeWidth="14"
        strokeLinecap="round"
        className="stroke-[color-mix(in_oklab,var(--color-accent)_70%,var(--color-card))]"
      />
      {/* Đầu */}
      <circle
        cx="118"
        cy="114"
        r="38"
        className="fill-[color-mix(in_oklab,var(--color-accent)_55%,var(--color-card))]"
      />
      {/* Tai */}
      <path
        d="M88 92 84 58l28 20z"
        className="fill-[color-mix(in_oklab,var(--color-accent)_55%,var(--color-card))]"
      />
      <path
        d="M140 80l18-24 2 36z"
        className="fill-[color-mix(in_oklab,var(--color-accent)_55%,var(--color-card))]"
      />
      <path d="M92 86 90 68l13 9z" className="fill-destructive/35" />
      <path d="M144 82l10-13 1 18z" className="fill-destructive/35" />
      {/* Mắt nhắm (đang ngủ) */}
      <path
        d="M98 114q8 7 16 0"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        className="stroke-foreground/80"
      />
      <path
        d="M124 114q8 7 16 0"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        className="stroke-foreground/80"
      />
      {/* Má hồng */}
      <ellipse cx="96" cy="128" rx="8" ry="5" className="fill-destructive/30" />
      <ellipse cx="142" cy="128" rx="8" ry="5" className="fill-destructive/30" />
      {/* Mũi và miệng */}
      <path d="M115 124h8l-4 4z" className="fill-destructive/60" />
      <path
        d="M119 128q-3 5-7 3M119 128q3 5 7 3"
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
        className="stroke-foreground/60"
      />

      {/* Giỏ: thân và vành, có đường đan */}
      <path
        d="M58 150h204l-16 58a12 12 0 0 1-11.6 9H85.6A12 12 0 0 1 74 208z"
        className="fill-primary"
      />
      <g strokeWidth="3" strokeLinecap="round" className="stroke-primary-foreground/25">
        <path d="M76 172h168M82 192h156" fill="none" />
        <path d="M110 154l-6 60M150 154v62M190 154l6 60M230 154l-10 58" fill="none" />
      </g>
      <rect
        x="48"
        y="140"
        width="224"
        height="20"
        rx="10"
        className="fill-[color-mix(in_oklab,var(--color-primary)_80%,black)]"
      />

      {/* "z z" khi ngủ */}
      <text x="160" y="58" className="fill-primary font-display text-[18px] font-bold">
        z
      </text>
      <text x="176" y="40" className="fill-primary/70 font-display text-[24px] font-bold">
        z
      </text>

      {/* Trái tim bay phía trên, đập một nhịp khi hiện */}
      <g transform="translate(232 30)">
        <path
          className="fav-heart-beat fill-destructive [transform-box:fill-box] [transform-origin:center]"
          d="M18 32S0 20 0 9a9 9 0 0 1 18-4 9 9 0 0 1 18 4c0 11-18 23-18 23z"
        />
      </g>
    </svg>
  );
}
