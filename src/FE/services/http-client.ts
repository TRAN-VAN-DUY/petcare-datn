/**
 * Lớp truy cập dữ liệu, tầng thấp nhất: gửi request tới REST API của backend Thú Cưng (NodeJS + Express + MySQL).
 * Tài liệu: https://thu-cung-4amj.onrender.com/api-docs/
 *
 * - Mọi phản hồi có dạng { status, message, data }; hàm ở đây trả về `data`,
 *   lỗi thì ném ApiError kèm câu báo lỗi tiếng Việt của backend.
 * - Frontend khác tên miền với backend nên gửi token qua header Authorization
 *   (cookie bên thứ ba hay bị trình duyệt chặn). Token lưu trong localStorage.
 */

export const REMOTE_API_URL = (
  (import.meta.env["VITE_API_BASE_URL"] as string | undefined) ??
  "https://thu-cung-4amj.onrender.com/api"
).replace(/\/$/, "");

/**
 * Khi chạy `npm run dev`, gọi qua proxy `/api` của Vite (vite.config.ts) để không bị
 * CORS chặn dù backend chưa cho phép localhost. Bản build gọi thẳng VITE_API_BASE_URL.
 * Đặt VITE_API_DEV_PROXY=false để dev gọi thẳng backend.
 */
export const API_BASE_URL =
  import.meta.env.DEV && import.meta.env["VITE_API_DEV_PROXY"] !== "false"
    ? "/api"
    : REMOTE_API_URL;

const TOKEN_KEY = "petcare-api-token";
const GUEST_KEY = "petcare-chat-guest";

/** Báo cho AuthProvider khi token hết hiệu lực (đăng nhập nơi khác, bị khoá…) */
export const AUTH_EXPIRED_EVENT = "petcare:auth-expired";

import { ApiError } from "@/FE/lib/errors";

function storage() {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export const tokenStore = {
  get: () => storage()?.getItem(TOKEN_KEY) ?? null,
  set: (token: string) => storage()?.setItem(TOKEN_KEY, token),
  clear: () => storage()?.removeItem(TOKEN_KEY),
};

export const guestKeyStore = {
  get: () => storage()?.getItem(GUEST_KEY) ?? null,
  set: (key: string) => storage()?.setItem(GUEST_KEY, key),
};

type Query = Record<string, string | number | boolean | null | undefined>;

function toQuery(query?: Query) {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== "") params.append(k, String(v));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

async function request<T>(
  method: string,
  path: string,
  options: {
    query?: Query | undefined;
    body?: unknown;
    form?: FormData | undefined;
    headers?: Record<string, string> | undefined;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = { ...options.headers };
  const token = tokenStore.get();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}${toQuery(options.query)}`, {
      method,
      headers,
      credentials: "include",
      body: options.form ?? (options.body !== undefined ? JSON.stringify(options.body) : null),
    });
  } catch {
    throw new ApiError(0, "Không kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại nhé.");
  }

  let json: { status?: boolean; message?: string; code?: string; data?: T } | null = null;
  try {
    json = await res.json();
  } catch {
    // phản hồi không phải JSON
  }

  if (!res.ok || json?.status === false) {
    if (res.status === 401 && token) {
      tokenStore.clear();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    throw new ApiError(res.status, json?.message || "Có lỗi xảy ra, bạn thử lại nhé.", json?.code);
  }
  return json?.data as T;
}

export const http = {
  get: <T>(path: string, query?: Query, headers?: Record<string, string>) =>
    request<T>("GET", path, { query, headers }),
  post: <T>(path: string, body?: unknown, headers?: Record<string, string>) =>
    request<T>("POST", path, { body: body ?? {}, headers }),
  put: <T>(path: string, body?: unknown) => request<T>("PUT", path, { body: body ?? {} }),
  del: <T>(path: string) => request<T>("DELETE", path),
  /** Gửi multipart/form-data (tải tệp) */
  upload: <T>(path: string, form: FormData, query?: Query) =>
    request<T>("POST", path, { form, query }),
};
