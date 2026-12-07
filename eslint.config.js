import js from "@eslint/js";
import eslintPluginPrettier from "eslint-plugin-prettier/recommended";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", ".output", ".vinxi"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "server-only",
              message:
                "TanStack Start does not use the Next.js `server-only` package. Rename the module to `*.server.ts` or mark it with `@tanstack/react-start/server-only`.",
            },
          ],
        },
      ],
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-unused-vars": "off",
    },
  },

  /*
   * Ràng buộc kiến trúc phân lớp của frontend (xem src/FE/README.md):
   *   Trang (src/routes) → Giao diện (FE/components) → Logic (FE/hooks) → Dữ liệu (FE/services) → Backend
   * Mỗi lớp chỉ được dùng lớp bên dưới; import ngược hoặc nhảy cóc sẽ báo lỗi.
   */
  {
    files: ["src/routes/**/*.{ts,tsx}", "src/FE/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [{ name: "server-only", message: "Dùng *.server.ts của TanStack Start." }],
          patterns: [
            {
              group: ["@/FE/services/*", "**/services/*"],
              message:
                "Trang và component không gọi API trực tiếp: dùng hook trong @/FE/hooks/queries.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/FE/hooks/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/FE/components/*", "@/routes/*", "**/routes/*"],
              message: "Lớp logic (hooks) không phụ thuộc lớp giao diện hay trang.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/FE/services/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "react", message: "Lớp dữ liệu là hàm thuần, không dùng React." },
            {
              name: "@tanstack/react-query",
              message: "Cache và trạng thái tải thuộc lớp hook, không thuộc service.",
            },
          ],
          patterns: [
            {
              group: ["@/FE/components/*", "@/FE/hooks/*", "@/routes/*"],
              message: "Lớp dữ liệu chỉ phụ thuộc http-client, types và lib.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/FE/types/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/FE/*", "@/routes/*"],
              message: "Kiểu dữ liệu đứng độc lập, chỉ import trong cùng thư mục types.",
            },
          ],
        },
      ],
    },
  },
  eslintPluginPrettier,
);
