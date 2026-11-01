import { createFileRoute } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { BookOpen, Newspaper } from "lucide-react";
import petCorgi from "@/FE/assets/pet-corgi.jpg";
import petCat from "@/FE/assets/pet-cat.jpg";
import petSpa from "@/FE/assets/pet-spa.jpg";
import petRabbit from "@/FE/assets/pet-rabbit.jpg";
import { cn } from "@/FE/lib/utils";
import { usePosts } from "@/FE/hooks/queries/use-public";
import { FeaturedCard, PostBlock } from "@/FE/components/customer/care-corner/post-cards";
import { layoutBlocks } from "@/FE/components/customer/care-corner/layout-blocks";

export const Route = createFileRoute("/goc-cham-soc")({
  head: () => ({
    meta: [
      { title: "Góc chăm sóc — PetCare Clinic" },
      {
        name: "description",
        content: "Những điều nên biết trước khi bé cưng cần tới phòng khám.",
      },
    ],
  }),
  component: CareCornerPage,
});

// Token "quick" 200ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// Dải ảnh đầu trang, xếp trái sang phải (màn nhỏ chỉ hiện hai ảnh đầu)
const HERO_TILES = [
  { src: petCorgi, alt: "Chú chó Corgi cười tươi", position: "object-[50%_30%]" },
  { src: petCat, alt: "Bé mèo lông xám mắt vàng", position: "object-[50%_30%]" },
  { src: petSpa, alt: "Chú chó lông xoăn đang tắm bồn bọt", position: "object-[50%_35%]" },
  { src: petRabbit, alt: "Bé thỏ và chuột hamster nằm trên khăn bông", position: "object-center" },
];

function CareCornerPage() {
  // API đã xếp bài ghim lên trước, chỉ trả bài đã đăng, đến giờ đăng và chưa hết hạn
  const { data, isLoading, isError, refetch } = usePosts();
  const posts = data ?? [];
  const [featured, ...rest] = posts;

  return (
    <div>
      {/* Đầu trang: dải ảnh ghép tràn viền phủ tối, tiêu đề chữ trắng căn giữa.
          Ghép nhiều ảnh nhỏ thay vì kéo một ảnh 768px tràn màn rộng (sẽ bị mờ) */}
      <section className="relative isolate overflow-hidden bg-[color-mix(in_oklab,var(--color-primary)_25%,black)]">
        <div className="absolute inset-0 -z-10 grid grid-cols-2 md:grid-cols-4">
          {HERO_TILES.map((tile, i) => (
            <img
              key={tile.src}
              src={tile.src}
              alt={tile.alt}
              width={768}
              height={512}
              style={{ animationDelay: `${i * 80}ms` }}
              className={cn(
                "about-hero-img size-full object-cover",
                tile.position,
                i > 1 && "hidden md:block",
              )}
            />
          ))}
        </div>
        {/* Lớp phủ: tối ở giữa (sau chữ), nhạt dần ra hai bên để vẫn thấy rõ các bé */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(60%_75%_at_50%_45%,rgb(0_0_0/0.72),rgb(0_0_0/0.35))]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-linear-to-t from-black/50 to-transparent"
        />
        <div className="mx-auto flex max-w-3xl flex-col items-center px-4 pb-36 pt-24 text-center sm:px-6 md:pb-52 md:pt-36">
          <p
            data-reveal
            className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-white ring-1 ring-white/25 backdrop-blur"
          >
            <BookOpen className="size-3.5" aria-hidden="true" />
            Bài viết từ PetCare
          </p>
          <h1
            data-reveal
            style={{ "--reveal-delay": "80ms" } as CSSProperties}
            className="mt-6 text-balance font-display text-5xl font-extrabold tracking-[-0.02em] text-white sm:text-6xl lg:text-7xl"
          >
            Góc{" "}
            <span className="relative inline-block text-[color-mix(in_oklab,var(--color-primary)_45%,white)]">
              chăm sóc
              <svg
                aria-hidden="true"
                viewBox="0 0 200 12"
                preserveAspectRatio="none"
                className="absolute -bottom-2 left-0 h-3 w-full"
              >
                <path
                  className="draw-line"
                  d="M2 8 Q 60 2 110 6 T 198 4"
                  pathLength={1}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>
          <p
            data-reveal
            style={{ "--reveal-delay": "160ms" } as CSSProperties}
            className="mt-6 max-w-[58ch] text-base leading-[1.65] text-white/85 md:text-lg"
          >
            Chúng tôi viết lại những câu được hỏi nhiều nhất trong phòng khám, để bạn đọc trước khi
            bé cưng cần tới.
          </p>
        </div>
      </section>

      {/* Phần bài viết là tấm nền bo góc trồi lên đè mép ảnh */}
      <div className="relative -mt-20 rounded-t-[40px] bg-background md:-mt-24 md:rounded-t-[56px]">
        <div className="mx-auto max-w-7xl px-4 pb-14 pt-12 sm:px-6 md:pb-[72px] md:pt-16 lg:pb-24">
          {isLoading ? (
            <p className="py-12 text-center text-sm text-muted-foreground" role="status">
              Đang tải bài viết…
            </p>
          ) : isError ? (
            <div
              className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border bg-card p-10 text-center"
              role="alert"
            >
              <p className="text-sm text-muted-foreground">
                Chưa tải được bài viết. Bạn kiểm tra kết nối rồi thử lại nhé.
              </p>
              <button
                type="button"
                onClick={() => void refetch()}
                className={`inline-flex min-h-11 items-center rounded-xl border border-border bg-background px-4 text-sm font-semibold transition-colors hover:bg-secondary ${quick} ${focusRing}`}
              >
                Thử lại
              </button>
            </div>
          ) : featured ? (
            <div className="space-y-10 md:space-y-14">
              <div data-reveal>
                <FeaturedCard post={featured} />
              </div>
              {layoutBlocks(rest).map((block, b) => (
                <PostBlock key={b} block={block} index={b} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center rounded-3xl border border-dashed border-border bg-card p-10 text-center">
              <Newspaper className="size-8 text-primary" aria-hidden="true" />
              <p className="mt-3 font-semibold">Chưa có bài viết nào</p>
              <p className="mt-1 max-w-[48ch] text-sm text-muted-foreground">
                Chúng tôi đang chuẩn bị những bài viết đầu tiên về chăm sóc bé cưng. Bạn quay lại
                sau nhé.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
