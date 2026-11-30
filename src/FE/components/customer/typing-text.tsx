import { useEffect, useRef, useState } from "react";

/**
 * Chữ chạy ra dần cho câu trả lời mới của chatbot.
 * Tổng thời gian tăng chậm hơn độ dài, nên câu càng dài chữ chạy càng nhanh:
 *   50 ký tự ≈ 1 giây (50 ký tự/giây) · 300 ký tự ≈ 2,5 giây (120 ký tự/giây)
 *   1.000 ký tự vẫn ≈ 2,5 giây (400 ký tự/giây)
 * Bấm vào câu trả lời để hiện hết ngay. Bật giảm chuyển động thì hiện hết luôn.
 * Trình đọc màn hình nhận cả câu một lần (bản sr-only), không đọc từng chữ.
 */
const MIN_MS = 400;
const PER_CHAR_MS = 12;
const MAX_MS = 2500;

function typingDuration(length: number) {
  return Math.min(MAX_MS, MIN_MS + length * PER_CHAR_MS);
}

export function TypingText({
  text,
  onProgress,
  onDone,
}: {
  text: string;
  /** Gọi mỗi khi có thêm chữ (để cuộn khung chat xuống theo) */
  onProgress?: () => void;
  onDone?: () => void;
}) {
  // Tách theo ký tự thật (không cắt đôi ký tự nhiều byte)
  const chars = useRef(Array.from(text)).current;
  const reduce =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [shown, setShown] = useState(reduce ? chars.length : 0);
  const callbacks = useRef({ onProgress, onDone });
  callbacks.current = { onProgress, onDone };

  useEffect(() => {
    if (shown >= chars.length) {
      callbacks.current.onDone?.();
      return;
    }
    const total = typingDuration(chars.length);
    const start = performance.now() - (shown / chars.length) * total;
    let frame = requestAnimationFrame(function step(now) {
      const next = Math.min(chars.length, Math.ceil(((now - start) / total) * chars.length));
      setShown(next);
      callbacks.current.onProgress?.();
      if (next < chars.length) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
    // Chỉ chạy một lần khi bắt đầu; tiến độ do requestAnimationFrame tự đẩy
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown >= chars.length]);

  const done = shown >= chars.length;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span
        aria-hidden="true"
        onClick={() => setShown(chars.length)}
        className={done ? undefined : "cursor-pointer"}
        title={done ? undefined : "Bấm để hiện hết"}
      >
        {done ? text : chars.slice(0, shown).join("")}
        {!done && (
          <span className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.15em] rounded-full bg-current opacity-60" />
        )}
      </span>
    </>
  );
}
