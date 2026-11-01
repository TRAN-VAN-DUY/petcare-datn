import type { CSSProperties } from "react";
import { CalendarHeart, NotebookPen, PawPrint, Plus } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { CuteEmptyCard } from "@/FE/components/customer/empty-favorites";

// Ba bước gợi ý sau khi thêm bé
const STEPS = [
  { icon: PawPrint, title: "Tạo hồ sơ bé", text: "Tên, loài, cân nặng" },
  { icon: CalendarHeart, title: "Đặt lịch khám", text: "Chọn bé là xong" },
  { icon: NotebookPen, title: "Theo dõi sức khỏe", text: "Lưu lại mỗi lần khám" },
];

/**
 * Trạng thái rỗng của "Thú cưng của tôi": ngôi nhà nhỏ đang chờ chủ, bé chó thò đầu ra cửa,
 * bé mèo ngồi bên cạnh. Kèm ba bước gợi ý và nút thêm bé đầu tiên.
 */
export function EmptyPets({ onAdd }: { onAdd: () => void }) {
  return (
    <CuteEmptyCard>
      <PetHouse className="mx-auto h-44 w-auto sm:h-52" />

      <p className="mt-6 font-display text-2xl font-bold tracking-[-0.02em] text-balance">
        Ngôi nhà nhỏ đang chờ bé cưng
      </p>
      <p className="mx-auto mt-2 max-w-[42ch] text-[15px] leading-[1.65] text-muted-foreground">
        Thêm bé để đặt lịch khám nhanh hơn và theo dõi sức khỏe của bé ở một nơi.
      </p>

      <ol className="mx-auto mt-8 grid max-w-lg gap-3 text-left sm:grid-cols-3">
        {STEPS.map((step, i) => (
          <li
            key={step.title}
            data-reveal
            style={{ "--reveal-delay": `${(i + 1) * 80}ms` } as CSSProperties}
            className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3 sm:flex-col sm:items-start"
          >
            <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
              <step.icon className="size-5" aria-hidden="true" />
              <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                {i + 1}
              </span>
            </span>
            <span>
              <span className="block text-sm font-semibold">{step.title}</span>
              <span className="block text-xs text-muted-foreground">{step.text}</span>
            </span>
          </li>
        ))}
      </ol>

      <Button className="mt-8 h-11 gap-2 rounded-xl px-6" onClick={onAdd}>
        <Plus className="size-4" aria-hidden="true" />
        Thêm bé đầu tiên
      </Button>
    </CuteEmptyCard>
  );
}

const dogFill = "fill-[color-mix(in_oklab,var(--color-accent)_55%,var(--color-card))]";
const dogEar = "fill-[color-mix(in_oklab,var(--color-accent)_80%,black)]";
const catFill = "fill-[color-mix(in_oklab,var(--color-foreground)_70%,var(--color-card))]";

