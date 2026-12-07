// Nội dung bài viết là văn bản thường do Admin gõ. Tách thành các khối để trình bày rõ hơn:
// - dòng "Lưu ý:" đứng riêng (ngắn, kết thúc bằng dấu hai chấm) → tiêu đề nhỏ
// - dòng bắt đầu bằng "1." / "2)" → danh sách đánh số
// - dòng bắt đầu bằng "-", "•", "*" → danh sách gạch đầu dòng
// - còn lại → đoạn văn; nếu mở đầu bằng "Dấu hiệu:" hoặc "Có lây không?" thì phần đó in đậm (lead)

export type PostBlock =
  | { type: "heading"; id: string; text: string }
  | { type: "ol"; items: string[] }
  | { type: "ul"; items: string[] }
  | { type: "p"; lead: string | null; text: string };

const OL = /^\d+[.)]\s+/;
const UL = /^[-•*]\s+/;
const LEAD = /^([^.:?!\n]{2,48}[:?])\s+(.+)$/s;

export function parsePost(content: string): PostBlock[] {
  const blocks: PostBlock[] = [];
  let headingCount = 0;

  const pushItem = (type: "ol" | "ul", text: string) => {
    const last = blocks[blocks.length - 1];
    if (last && last.type === type) last.items.push(text);
    else blocks.push({ type, items: [text] });
  };

  const pushParagraph = (text: string) => {
    const m = LEAD.exec(text);
    blocks.push(m ? { type: "p", lead: m[1]!, text: m[2]! } : { type: "p", lead: null, text });
  };

  for (const chunk of content.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    let buffer: string[] = [];
    const flush = () => {
      if (buffer.length) pushParagraph(buffer.join("\n"));
      buffer = [];
    };
    for (const raw of chunk.split("\n")) {
      const line = raw.trim();
      if (!line) continue;
      if (OL.test(line)) {
        flush();
        pushItem("ol", line.replace(OL, ""));
      } else if (UL.test(line)) {
        flush();
        pushItem("ul", line.replace(UL, ""));
      } else if (line.endsWith(":") && line.length <= 60) {
        flush();
        headingCount += 1;
        blocks.push({ type: "heading", id: `muc-${headingCount}`, text: line.slice(0, -1) });
      } else {
        buffer.push(line);
      }
    }
    flush();
  }
  return blocks;
}

export const readingMinutes = (content: string) =>
  Math.max(1, Math.round(content.trim().split(/\s+/).filter(Boolean).length / 200));

export type PostLayoutKind = "notice" | "magazine" | "split" | "steps";

/**
 * Chọn bố cục cho từng bài:
 * - Bài ghim hoặc có hạn hiển thị (nghỉ lễ, khuyến mãi...) là bản tin → Bản tin
 * - Bài thường xoay vòng ba bố cục theo id, mỗi bài luôn giữ một bố cục cố định
 */
export function pickLayout(post: {
  id: number;
  is_pinned: 0 | 1;
  expire_at: string | null;
}): PostLayoutKind {
  if (post.is_pinned || post.expire_at) return "notice";
  return (["magazine", "split", "steps"] as const)[post.id % 3]!;
}
