import { CheckCircle2 } from "lucide-react";

// Tab Mô tả ở trang chi tiết dịch vụ: trải rộng bằng cả khối ảnh + giá phía trên.
// Dòng "Tiêu đề:" thành tiêu đề nhỏ, các dòng "•" thành lưới thẻ, còn lại là đoạn văn.

type Block =
  | { kind: "heading"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "text"; text: string };

/** Tách mô tả dạng chữ thường thành các khối hiển thị */
function parseDescription(raw: string): Block[] {
  const blocks: Block[] = [];
  for (const line of raw.split(/\r?\n/).map((l) => l.trim())) {
    if (!line) continue;
    const item = line.match(/^[•\-–*]\s*(.+)$/)?.[1];
    if (item) {
      const last = blocks[blocks.length - 1];
      if (last?.kind === "list") last.items.push(item);
      else blocks.push({ kind: "list", items: [item] });
    } else if (line.endsWith(":") && line.length <= 80) {
      blocks.push({ kind: "heading", text: line.slice(0, -1) });
    } else {
      blocks.push({ kind: "text", text: line });
    }
  }
  return blocks;
}

export function ServiceDescription({ description }: { description: string | null }) {
  const blocks = description ? parseDescription(description) : [];
  return (
    <article className="min-w-0">
      <h2 className="text-2xl font-bold">Dịch vụ này làm gì</h2>
      {blocks.length === 0 ? (
        <p className="mt-4 text-muted-foreground">Dịch vụ này chưa có mô tả.</p>
      ) : (
        <div className="mt-4 space-y-4">
          {blocks.map((b, i) =>
            b.kind === "heading" ? (
              <h3 key={i} className="pt-2 text-lg font-bold">
                {b.text}
              </h3>
            ) : b.kind === "list" ? (
              <ul key={i} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {b.items.map((item, j) => (
                  <li
                    key={j}
                    className="flex gap-2.5 rounded-xl border border-border bg-card px-4 py-3 text-[15px] leading-[1.55]"
                  >
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p key={i} className="leading-[1.65] text-muted-foreground">
                {b.text}
              </p>
            ),
          )}
        </div>
      )}
    </article>
  );
}
