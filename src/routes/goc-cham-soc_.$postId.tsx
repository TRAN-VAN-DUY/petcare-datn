import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Clock3, Newspaper, Pin } from "lucide-react";
import { usePost } from "@/FE/hooks/queries/use-public";
import { ApiError } from "@/FE/lib/errors";
import { formatApiDate } from "@/FE/lib/format";

// Route không lồng trong /goc-cham-soc (dấu _ ở tên file) nên trang danh sách không cần <Outlet />
export const Route = createFileRoute("/goc-cham-soc_/$postId")({
  head: () => ({
    meta: [
      { title: "Bài viết — Góc chăm sóc PetCare Clinic" },
      { name: "description", content: "Bài viết chăm sóc bé cưng từ PetCare Clinic." },
    ],
  }),
  component: PostDetailPage,
});

const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function BackLink() {
  return (
    <Link
      to="/goc-cham-soc"
      className={`-ml-4 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground ${quick} ${focusRing}`}
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Góc chăm sóc
    </Link>
  );
}

function PostDetailPage() {
  const { postId } = Route.useParams();
  const { data: post, isLoading, isError, error, refetch } = usePost(postId);

  if (isLoading) {
    return (
      <div
        className="mx-auto max-w-[760px] px-4 py-24 text-center text-sm text-muted-foreground"
        role="status"
      >
        Đang tải bài viết…
      </div>
    );
  }

  if (isError || !post) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="mx-auto flex max-w-[760px] flex-col items-center px-4 py-24 text-center">
        <Newspaper className="size-8 text-primary" aria-hidden="true" />
        <h1 className="mt-4 text-balance font-display text-2xl font-bold tracking-[-0.02em]">
          {notFound ? "Không tìm thấy bài viết" : "Chưa tải được bài viết"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {notFound
            ? "Bài viết có thể đã được gỡ hoặc hết hạn hiển thị."
            : "Bạn kiểm tra kết nối rồi thử lại nhé."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {!notFound && (
            <button
              type="button"
              onClick={() => void refetch()}
              className={`inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 ${quick} ${focusRing}`}
            >
              Thử lại
            </button>
          )}
          <Link
            to="/goc-cham-soc"
            className={`inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold transition-colors hover:bg-secondary ${quick} ${focusRing}`}
          >
            Xem bài viết khác
          </Link>
        </div>
      </div>
    );
  }

  const words = post.content.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));
  // Nội dung là văn bản thường; dòng trống tách đoạn
  const paragraphs = post.content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="mx-auto max-w-[760px] px-4 pb-14 pt-8 sm:px-6 md:pb-[72px] md:pt-10 lg:pb-24">
      <BackLink />

      <header className="mt-6">
        {post.is_pinned ? (
          <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">
            <Pin className="size-3.5" aria-hidden="true" /> Bài ghim
          </p>
        ) : null}
        <h1 className="mt-4 text-balance font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-5xl">
          {post.title}
        </h1>
        {post.summary && (
          <p className="mt-4 text-[17px] leading-[1.65] text-muted-foreground">{post.summary}</p>
        )}
        <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">
            {post.author_name || "PetCare Clinic"}
          </span>
          <span aria-hidden="true">·</span>
          <time dateTime={post.publish_at.replace(" ", "T")}>{formatApiDate(post.publish_at)}</time>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Clock3 className="size-3.5" aria-hidden="true" />
            {minutes} phút đọc
          </span>
        </p>
      </header>

      {post.image_url && (
        <img
          src={post.image_url}
          alt={`Ảnh minh hoạ bài viết: ${post.title}`}
          width={1200}
          height={800}
          className="mt-8 aspect-[3/2] w-full rounded-[32px] object-cover"
        />
      )}

      <div className="mt-8 max-w-[65ch] space-y-4 text-[15px] leading-[1.65] md:text-base">
        {paragraphs.length === 0 ? (
          <p className="text-muted-foreground">Bài viết chưa có nội dung.</p>
        ) : (
          paragraphs.map((p, i) => (
            <p key={i} className="whitespace-pre-line">
              {p}
            </p>
          ))
        )}
      </div>

      <div className="mt-12 border-t border-border pt-6">
        <BackLink />
      </div>
    </article>
  );
}
