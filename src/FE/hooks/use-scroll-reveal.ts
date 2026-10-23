import { useEffect } from "react";

// Các khối tự động có hiệu ứng "cuộn tới mới hiện": mọi section trong nội dung trang,
// các khối con trực tiếp của mỗi trang (main > .page-enter > trang > khối) và footer.
const AUTO_SELECTOR = "main section, main > div > * > *, body footer";

/**
 * Hiệu ứng fade-up toàn site, viết bằng IntersectionObserver (CLAUDE.md quy tắc 1, ngoại lệ data-reveal).
 * - Mỗi phần theo AUTO_SELECTOR được tách thành từng khối con, mỗi khối trồi lên riêng và trễ dần.
 *   Phần nào đã tự gắn data-reveal cho con thì để nguyên cách gắn đó.
 * - Chỉ ẩn sau khi JS chạy (class reveal-ready trên <html>), không ẩn khi bật giảm chuyển động.
 * - Khối đã nằm trong màn hình lúc xuất hiện thì hiện luôn, không bị chớp.
 * - Hai chiều: khối ra khỏi màn hình thì ẩn lại; cuộn xuống khối trồi lên từ dưới,
 *   cuộn ngược lên khối trượt xuống từ trên (data-reveal-from="top").
 * - Quét lại khi DOM đổi (chuyển trang, dữ liệu tải xong).
 * - enabled = false (khu quản trị /admin): không gắn hiệu ứng, bảng dữ liệu luôn hiện đầy đủ.
 */
export function useScrollReveal(enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const html = document.documentElement;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          // Đánh dấu bằng thuộc tính data-revealed chứ không dùng class: React ghi đè cả className
          // khi phần tử đổi trạng thái (tag, tab đang chọn), làm mất class và khối bị ẩn lại.
          if (entry.isIntersecting) {
            el.setAttribute("data-revealed", "");
            continue;
          }
          // Ra khỏi màn hình thì ẩn lại để lần sau quay vào còn chạy hiệu ứng.
          // Ra ở mép trên (đang cuộn xuống) thì lần sau sẽ vào từ trên, nên trượt xuống;
          // ra ở mép dưới (đang cuộn lên) thì lần sau vào từ dưới, nên trồi lên.
          el.dataset["revealFrom"] = entry.boundingClientRect.top < 0 ? "top" : "bottom";
          el.removeAttribute("data-revealed");
        }
      },
      // Bắt đầu hiện ngay khi khối vừa chạm mép dưới màn hình.
      { rootMargin: "0px" },
    );

    const tracked = new WeakSet<Element>();

    const isPinned = (el: Element) => {
      const position = getComputedStyle(el).position;
      return position === "fixed" || position === "sticky" || position === "absolute";
    };

    // Gắn hiệu ứng cho từng khối con bên trong một phần: đi xuyên qua các lớp bọc chỉ có một con,
    // tới chỗ có nhiều khối con thì gắn cho từng khối, trễ dần 80ms (tối đa 6 bậc).
    const tagBlock = (block: HTMLElement) => {
      block.setAttribute("data-reveal-group", "");
      let container: HTMLElement = block;
      for (let depth = 0; depth < 4 && container.children.length === 1; depth++) {
        container = container.children[0] as HTMLElement;
      }
      const children = Array.from(container.children).filter(
        (child): child is HTMLElement => child instanceof HTMLElement && !isPinned(child),
      );
      if (children.length <= 1) {
        block.setAttribute("data-reveal", "");
        return;
      }
      children.forEach((child, index) => {
        child.setAttribute("data-reveal", "");
        child.style.setProperty("--reveal-delay", `${Math.min(index, 6) * 80}ms`);
      });
    };

    const scan = () => {
      for (const el of document.querySelectorAll<HTMLElement>(AUTO_SELECTOR)) {
        if (el.hasAttribute("data-reveal") || el.hasAttribute("data-reveal-group")) continue;
        if (el.parentElement?.closest("[data-reveal], [data-reveal-group]")) continue;
        if (el.querySelector("[data-reveal]")) continue;
        if (isPinned(el)) continue;
        tagBlock(el);
      }

      for (const el of document.querySelectorAll<HTMLElement>("[data-reveal]")) {
        if (tracked.has(el)) continue;
        tracked.add(el);
        if (el.getBoundingClientRect().top < window.innerHeight) {
          // Trang có data-reveal-replay: khối đang trong màn hình vẫn chạy hiệu ứng trồi lên
          // (đợi 2 khung hình để trạng thái ẩn kịp áp dụng); trang khác thì hiện luôn.
          if (el.closest("[data-reveal-replay]")) {
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                el.setAttribute("data-revealed", "");
                observer.observe(el);
              }),
            );
            continue;
          }
          el.setAttribute("data-revealed", "");
        }
        // Theo dõi mọi khối, kể cả khối đã hiện, để hiệu ứng chạy lại khi cuộn lên/xuống.
        observer.observe(el);
      }
    };

    scan();
    html.classList.add("reveal-ready");

    // Lưới an toàn: chạm đáy trang thì hiện hết những khối còn sót.
    const onScroll = () => {
      if (window.innerHeight + window.scrollY < html.scrollHeight - 2) return;
      for (const el of document.querySelectorAll("[data-reveal]:not([data-revealed])")) {
        if (el.getBoundingClientRect().bottom > 0) el.setAttribute("data-revealed", "");
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    let frame = 0;
    const mutations = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      mutations.disconnect();
      observer.disconnect();
      html.classList.remove("reveal-ready");
    };
  }, [enabled]);
}
