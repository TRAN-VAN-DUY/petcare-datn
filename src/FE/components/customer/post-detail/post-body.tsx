import { CircleCheck } from "lucide-react";
import type { CSSProperties } from "react";
import { cn } from "@/FE/lib/utils";
import type { PostBlock } from "@/FE/components/customer/post-detail/parse-post";

const delay = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as CSSProperties;

/**
 * Thân bài viết.
 * - plain: chữ đọc thường, danh sách có số tròn nhỏ
 * - dropcap: như plain, chữ cái đầu tiên in to (bố cục Tạp chí)
 * - steps: danh sách đánh số thành thẻ từng bước, gạch đầu dòng thành thẻ có dấu tick (bố cục Hướng dẫn)
 */
export function PostBody({
  blocks,
  variant = "plain",
}: {
  blocks: PostBlock[];
  variant?: "plain" | "dropcap" | "steps";
}) {
  if (blocks.length === 0) {
    return <p className="text-muted-foreground">Bài viết chưa có nội dung.</p>;
  }
  const firstParagraph = blocks.findIndex((b) => b.type === "p");

  return (
    <div className="space-y-5 text-[15px] leading-[1.65] md:text-base">
      {blocks.map((block, i) => {
        if (block.type === "heading") {
          return (
            <h2
              key={i}
              id={block.id}
              className={cn(
                "scroll-mt-28 text-balance font-display text-xl font-bold tracking-[-0.02em] md:text-2xl",
                i > 0 && "pt-4",
                variant === "steps" && "flex items-center gap-3",
              )}
            >
              {variant === "steps" && (
                <span aria-hidden="true" className="h-6 w-1.5 shrink-0 rounded-full bg-primary" />
              )}
              {block.text}
            </h2>
          );
        }

        if (block.type === "ol") {
          if (variant === "steps") {
            return (
              <ol key={i} className="grid gap-3">
                {block.items.map((item, j) => (
                  <li
                    key={j}
                    data-reveal
                    style={delay(j * 80)}
                    className="flex gap-4 rounded-2xl border border-border bg-card p-4 shadow-[0_12px_32px_-28px_rgb(0_0_0/0.5)] md:p-5"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary font-display text-lg font-extrabold text-primary-foreground">
                      {j + 1}
                    </span>
                    <span className="self-center">{item}</span>
                  </li>
                ))}
              </ol>
            );
          }
          return (
            <ol key={i} className="space-y-3">
              {block.items.map((item, j) => (
                <li key={j} className="flex gap-3">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/12 text-sm font-bold text-primary">
                    {j + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === "ul") {
          if (variant === "steps") {
            return (
              <ul key={i} className="grid gap-3 sm:grid-cols-2">
                {block.items.map((item, j) => (
                  <li
                    key={j}
                    data-reveal
                    style={delay(j * 80)}
                    className="flex gap-3 rounded-2xl bg-surface-2 p-4"
                  >
                    <CircleCheck
                      className="mt-0.5 size-5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            );
          }
          return (
            <ul key={i} className="space-y-2.5">
              {block.items.map((item, j) => (
                <li key={j} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-[0.6em] size-2 shrink-0 rounded-full bg-primary/70"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          );
        }

        const dropcap = variant === "dropcap" && i === firstParagraph && !block.lead;
        return (
          <p
            key={i}
            className={cn(
              "whitespace-pre-line",
              dropcap &&
                "first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-display first-letter:text-[3.6em] first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-primary",
            )}
          >
            {block.lead && <strong className="font-semibold text-foreground">{block.lead} </strong>}
            {block.text}
          </p>
        );
      })}
    </div>
  );
}
