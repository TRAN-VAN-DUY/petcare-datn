import { createFileRoute, Link } from "@tanstack/react-router";
import { Newspaper } from "lucide-react";
import { useMemo } from "react";
import { usePost } from "@/FE/hooks/queries/use-public";
import { ApiError } from "@/FE/lib/errors";
import {
  parsePost,
  pickLayout,
  readingMinutes,
  type PostLayoutKind,
} from "@/FE/components/customer/post-detail/parse-post";
import {
  MagazineLayout,
  NoticeLayout,
  SplitLayout,
  StepsLayout,
  type PostLayoutProps,
} from "@/FE/components/customer/post-detail/post-layouts";
import { PostMore } from "@/FE/components/customer/post-detail/post-more";
import { focusRing, quick } from "@/FE/components/customer/post-detail/post-parts";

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

// Mỗi bài một bố cục (xem pickLayout): Bản tin cho thông báo, còn lại xoay vòng Tạp chí / Hai cột / Hướng dẫn
const LAYOUTS: Record<PostLayoutKind, (props: PostLayoutProps) => React.JSX.Element> = {
  notice: NoticeLayout,
  magazine: MagazineLayout,
  split: SplitLayout,
  steps: StepsLayout,
};

function PostDetailPage() {
  const { postId } = Route.useParams();
  const { data: post, isLoading, isError, error, refetch } = usePost(postId);
  const blocks = useMemo(() => (post ? parsePost(post.content) : []), [post]);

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

  const Layout = LAYOUTS[pickLayout(post)];
  return (
    <>
      <Layout post={post} blocks={blocks} minutes={readingMinutes(post.content)} />
      <PostMore post={post} />
    </>
  );
}
