import { CalendarClock, Lightbulb, ListChecks, Megaphone, Phone, Pin } from "lucide-react";
import type { CSSProperties } from "react";
import { useHome } from "@/FE/hooks/queries/use-public";
import { formatApiDate } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import type { Post } from "@/FE/types";
import type { PostBlock } from "@/FE/components/customer/post-detail/parse-post";
import { PostBody } from "@/FE/components/customer/post-detail/post-body";
import { DetailNav } from "@/FE/components/detail-nav";
import {
  PostMeta,
  eyebrow,
  focusRing,
  quick,
} from "@/FE/components/customer/post-detail/post-parts";

export type PostLayoutProps = { post: Post; blocks: PostBlock[]; minutes: number };

const delay = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as CSSProperties;

function PinnedBadge({ post, className }: { post: Post; className?: string }) {
  if (!post.is_pinned) return null;
  return (
    <p
      className={cn(
        `inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-primary ${eyebrow}`,
        className,
      )}
    >
      <Pin className="size-3.5" aria-hidden="true" /> Bài ghim
    </p>
  );
}

function HeroImage({ post, className }: { post: Post; className?: string }) {
  if (!post.image_url) return null;
  return (
    <img
      src={post.image_url}
      alt={`Ảnh minh hoạ bài viết: ${post.title}`}
      width={1200}
      height={800}
      className={cn("w-full object-cover", className)}
    />
  );
}

/* ---------------- Bản tin: thông báo của phòng khám ---------------- */

