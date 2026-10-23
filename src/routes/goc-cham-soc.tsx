import { createFileRoute, Link } from "@tanstack/react-router";
import type { CSSProperties, PointerEvent } from "react";
import { BookOpen, Clock3, Newspaper, PawPrint, Pin, Stethoscope } from "lucide-react";
import { cn } from "@/FE/lib/utils";
import { usePosts } from "@/FE/lib/public-api";
import { formatApiDate } from "@/FE/lib/format";
import type { Post } from "@/FE/lib/api-types";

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

function CareCornerPage() {
  // API đã xếp bài ghim lên trước, chỉ trả bài đã đăng, đến giờ đăng và chưa hết hạn
  const { data, isLoading, isError, refetch } = usePosts();
  const posts = data ?? [];
  const [featured, ...rest] = posts;

  const authorCount = new Set(posts.map((p) => p.author_name).filter(Boolean)).size;
  const minutes = posts.map(readMinutes);
  const stats = [
    { icon: Newspaper, value: data ? String(posts.length) : "–", label: "bài viết" },
    { icon: Stethoscope, value: data ? String(authorCount) : "–", label: "người viết" },
    {
      icon: Clock3,
      value: minutes.length
        ? Math.min(...minutes) === Math.max(...minutes)
          ? String(minutes[0])
          : `${Math.min(...minutes)}–${Math.max(...minutes)}`
        : "–",
      label: "phút mỗi bài",
    },
  ];

  return (
    <div>
      {/* Băng đầu trang: nền xanh nhạt riêng, hoạ tiết vòng tròn và dấu chân mờ */}
      <section className="relative overflow-hidden border-b border-primary/15 bg-[color-mix(in_oklab,var(--color-primary)_13%,var(--color-background))] dark:bg-[color-mix(in_oklab,var(--color-primary)_8%,var(--color-background))]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-32 size-[420px] rounded-full border-[56px] border-primary/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 left-1/3 size-80 rounded-full bg-primary/15 blur-3xl"
        />
        <PawPrint
          aria-hidden="true"
          className="pointer-events-none absolute bottom-12 right-[10%] size-20 -rotate-12 text-primary/15"
        />
        <PawPrint
          aria-hidden="true"
          className="pointer-events-none absolute right-[34%] top-12 hidden size-10 rotate-12 text-primary/15 md:block"
        />

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pb-20 pt-14 sm:px-6 md:pt-20 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end lg:pb-24">
          <div>
            <p
              data-reveal
              className="inline-flex items-center gap-2 rounded-full bg-card/70 px-3 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary ring-1 ring-primary/20 backdrop-blur"
            >
              <BookOpen className="size-3.5" aria-hidden="true" />
              Bài viết từ PetCare
            </p>
            <h1
              data-reveal
              style={{ "--reveal-delay": "80ms" } as CSSProperties}
              className="mt-5 text-balance font-display text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl lg:text-6xl"
            >
              Góc{" "}
              <span className="relative inline-block">
                <span className="text-gradient">chăm sóc</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 200 12"
                  preserveAspectRatio="none"
                  className="absolute -bottom-2 left-0 h-3 w-full text-primary"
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
              className="mt-6 max-w-[58ch] text-[15px] leading-[1.65] text-muted-foreground md:text-base"
            >
              Chúng tôi viết lại những câu được hỏi nhiều nhất trong phòng khám, để bạn đọc trước
              khi bé cưng cần tới.
            </p>
          </div>

          {/* Ba con số tóm tắt, đều tính từ danh sách bài viết */}
          <dl className="grid grid-cols-3 gap-3">
            {stats.map((stat, index) => (
              <div
                key={stat.label}
                data-reveal
                style={{ "--reveal-delay": `${200 + index * 80}ms` } as CSSProperties}
                className="flex flex-col rounded-2xl bg-card/80 p-4 shadow-[0_16px_32px_-28px_rgb(0_0_0/0.5)] ring-1 ring-border backdrop-blur sm:p-5"
              >
                <stat.icon className="size-5 text-primary" aria-hidden="true" />
                {/* dt đứng trước dd cho đúng ngữ nghĩa, đảo thứ tự hiển thị bằng order */}
                <dt className="order-3 mt-0.5 text-xs text-muted-foreground sm:text-sm">
                  {stat.label}
                </dt>
                <dd className="order-2 mt-3 font-display text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pb-14 pt-10 sm:px-6 md:pb-[72px] lg:pb-24">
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
          <>
            <FeaturedCard post={featured} />
            {rest.length > 0 && (
              <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((post, index) => (
                  <li
                    key={post.id}
                    className="care-card-in"
                    style={{ animationDelay: `${(index + 1) * 70}ms` }}
                  >
                    <ArticleCard post={post} />
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-border bg-card p-10 text-center">
            <Newspaper className="size-8 text-primary" aria-hidden="true" />
            <p className="mt-3 font-semibold">Chưa có bài viết nào</p>
            <p className="mt-1 max-w-[48ch] text-sm text-muted-foreground">
              Chúng tôi đang chuẩn bị những bài viết đầu tiên về chăm sóc bé cưng. Bạn quay lại sau
              nhé.
            </p>
          </div>
        )}
      </div>
    </div>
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
      className={`care-card-in group relative isolate flex min-h-[400px] flex-col justify-end overflow-hidden rounded-[32px] shadow-[0_32px_64px_-40px_rgb(0_0_0/0.6)] ring-1 ring-border md:min-h-[460px] ${focusRing}`}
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
