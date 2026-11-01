import { createFileRoute, Link } from "@tanstack/react-router";
import type { CSSProperties, PointerEvent } from "react";
import { BookOpen, Clock3, Newspaper, Pin } from "lucide-react";
import petCorgi from "@/FE/assets/pet-corgi.jpg";
import petCat from "@/FE/assets/pet-cat.jpg";
import petSpa from "@/FE/assets/pet-spa.jpg";
import petRabbit from "@/FE/assets/pet-rabbit.jpg";
import { cn } from "@/FE/lib/utils";
import { usePosts } from "@/FE/hooks/queries/use-public";
import { formatApiDate } from "@/FE/lib/format";
import type { Post } from "@/FE/types";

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

// Token "quick" 200ms và "base" 300ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const base = "duration-300 ease-[cubic-bezier(.3,0,.1,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Thời gian đọc ước tính từ số chữ của bài (khoảng 200 chữ mỗi phút) */
function readMinutes(post: Pick<Post, "content">) {
  const words = post.content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

// Chữ cái đầu của tên tác giả làm ảnh đại diện: "BS. Nguyễn Minh Anh" -> "A"
const initial = (author: string) => author.trim().split(/\s+/).at(-1)?.[0] ?? "P";

// Vệt sáng theo con trỏ trên thẻ: ghi vị trí chuột vào biến CSS, không render lại
const trackPointer = (event: PointerEvent<HTMLElement>) => {
  const card = event.currentTarget;
  const rect = card.getBoundingClientRect();
  card.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
  card.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
};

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

/* ---------- Bố cục xen kẽ ---------- */

type Block = { kind: "bento" | "trio" | "wide" | "compact"; posts: Post[] };

// Các bài sau bài nổi bật lần lượt rơi vào 4 kiểu khối, lặp lại theo vòng
const PATTERN: { kind: Block["kind"]; size: number }[] = [
  { kind: "bento", size: 3 },
  { kind: "trio", size: 3 },
  { kind: "wide", size: 1 },
  { kind: "compact", size: 4 },
];

function layoutBlocks(posts: Post[]): Block[] {
  const blocks: Block[] = [];
  let i = 0;
  let p = 0;
  while (i < posts.length) {
    const step = PATTERN[p % PATTERN.length]!;
    const chunk = posts.slice(i, i + step.size);
    // Khối lớn chỉ còn một bài thì đổi sang thẻ ngang cho khỏi trống
    const kind = step.kind === "bento" && chunk.length === 1 ? "wide" : step.kind;
    blocks.push({ kind, posts: chunk });
    i += chunk.length;
    p += 1;
  }
  return blocks;
}

/** Thẻ hiện dần khi cuộn tới, lần lượt theo thứ tự trong khối (hook useScrollReveal ở __root) */
const reveal = (order: number) => ({
  "data-reveal": "",
  style: { "--reveal-delay": `${Math.min(order, 5) * 80}ms` } as CSSProperties,
});

function PostBlock({ block, index }: { block: Block; index: number }) {
  const [first, ...others] = block.posts;
  if (!first) return null;

  if (block.kind === "bento") {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div {...reveal(0)}>
          <OverlayCard post={first} />
        </div>
        <div className="grid gap-6">
          {others.map((post, i) => (
            <div key={post.id} {...reveal(i + 1)}>
              <HorizontalCard post={post} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (block.kind === "wide") {
    return (
      <div {...reveal(0)}>
        <HorizontalCard post={first} wide flip={index % 2 === 1} />
      </div>
    );
  }

  if (block.kind === "compact") {
    return (
      <section aria-labelledby={`doc-them-${index}`}>
        <h2
          id={`doc-them-${index}`}
          className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary"
        >
          Đọc thêm
        </h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2">
          {block.posts.map((post, i) => (
            <li key={post.id} {...reveal(i)}>
              <CompactCard post={post} />
            </li>
          ))}
        </ol>
      </section>
    );
  }

  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {block.posts.map((post, i) => (
        <li key={post.id} {...reveal(i)}>
          <ArticleCard post={post} />
        </li>
      ))}
    </ul>
  );
}

function PostImage({ post, className }: { post: Post; className: string }) {
  return post.image_url ? (
    <img
      src={post.image_url}
      alt={`Ảnh minh hoạ bài viết: ${post.title}`}
      width={1200}
      height={800}
      loading="lazy"
      className={cn(
        `object-cover transition-transform group-hover:scale-[1.05] motion-reduce:group-hover:scale-100 ${base}`,
        className,
      )}
    />
  ) : (
    <CoverFallback className={className} />
  );
}

// Thẻ to trong khối lớn: ảnh phủ kín, chữ trắng trên lớp phủ tối
function OverlayCard({ post }: { post: Post }) {
  return (
    <Link
      to="/goc-cham-soc/$postId"
      params={{ postId: String(post.id) }}
      onPointerMove={trackPointer}
      className={`group relative isolate flex h-full min-h-[360px] flex-col justify-end overflow-hidden rounded-3xl shadow-[0_24px_56px_-36px_rgb(0_0_0/0.6)] ring-1 ring-border lg:min-h-[480px] ${focusRing}`}
    >
      <PostImage post={post} className="absolute inset-0 -z-10 size-full" />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/35 via-50% to-transparent"
      />
      <article className="p-6 sm:p-8">
        <h3 className="text-balance font-display text-2xl font-extrabold tracking-[-0.02em] text-white sm:text-3xl">
          {post.title}
        </h3>
        {post.summary && (
          <p className="mt-2 line-clamp-2 max-w-[56ch] text-[15px] leading-[1.65] text-white/85">
            {post.summary}
          </p>
        )}
        <div className="mt-5 max-w-md">
          <AuthorLine post={post} light />
        </div>
      </article>
    </Link>
  );
}

// Thẻ ngang: ảnh một bên, chữ một bên. Bản rộng (wide) trải hết bề ngang, có thể đảo bên ảnh.
function HorizontalCard({ post, wide, flip }: { post: Post; wide?: boolean; flip?: boolean }) {
  return (
    <Link
      to="/goc-cham-soc/$postId"
      params={{ postId: String(post.id) }}
      className={cn(
        `group relative grid h-full overflow-hidden rounded-3xl bg-card shadow-[0_16px_40px_-32px_rgb(0_0_0/0.5)] ring-1 ring-border transition-[box-shadow] hover:shadow-[0_28px_56px_-32px_rgb(0_0_0/0.55)] hover:ring-primary/40 ${base} ${focusRing}`,
        wide
          ? "md:h-[400px] md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
          : "grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
      )}
    >
      <div className={cn("relative overflow-hidden", wide && flip && "md:order-2")}>
        <PostImage
          post={post}
          className={cn(
            "size-full",
            wide ? "aspect-[16/10] md:aspect-auto md:h-full" : "min-h-[180px]",
          )}
        />
      </div>
      <article className={cn("flex flex-col", wide ? "p-6 sm:p-10 md:justify-center" : "p-5")}>
        <h3
          className={cn(
            `text-balance font-display font-bold tracking-[-0.01em] transition-colors group-hover:text-primary ${quick}`,
            wide ? "text-2xl sm:text-3xl" : "line-clamp-3 text-base sm:text-lg",
          )}
        >
          {post.title}
        </h3>
        {post.summary && (
          <p
            className={cn(
              "mt-2 text-sm leading-[1.65] text-muted-foreground",
              wide ? "max-w-[56ch] md:text-base" : "hidden line-clamp-2 sm:block",
            )}
          >
            {post.summary}
          </p>
        )}
        <div className={cn("mt-auto pt-4", wide && "md:mt-8")}>
          <AuthorLine post={post} />
        </div>
      </article>
    </Link>
  );
}

// Dòng gọn trong danh sách "Đọc thêm": ảnh nhỏ, tiêu đề và ngày đăng
function CompactCard({ post }: { post: Post }) {
  return (
    <Link
      to="/goc-cham-soc/$postId"
      params={{ postId: String(post.id) }}
      className={`group flex min-h-11 items-center gap-4 rounded-2xl bg-card p-3 ring-1 ring-border transition-colors hover:ring-primary/40 ${quick} ${focusRing}`}
    >
      <div className="size-20 shrink-0 overflow-hidden rounded-xl">
        <PostImage post={post} className="size-full" />
      </div>
      <div className="min-w-0">
        <h3
          className={`line-clamp-2 font-display font-bold tracking-[-0.01em] transition-colors group-hover:text-primary ${quick}`}
        >
          {post.title}
        </h3>
        <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          {formatApiDate(post.publish_at)}
          <span aria-hidden="true">·</span>
          <Clock3 className="size-3.5" aria-hidden="true" />
          {readMinutes(post)} phút đọc
        </p>
      </div>
    </Link>
  );
}

function AuthorLine({ post, light = false }: { post: Post; light?: boolean }) {
  const author = post.author_name || "PetCare Clinic";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
      <span className="inline-flex items-center gap-2">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-8 items-center justify-center rounded-full font-display text-sm font-bold",
            light ? "bg-white/20 text-white ring-1 ring-white/30" : "bg-primary/12 text-primary",
          )}
        >
          {initial(author)}
        </span>
        <span className={cn("font-medium", light ? "text-white" : "text-foreground")}>
          {author}
        </span>
      </span>
      <span
        className={cn(
          "inline-flex items-center gap-2",
          light ? "text-white/80" : "text-muted-foreground",
        )}
      >
        <span>{formatApiDate(post.publish_at)}</span>
        <span aria-hidden="true">·</span>
        <Clock3 className="size-3.5" aria-hidden="true" />
        {readMinutes(post)} phút đọc
      </span>
    </div>
  );
}

function CoverFallback({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "grid place-items-center bg-[color-mix(in_oklab,var(--color-primary)_14%,var(--color-card))] text-primary/40",
        className,
      )}
    >
      <Newspaper className="size-12" />
    </div>
  );
}

