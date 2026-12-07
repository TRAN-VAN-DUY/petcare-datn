import { useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Clock3 } from "lucide-react";
import { formatApiDate } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import type { Post } from "@/FE/types";

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
export const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
export const eyebrow = "text-[11.5px] font-semibold uppercase tracking-[0.12em]";

// Nút Quay lại cùng kiểu với trang chi tiết dịch vụ và trang đặt lịch.
// Quay về đúng trang trước (trang chủ, danh sách Góc chăm sóc...); mở thẳng link thì về danh sách Góc chăm sóc.
export function BackButton({ className }: { className?: string }) {
  const router = useRouter();
  const navigate = useNavigate();
  const canGoBack = useCanGoBack();
  const goBack = () => {
    if (canGoBack) router.history.back();
    else void navigate({ to: "/goc-cham-soc" });
  };
  return (
    <button
      type="button"
      onClick={goBack}
      className={cn(
        `inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card pl-3 pr-4 text-sm font-semibold text-foreground shadow-[0_8px_20px_-16px_rgb(0_0_0/0.5)] transition-[border-color,color,transform] hover:-translate-x-0.5 hover:border-primary/50 hover:text-primary motion-reduce:hover:translate-x-0 ${quick} ${focusRing}`,
        className,
      )}
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Quay lại
    </button>
  );
}

/** Tác giả · ngày đăng · số phút đọc */
export function PostMeta({
  post,
  minutes,
  className,
}: {
  post: Post;
  minutes: number;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground",
        className,
      )}
    >
      <span className="font-semibold text-current opacity-100">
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
  );
}