/** Nhà gỗ nhỏ: bé chó thò đầu ra cửa, bé mèo ngồi cạnh, bát ăn phía trước, tim đập trên mái */
function PetHouse({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 240"
      role="img"
      aria-label="Bé chó thò đầu ra khỏi ngôi nhà nhỏ, bé mèo ngồi bên cạnh"
      className={className}
    >
      {/* Bóng dưới chân */}
      <ellipse cx="164" cy="214" rx="132" ry="11" className="fill-foreground/10" />

      {/* Nhà: thân, mái bo tròn, cửa vòm */}
      <path d="M76 112h128v100H76z" className="fill-primary" />
      <path
        d="M62 120 140 56l78 64"
        fill="none"
        strokeWidth="14"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-[color-mix(in_oklab,var(--color-primary)_75%,black)]"
      />
      <path d="M68 116 140 62l72 54z" className="fill-primary" />
      <g strokeWidth="3" strokeLinecap="round" className="stroke-primary-foreground/20" fill="none">
        <path d="M80 136h22M178 136h22M80 158h18M182 158h18M80 180h20M180 180h20" />
      </g>
      <path
        d="M104 212v-48a36 36 0 0 1 72 0v48z"
        className="fill-[color-mix(in_oklab,var(--color-primary)_40%,black)]"
      />
      {/* Trái tim trên đầu hồi */}
      <path
        d="M140 104s-10-6.5-10-12.5a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 6-10 12.5-10 12.5z"
        className="fill-primary-foreground/85"
      />

      {/* Bé chó thò đầu ra cửa */}
      <path d="M117 168c-12 2-15 24-6 31 5-9 8-20 6-31z" className={dogEar} />
      <path d="M163 168c12 2 15 24 6 31-5-9-8-20-6-31z" className={dogEar} />
      <circle cx="140" cy="180" r="25" className={dogFill} />
      <circle cx="131" cy="175" r="3.5" className="fill-foreground/80" />
      <circle cx="149" cy="175" r="3.5" className="fill-foreground/80" />
      <circle cx="132.2" cy="173.8" r="1.1" className="fill-card" />
      <circle cx="150.2" cy="173.8" r="1.1" className="fill-card" />
      <ellipse cx="140" cy="185" rx="5.5" ry="4" className="fill-foreground/80" />
      <path d="M136 191q4 10 8 0z" className="fill-destructive/70" />
      <ellipse cx="124" cy="187" rx="5" ry="3" className="fill-destructive/30" />
      <ellipse cx="156" cy="187" rx="5" ry="3" className="fill-destructive/30" />
      {/* Hai chân trước tì lên ngưỡng cửa */}
      <ellipse cx="127" cy="209" rx="10" ry="6.5" className={dogFill} />
      <ellipse cx="153" cy="209" rx="10" ry="6.5" className={dogFill} />

      {/* Bé mèo ngồi bên phải, đuôi cong */}
      <path
        d="M284 204c22 0 28-24 13-32"
        fill="none"
        strokeWidth="9"
        strokeLinecap="round"
        className="stroke-[color-mix(in_oklab,var(--color-foreground)_70%,var(--color-card))]"
      />
      <ellipse cx="262" cy="190" rx="25" ry="25" className={catFill} />
      <path d="M246 140l-3-22 17 12zM278 140l3-22-17 12z" className={catFill} />
      <circle cx="262" cy="150" r="21" className={catFill} />
      <path d="M248 136l-1-10 7 6zM276 136l1-10-7 6z" className="fill-destructive/35" />
      <path
        d="M252 150q4 4 8 0M264 150q4 4 8 0"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="stroke-card"
      />
      <ellipse cx="249" cy="158" rx="4" ry="2.4" className="fill-destructive/40" />
      <ellipse cx="275" cy="158" rx="4" ry="2.4" className="fill-destructive/40" />
      <ellipse cx="254" cy="212" rx="7" ry="4" className={catFill} />
      <ellipse cx="270" cy="212" rx="7" ry="4" className={catFill} />

      {/* Bát ăn có tên bé còn trống */}
      <path d="M20 196h48l-6 16H26z" className="fill-destructive/55" />
      <rect x="16" y="190" width="56" height="8" rx="4" className="fill-destructive/70" />
      <g className="fill-[color-mix(in_oklab,var(--color-warning)_70%,var(--color-card))]">
        <circle cx="32" cy="188" r="4" />
        <circle cx="41" cy="186" r="4" />
        <circle cx="50" cy="188" r="4" />
        <circle cx="58" cy="189" r="3.5" />
      </g>

      {/* Trái tim bay phía trên, đập một nhịp khi hiện */}
      <g transform="translate(222 34)">
        <path
          className="fav-heart-beat fill-destructive [transform-box:fill-box] [transform-origin:center]"
          d="M16 28S0 17.5 0 8a8 8 0 0 1 16-3.5A8 8 0 0 1 32 8c0 9.5-16 20-16 20z"
        />
      </g>
      <path
        d="M58 70s-7-4.5-7-8.5a3.5 3.5 0 0 1 7-1.5 3.5 3.5 0 0 1 7 1.5c0 4-7 8.5-7 8.5z"
        className="fill-destructive/35"
      />
    </svg>
  );
}
