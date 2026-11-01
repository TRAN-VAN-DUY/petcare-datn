import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Megaphone, X } from "lucide-react";
import { usePosts } from "@/FE/hooks/queries/use-public";

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const DISMISS_KEY = "petcare-dismissed-announcement";

/**
 * Thanh thông báo đầu trang: bài viết Admin ghim (GET /posts?pinned=1, isPinned = true).
 * Không có bài ghim thì không hiện gì. Bạn đóng thanh thì bài đó không hiện lại trên máy này.
 */
export function AnnouncementBar() {
  const { data } = usePosts({ pinned: true });
  const post = data?.[0];
  const [dismissed, setDismissed] = useState<string | null>(null);

  // Đọc sau khi mount để HTML máy chủ và máy khách khớp nhau
  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(DISMISS_KEY));
    } catch {
      // trình duyệt chặn lưu trữ thì vẫn hiện thanh
    }
  }, []);

  if (!post || dismissed === String(post.id)) return null;

  const dismiss = () => {
    setDismissed(String(post.id));
    try {
      window.localStorage.setItem(DISMISS_KEY, String(post.id));
    } catch {
      // bỏ qua
    }
  };

  return (
    <div
      role="region"
      aria-label="Thông báo"
      className="relative z-50 bg-primary text-primary-foreground"
    >
      <div className="mx-auto flex max-w-[1180px] items-center gap-2 px-4 sm:px-6 lg:px-8">
        <Megaphone className="size-4 shrink-0" aria-hidden="true" />
        <Link
          to="/goc-cham-soc/$postId"
          params={{ postId: String(post.id) }}
          className={`group flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground`}
        >
          <span className="truncate">{post.title}</span>
          <span className="hidden shrink-0 items-center gap-1 underline-offset-4 group-hover:underline sm:inline-flex">
            Xem chi tiết
            <ArrowRight
              className={`size-4 transition-transform group-hover:translate-x-1 ${quick}`}
              aria-hidden="true"
            />
          </span>
        </Link>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Đóng thông báo"
          className={`-mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-primary-foreground/15 ${quick} ${focusRing}`}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