export function NoticeLayout({ post, blocks, minutes }: PostLayoutProps) {
  const { data: home } = useHome();
  const hotline = home?.contents?.hotline?.body?.trim() ?? "";
  const [year = "", month = "", day = ""] = post.publish_at.slice(0, 10).split("-");

  return (
    <div className="mx-auto max-w-[1180px] px-4 pt-8 sm:px-6 md:pt-10 lg:px-8">
      <DetailNav
        fallback="/goc-cham-soc"
        crumbs={[{ label: "Góc chăm sóc", to: "/goc-cham-soc" }, { label: post.title }]}
      />

      <article className="mt-6 overflow-hidden rounded-[32px] border border-border bg-card shadow-[0_24px_48px_-36px_rgb(0_0_0/0.5)]">
        {/* Dải đầu bản tin */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-border bg-primary/8 px-6 py-4 md:px-10">
          <p className={`inline-flex items-center gap-2 text-primary ${eyebrow}`}>
            <Megaphone className="size-4" aria-hidden="true" />
            Thông báo từ phòng khám
          </p>
          {post.expire_at && (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-warning/15 px-3 py-1 text-xs font-semibold text-warning">
              <CalendarClock className="size-3.5" aria-hidden="true" />
              Áp dụng đến {formatApiDate(post.expire_at)}
            </p>
          )}
        </div>

        <div className="grid md:grid-cols-[minmax(0,1fr)_300px]">
          <div className="p-6 md:p-10">
            <PinnedBadge post={post} className="mb-4" />
            <h1 className="text-balance font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
              {post.title}
            </h1>
            {post.summary && (
              <p className="mt-4 max-w-[60ch] text-[17px] leading-[1.65] text-muted-foreground">
                {post.summary}
              </p>
            )}
            <PostMeta post={post} minutes={minutes} className="mt-5" />
            <div className="mt-8 max-w-[880px] border-t border-border pt-8">
              <PostBody blocks={blocks} />
            </div>
          </div>

          {/* Cột bên: ảnh, ngày đăng dạng tờ lịch, hotline */}
          <aside className="flex flex-col gap-4 border-t border-border bg-surface-2/50 p-6 md:border-l md:border-t-0">
            <HeroImage post={post} className="aspect-[4/3] rounded-2xl" />
            <div
              data-reveal
              className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4"
            >
              <div className="flex w-16 shrink-0 flex-col overflow-hidden rounded-xl border border-border text-center">
                <span className="bg-primary py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-primary-foreground">
                  Th{Number(month)}
                </span>
                <span className="py-1 font-display text-2xl font-extrabold">{day}</span>
              </div>
              <div className="text-sm">
                <p className="text-muted-foreground">Đăng ngày</p>
                <p className="font-semibold">
                  {day}/{month}/{year}
                </p>
              </div>
            </div>
            {hotline && (
              <div
                data-reveal
                style={delay(80)}
                className="rounded-2xl bg-primary p-5 text-primary-foreground"
              >
                <p className="font-display text-lg font-bold">Cần hỗ trợ gấp?</p>
                <p className="mt-1 text-sm opacity-85">
                  Gọi hotline, chúng tôi hướng dẫn bạn ngay.
                </p>
                <a
                  href={`tel:${hotline.replace(/[^\d+]/g, "")}`}
                  className={`mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-background/95 px-4 text-sm font-bold text-primary transition-colors hover:bg-background ${quick} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background focus-visible:ring-offset-2 focus-visible:ring-offset-primary`}
                >
                  <Phone className="size-4" aria-hidden="true" />
                  {hotline}
                </a>
              </div>
            )}
          </aside>
        </div>
      </article>
    </div>
  );
}

/* ---------------- Tạp chí: ảnh lớn có tiêu đề đè lên ---------------- */

export function MagazineLayout({ post, blocks, minutes }: PostLayoutProps) {
  return (
    <article className="mx-auto max-w-[1180px] px-4 pt-8 sm:px-6 md:pt-10 lg:px-8">
      <DetailNav
        fallback="/goc-cham-soc"
        crumbs={[{ label: "Góc chăm sóc", to: "/goc-cham-soc" }, { label: post.title }]}
      />

      <header
        className={cn(
          "relative isolate mt-6 flex min-h-[420px] flex-col justify-end overflow-hidden rounded-[32px] p-6 md:min-h-[520px] md:p-12",
          "bg-[color-mix(in_oklab,var(--color-primary)_30%,black)]",
        )}
      >
        <HeroImage post={post} className="absolute inset-0 -z-10 h-full" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/40 to-black/5"
        />
        <PinnedBadge post={post} className="mb-4 self-start bg-white/15 text-white" />
        <p className={`text-white/80 ${eyebrow}`}>Góc chăm sóc</p>
        <h1 className="mt-3 max-w-[22ch] text-balance font-display text-3xl font-extrabold tracking-[-0.02em] text-white sm:text-5xl">
          {post.title}
        </h1>
        <PostMeta post={post} minutes={minutes} className="mt-5 text-white/80" />
      </header>

      <div className="mx-auto mt-12 max-w-[880px]">
        {post.summary && (
          <blockquote className="mb-10 border-l-4 border-primary pl-5 font-display text-xl font-semibold leading-[1.5] tracking-[-0.01em] md:text-2xl">
            {post.summary}
          </blockquote>
        )}
        <PostBody blocks={blocks} variant="dropcap" />
      </div>
    </article>
  );
}

/* ---------------- Hai cột: tiêu đề cạnh ảnh, mục lục bên trái ---------------- */

export function SplitLayout({ post, blocks, minutes }: PostLayoutProps) {
  const headings = blocks.filter(
    (b): b is Extract<PostBlock, { type: "heading" }> => b.type === "heading",
  );

  return (
    <article className="mx-auto max-w-[1180px] px-4 pt-8 sm:px-6 md:pt-10 lg:px-8">
      <DetailNav
        fallback="/goc-cham-soc"
        crumbs={[{ label: "Góc chăm sóc", to: "/goc-cham-soc" }, { label: post.title }]}
      />

      <header className="mt-8 grid items-center gap-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <PinnedBadge post={post} className="mb-4" />
          <p className={`text-primary ${eyebrow}`}>Góc chăm sóc</p>
          <h1 className="mt-3 text-balance font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-5xl">
            {post.title}
          </h1>
          {post.summary && (
            <p className="mt-5 max-w-[55ch] text-[17px] leading-[1.65] text-muted-foreground">
              {post.summary}
            </p>
          )}
          <PostMeta post={post} minutes={minutes} className="mt-6" />
        </div>
        {post.image_url && (
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute inset-0 translate-x-3 translate-y-3 rounded-[32px] bg-primary/15"
            />
            <HeroImage post={post} className="relative aspect-[4/3] rounded-[32px]" />
          </div>
        )}
      </header>

      <div className="mt-14 grid gap-10 border-t border-border pt-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
        <aside className="hidden lg:block">
          <div className="sticky top-28">
            {headings.length >= 2 ? (
              <nav aria-label="Mục lục bài viết">
                <p className={`text-muted-foreground ${eyebrow}`}>Trong bài này</p>
                <ol className="mt-3 space-y-1 border-l border-border">
                  {headings.map((h) => (
                    <li key={h.id}>
                      <a
                        href={`#${h.id}`}
                        className={`-ml-px flex min-h-11 items-center border-l-2 border-transparent pl-4 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground ${quick} ${focusRing}`}
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            ) : (
              <div className="rounded-2xl bg-surface-2 p-5 text-sm">
                <p className={`text-muted-foreground ${eyebrow}`}>Đọc nhanh</p>
                <p className="mt-2 font-display text-3xl font-extrabold">{minutes} phút</p>
                <p className="mt-1 text-muted-foreground">để đọc hết bài này</p>
              </div>
            )}
          </div>
        </aside>
        <div className="max-w-[880px]">
          <PostBody blocks={blocks} />
        </div>
      </div>
    </article>
  );
}

/* ---------------- Hướng dẫn: điểm chính + thẻ từng bước ---------------- */

export function StepsLayout({ post, blocks, minutes }: PostLayoutProps) {
  return (
    <article className="mx-auto max-w-[1180px] px-4 pt-8 sm:px-6 md:pt-10 lg:px-8">
      <DetailNav
        fallback="/goc-cham-soc"
        crumbs={[{ label: "Góc chăm sóc", to: "/goc-cham-soc" }, { label: post.title }]}
      />

      <header className="mt-8 flex flex-col items-center text-center">
        <PinnedBadge post={post} className="mb-4" />
        <p
          className={`inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-primary ${eyebrow}`}
        >
          <ListChecks className="size-3.5" aria-hidden="true" />
          Hướng dẫn chăm sóc
        </p>
        <h1 className="mt-5 max-w-[24ch] text-balance font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-5xl">
          {post.title}
        </h1>
        <PostMeta post={post} minutes={minutes} className="mt-5 justify-center" />
      </header>

      <HeroImage post={post} className="mt-10 aspect-[16/9] rounded-[32px] md:aspect-[21/9]" />

      <div className="mx-auto mt-10 max-w-[880px]">
        {post.summary && (
          <div className="mb-10 flex gap-4 rounded-3xl border border-primary/25 bg-primary/8 p-5 md:p-6">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Lightbulb className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className={`text-primary ${eyebrow}`}>Điểm chính</p>
              <p className="mt-1.5 leading-[1.65]">{post.summary}</p>
            </div>
          </div>
        )}
        <PostBody blocks={blocks} variant="steps" />
      </div>
    </article>
  );
}
