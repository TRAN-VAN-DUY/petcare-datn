import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Đổi trang thì nhảy thẳng lên đầu trang mới, không cuộn mượt từ vị trí cũ
    // (html đang bật scroll-behavior: smooth cho liên kết neo trong trang).
    scrollRestorationBehavior: "instant",
    defaultPreloadStaleTime: 0,
    // Rê chuột / focus vào link thì tải trước code trang đó, bấm vào là chuyển ngay
    defaultPreload: "intent",
  });

  return router;
};
