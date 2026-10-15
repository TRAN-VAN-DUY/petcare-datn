// Bấm logo hoặc "Trang chủ" khi đang ở sẵn trang chủ: router không chuyển trang nên không tự cuộn,
// vì vậy tự cuộn về đầu trang. Từ trang khác thì router đã tự đưa về đầu trang chủ.
export function scrollToTopIfHome() {
  if (window.location.pathname !== "/") return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
}
