import type { CSSProperties, PointerEvent } from "react";

// Bốn khu vực cơ sở vật chất (nội dung giữ nguyên từ trang Về chúng tôi).
// Ảnh chụp thật từ Pexels (nguồn ghi ở public/petcare-images/webp/NGUON-ANH.txt).
// TODO: thay bằng ảnh chụp chính các phòng của PetCare khi có.
const facilities = [
  {
    title: "Phòng khám",
    text: "Hai phòng tách biệt cho chó và mèo, giảm căng thẳng cho bé nhát.",
    image: "/petcare-images/webp/csvc-09-phong-kham.webp",
    alt: "Bác sĩ thú y khám cho chú chó Becgie nằm trên bàn khám trong phòng khám sáng sủa",
    position: "object-[60%_50%]",
    layout: "sm:col-span-2 lg:col-span-2 lg:row-span-2",
  },
  {
    title: "Phòng xét nghiệm",
    text: "Máy huyết học, sinh hóa, siêu âm và X-quang kỹ thuật số.",
    image: "/petcare-images/webp/csvc-10-xet-nghiem.webp",
    alt: "Kỹ thuật viên đeo găng đặt ống mẫu vào máy ly tâm trong phòng xét nghiệm",
    position: "object-[50%_40%]",
    layout: "sm:col-span-2 lg:col-span-2",
  },
  {
    title: "Phòng mổ và hậu phẫu",
    text: "Có máy gây mê hô hấp và lồng hồi sức riêng.",
    image: "/petcare-images/webp/csvc-11-phong-mo.webp",
    alt: "Bác sĩ phẫu thuật mặc đồ bảo hộ làm thủ thuật cạnh màn hình theo dõi",
    position: "object-[65%_40%]",
    layout: "",
  },
  {
    title: "Khu spa và lưu trú",
    text: "Bồn tắm điều nhiệt, khu sấy tách biệt, lồng lưu trú có camera.",
    image: "/petcare-images/webp/csvc-12-spa-luu-tru.webp",
    alt: "Chú chó Poodle ngồi chờ cắt tỉa lông cạnh bồn tắm trong khu spa thú cưng",
    position: "object-[70%_50%]",
    layout: "",
  },
];

// Token "base": 300ms cubic-bezier(.3,0,.1,1)
const base = "duration-300 ease-[cubic-bezier(.3,0,.1,1)] motion-reduce:transition-none";

// Vệt sáng đi theo con trỏ trên từng thẻ: ghi vị trí chuột vào biến CSS, không gây render lại.
const trackPointer = (event: PointerEvent<HTMLElement>) => {
  const card = event.currentTarget;
  const rect = card.getBoundingClientRect();
  card.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
  card.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
};

export function FacilityBento() {
  return (
    <div>
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p
            data-reveal
            className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary"
          >
            Đi một vòng phòng khám
          </p>
          {/* Tiêu đề chính của khối: chữ lớn, "Vật Chất" tô màu chủ đạo, gạch chân bên dưới */}
          <h2
            data-reveal
            style={{ "--reveal-delay": "80ms" } as CSSProperties}
            className="mt-3 text-balance font-display text-4xl font-extrabold tracking-[-0.02em] sm:text-6xl"
          >
            Cơ Sở{" "}
            <span className="relative inline-block">
              <span className="text-gradient">Vật Chất</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 200 12"
                preserveAspectRatio="none"
                className="absolute -bottom-2 left-0 h-3 w-full text-primary"
              >
                <path
                  d="M2 8 Q 60 2 110 6 T 198 4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h2>
          <p
            data-reveal
            style={{ "--reveal-delay": "160ms" } as CSSProperties}
            className="mt-4 max-w-[65ch] text-[15px] leading-[1.65] text-muted-foreground md:text-base"
          >
            Bốn khu vực khép kín trong cùng một tầng, bé cưng không phải di chuyển ra ngoài giữa các
            bước điều trị.
          </p>
        </div>
        <p
          data-reveal
          style={{ "--reveal-delay": "240ms" } as CSSProperties}
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary"
        >
          <span className="size-2 rounded-full bg-primary" aria-hidden="true" />4 khu vực · 1 tầng
        </p>
      </div>

      {facilities.length === 0 ? (
        <p className="mt-10 text-muted-foreground">Thông tin cơ sở vật chất đang được cập nhật.</p>
      ) : (
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:h-[640px] lg:grid-cols-4 lg:grid-rows-2">
          {facilities.map((item, index) => (
            <li
              key={item.title}
              data-reveal
              style={{ "--reveal-delay": `${index * 80}ms` } as CSSProperties}
              className={`${item.layout} min-h-[300px]`}
            >
              <article
                onPointerMove={trackPointer}
                className={`group relative flex h-full flex-col justify-end overflow-hidden rounded-[28px] bg-surface-2 shadow-[0_24px_48px_-32px_rgb(0_0_0/0.5)] ring-1 ring-border/60 transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-[0_32px_56px_-28px_rgb(0_0_0/0.55)] hover:ring-primary/50 ${base}`}
              >
                <img
                  src={item.image}
                  alt={item.alt}
                  width={1600}
                  height={1067}
                  loading="lazy"
                  className={`absolute inset-0 h-full w-full object-cover ${item.position} transition-transform group-hover:scale-[1.04] motion-reduce:group-hover:scale-100 ${base}`}
                />
                {/* Vệt sáng theo con trỏ, chỉ hiện khi rê chuột */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100 ${base} bg-[radial-gradient(360px_circle_at_var(--spot-x,50%)_var(--spot-y,50%),rgb(255_255_255/0.16),transparent_60%)]`}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-linear-to-t from-black/85 from-10% via-black/35 via-45% to-transparent"
                />

                <div className="relative p-6 sm:p-7">
                  <span className="inline-flex size-9 items-center justify-center rounded-full bg-white/15 font-display text-sm font-bold text-white ring-1 ring-white/30 backdrop-blur-sm">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-3 font-display text-xl font-bold tracking-[-0.02em] text-white sm:text-2xl">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 max-w-[42ch] text-[15px] leading-[1.6] text-white/85">
                    {item.text}
                  </p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
