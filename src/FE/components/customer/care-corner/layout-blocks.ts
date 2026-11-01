import type { Post } from "@/FE/types";

/* ---------- Bố cục xen kẽ ---------- */

export type Block = { kind: "bento" | "trio" | "wide" | "compact"; posts: Post[] };

// Các bài sau bài nổi bật lần lượt rơi vào 4 kiểu khối, lặp lại theo vòng
const PATTERN: { kind: Block["kind"]; size: number }[] = [
  { kind: "bento", size: 3 },
  { kind: "trio", size: 3 },
  { kind: "wide", size: 1 },
  { kind: "compact", size: 4 },
];

export function layoutBlocks(posts: Post[]): Block[] {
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
