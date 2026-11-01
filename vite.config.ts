// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { fileURLToPath } from "node:url";

const sourceDirectory = fileURLToPath(new URL("./src/", import.meta.url));

export default defineConfig({
  vite: {
    server: {
      // Gọi API qua cùng origin (proxy) để cookie phiên sessionToken được gửi kèm và không bị CORS chặn.
      // Mặc định trỏ tới backend đã deploy trên Render; đặt VITE_BACKEND_URL để đổi sang backend local.
      proxy: {
        "/api": {
          target: process.env["VITE_BACKEND_URL"] || "https://thu-cung-4amj.onrender.com",
          changeOrigin: true,
        },
      },
    },
    resolve: {
      alias: {
        "@/assets": `${sourceDirectory}FE/assets`,
        "@/components": `${sourceDirectory}FE/components`,
        "@/hooks": `${sourceDirectory}FE/hooks`,
        "@/lib/chat.functions": `${sourceDirectory}BE/lib/chat.functions.ts`,
        "@/lib": `${sourceDirectory}FE/lib`,
      },
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
