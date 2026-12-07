import { http } from "./http-client";
import type { AuthUser } from "@/FE/types";

/** Đăng nhập bằng Google: backend kiểm tra ID token Google, trả người dùng và token phiên */
export const authService = {
  checkLogin: () => http.get<{ user: AuthUser }>("/auth/check-login"),
  loginWithGoogle: (credential: string) =>
    http.post<{ user: AuthUser; token: string }>("/auth/google", { token: credential }),
  logout: () => http.post("/auth/logout"),
};
