import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck } from "lucide-react";
import type { CSSProperties } from "react";
import { usePosts } from "@/FE/hooks/queries/use-public";
import { formatApiDate } from "@/FE/lib/format";
import type { Post } from "@/FE/types";
import {
  BackButton,
  eyebrow,
  focusRing,
  quick,
} from "@/FE/components/customer/post-detail/post-parts";

const delay = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as CSSProperties;

/** Cuối bài: 3 bài viết khác, thẻ mời đặt lịch, nút quay lại */
export function PostMore({ post }: { post: Post }) {
  const { data, isLoading } = usePosts();
  const others = (data ?? []).filter((p) => p.id !== post.id).slice(0, 3);

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-14 sm:px-6 md:pb-[72px] lg:px-8 lg:pb-24">
      <section aria-labelledby="doc-tiep" className="mt-16 border-t border-border pt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2
            id="doc-tiep"
            className="font-display text-2xl font-bold tracking-[-0.02em] md:text-3xl"
          >
            Đọc tiếp
          </h2>
          <Link
            to="/goc-cham-soc"
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-primary hover:underline ${focusRing}`}
          >
            Tất cả bài viết <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <p className="mt-6 text-sm text-muted-foreground" role="status">
            Đang tải bài viết…
          </p>
        ) : others.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
            Chưa có bài viết khác. Chúng tôi sẽ đăng thêm sớm.
          </p>
        ) : (
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((p, i) => (
              <li
                key={p.id}
                data-reveal
                style={delay(i * 80)}
                className={`group relative overflow-hidden rounded-3xl border border-border bg-card transition-[transform,border-color] hover:-translate-y-1 hover:border-primary/40 motion-reduce:hover:translate-y-0 ${quick}`}
              >
                {p.image_url ? (
                  <img
                    src={p.image_url}
                    alt={`Ảnh minh hoạ bài viết: ${p.title}`}
                    width={600}
                    height={400}
                    loading="lazy"
                    className="aspect-[3/2] w-full object-cover"
                  />
                ) : (
                  <div className="aspect-[3/2] w-full bg-surface-2" />
                )}
                <div className="p-5">
                  <p className="text-xs text-muted-foreground">{formatApiDate(p.publish_at)}</p>
                  {/* Lớp phủ của link trải kín thẻ: bấm chỗ nào cũng mở bài */}
                  <Link
                    to="/goc-cham-soc/$postId"
                    params={{ postId: String(p.id) }}
                    className="mt-2 block text-balance font-display text-lg font-bold leading-snug tracking-[-0.01em] group-hover:text-primary focus-visible:outline-none after:absolute after:inset-0 after:rounded-3xl after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring"
                  >
                    {p.title}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        data-reveal
        className="mt-12 flex flex-col items-start justify-between gap-6 rounded-[32px] bg-primary p-8 text-primary-foreground md:flex-row md:items-center md:p-10"
      >
        <div>
          <p className={`opacity-80 ${eyebrow}`}>PetCare Clinic</p>
          <p className="mt-2 text-balance font-display text-2xl font-bold tracking-[-0.02em] md:text-3xl">
            Bé cưng cần khám?
          </p>
          <p className="mt-2 max-w-[48ch] opacity-85">
            Chọn dịch vụ, bác sĩ và giờ phù hợp rồi đặt lịch ngay trên web.
          </p>
        </div>
        <Link
          to="/dich-vu"
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-background px-5 text-sm font-bold text-primary transition-transform hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 ${quick} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background focus-visible:ring-offset-2 focus-visible:ring-offset-primary`}
        >
          <CalendarCheck className="size-4" aria-hidden="true" />
          Xem dịch vụ và đặt lịch
        </Link>
      </section>

      <div className="mt-10">
        <BackButton />
      </div>
    </div>
  );
}