// Bài nổi bật: ảnh lớn, chữ trắng nằm trên lớp phủ tối phía dưới ảnh
function FeaturedCard({ post }: { post: Post }) {
  return (
    <Link
      to="/goc-cham-soc/$postId"
      params={{ postId: String(post.id) }}
      onPointerMove={trackPointer}
      className={`group relative isolate flex min-h-[400px] flex-col justify-end overflow-hidden rounded-[32px] shadow-[0_32px_64px_-40px_rgb(0_0_0/0.6)] ring-1 ring-border md:min-h-[460px] ${focusRing}`}
    >
      {post.image_url ? (
        <img
          src={post.image_url}
          alt={`Ảnh minh hoạ bài viết: ${post.title}`}
          width={1200}
          height={800}
          loading="lazy"
          className={`absolute inset-0 -z-10 size-full object-cover transition-transform group-hover:scale-[1.03] motion-reduce:group-hover:scale-100 ${base}`}
        />
      ) : (
        <CoverFallback className="absolute inset-0 -z-10" />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/40 via-45% to-transparent"
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100 ${base} bg-[radial-gradient(420px_circle_at_var(--spot-x,50%)_var(--spot-y,50%),rgb(255_255_255/0.14),transparent_60%)]`}
      />

      <article className="max-w-3xl p-6 sm:p-10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            {post.is_pinned ? <Pin className="size-3" aria-hidden="true" /> : null}
            {post.is_pinned ? "Bài ghim" : "Bài mới nhất"}
          </span>
        </div>
        <h2 className="mt-4 text-balance font-display text-2xl font-extrabold tracking-[-0.02em] text-white sm:text-4xl">
          {post.title}
        </h2>
        {post.summary && (
          <p className="mt-3 max-w-[60ch] text-[15px] leading-[1.65] text-white/85 md:text-base">
            {post.summary}
          </p>
        )}
        <div className="mt-6 max-w-md">
          <AuthorLine post={post} light />
        </div>
      </article>
    </Link>
  );
}

function ArticleCard({ post }: { post: Post }) {
  return (
    <Link
      to="/goc-cham-soc/$postId"
      params={{ postId: String(post.id) }}
      onPointerMove={trackPointer}
      className={`group relative flex h-full flex-col overflow-hidden rounded-3xl bg-card shadow-[0_16px_40px_-32px_rgb(0_0_0/0.5)] ring-1 ring-border transition-[transform,box-shadow] hover:-translate-y-1.5 hover:shadow-[0_28px_56px_-32px_rgb(0_0_0/0.55)] hover:ring-primary/40 motion-reduce:hover:translate-y-0 ${base} ${focusRing}`}
    >
      <div className="relative overflow-hidden">
        {post.image_url ? (
          <img
            src={post.image_url}
            alt={`Ảnh minh hoạ bài viết: ${post.title}`}
            width={1200}
            height={800}
            loading="lazy"
            className={`aspect-[3/2] w-full object-cover transition-transform group-hover:scale-[1.06] motion-reduce:group-hover:scale-100 ${base}`}
          />
        ) : (
          <CoverFallback className="aspect-[3/2] w-full" />
        )}
        {post.is_pinned ? (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-primary shadow-sm backdrop-blur">
            <Pin className="size-3" aria-hidden="true" /> Bài ghim
          </span>
        ) : null}
      </div>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100 ${base} bg-[radial-gradient(320px_circle_at_var(--spot-x,50%)_var(--spot-y,50%),color-mix(in_oklab,var(--color-primary)_10%,transparent),transparent_65%)]`}
      />
      <article className="relative flex flex-1 flex-col p-6">
        <h3
          className={`text-balance font-display text-lg font-bold tracking-[-0.01em] transition-colors group-hover:text-primary ${quick}`}
        >
          {post.title}
        </h3>
        {post.summary && (
          <p className="mb-5 mt-2 line-clamp-3 text-sm leading-[1.65] text-muted-foreground">
            {post.summary}
          </p>
        )}
        <div className="mt-auto border-t border-border pt-4">
          <AuthorLine post={post} />
        </div>
      </article>
    </Link>
  );
}
