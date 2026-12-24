// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";

// Windows: terminal (ví dụ VS Code) có thể mở dự án với ổ đĩa chữ thường "c:\dev\...", trong khi Vite gọi tên file
// là "C:/dev/...". Bộ tách trang của TanStack Router so khớp đường dẫn phân biệt hoa/thường nên không nhận ra file
// route nào và gộp cả web thành một file JS 1,7 MB. Chuẩn hóa ổ đĩa thành chữ hoa để build luôn tách theo trang.
if (process.platform === "win32" && /^[a-z]:/.test(process.cwd())) {
  process.chdir(process.cwd()[0]!.toUpperCase() + process.cwd().slice(1));
}

const sourceDirectory = fileURLToPath(new URL("./src/", import.meta.url));

// Dev: chuyển /api sang backend thật (cùng địa chỉ với VITE_API_BASE_URL) để tránh CORS
const env = loadEnv("development", process.cwd(), "VITE_");
const apiOrigin = new URL(env["VITE_API_BASE_URL"] || "https://thu-cung-4amj.onrender.com/api")
  .origin;

export default defineConfig({
  vite: {
    server: {
      // Đăng nhập Google chỉ chạy trên địa chỉ đã khai báo ở "Authorized JavaScript origins"
      // của OAuth Client (giống frontend nhánh hang): http://localhost:5173. Cổng bận thì báo lỗi
      // thay vì tự đổi cổng, vì cổng khác sẽ bị Google chặn (lỗi 400 origin_mismatch).
      host: "localhost",
      port: 5173,
      strictPort: true,
      proxy: {
        "/api": { target: apiOrigin, changeOrigin: true, secure: true },
        // Socket.IO (thông báo, chat thời gian thực) đi cùng đường proxy, ws: true để chuyển cả WebSocket
        "/socket.io": { target: apiOrigin, changeOrigin: true, secure: true, ws: true },
      },
    },
    // Đóng gói sẵn các thư viện chỉ một số trang mới dùng (thanh kéo giá, ô chọn…). Nếu không,
    // Vite chỉ phát hiện chúng khi mở trang đó, đóng gói lại và đổi mã phiên bản giữa chừng,
    // làm trang đang mở báo "Failed to fetch dynamically imported module".
    optimizeDeps: {
      include: [
        "@radix-ui/react-accordion",
        "@radix-ui/react-alert-dialog",
        "@radix-ui/react-checkbox",
        "@radix-ui/react-collapsible",
        "@radix-ui/react-dialog",
        "@radix-ui/react-dropdown-menu",
        "@radix-ui/react-label",
        "@radix-ui/react-popover",
        "@radix-ui/react-radio-group",
        "@radix-ui/react-scroll-area",
        "@radix-ui/react-select",
        "@radix-ui/react-separator",
        "@radix-ui/react-slider",
        "@radix-ui/react-slot",
        "@radix-ui/react-switch",
        "@radix-ui/react-tabs",
        "@radix-ui/react-tooltip",
        "date-fns",
        "react-day-picker",
        "sonner",
      ],
    },
    resolve: {
      alias: {
        "@/assets": `${sourceDirectory}FE/assets`,
        "@/components": `${sourceDirectory}FE/components`,
        "@/hooks": `${sourceDirectory}FE/hooks`,
        "@/lib": `${sourceDirectory}FE/lib`,
      },
    },
  },
  // Deploy lên Render (Node): build ra server Node ở .output/server/index.mjs thay vì Cloudflare Worker
  // (mặc định của @lovable.dev/vite-tanstack-config). Chạy bằng: npm start
  nitro: { preset: "node-server" },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
