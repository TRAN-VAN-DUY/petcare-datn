import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { AUTH_EXPIRED_EVENT, tokenStore } from "@/FE/services/http-client";
import { authService } from "@/FE/services/auth.service";
import type { AuthUser, Role } from "@/FE/types";

export type AppRole = "admin" | "doctor" | "nurse" | "user";

const ROLE_MAP: Record<Role, AppRole> = {
  ADMIN: "admin",
  DOCTOR: "doctor",
  NURSE: "nurse",
  CUSTOMER: "user",
};

export type Profile = {
  id: number;
  email: string;
  full_name: string;
  phone: string | null;
  address: string | null;
  avatar_url: string | null;
};

type AuthState = {
  /** Tài khoản đang đăng nhập (dạng AuthUser của API), null nếu chưa đăng nhập */
  user: AuthUser | null;
  profile: Profile | null;
  roles: AppRole[];
  loading: boolean;
  isStaff: boolean;
  hasRole: (role: AppRole) => boolean;
  /** Đổi Google ID token lấy phiên đăng nhập của backend */
  loginWithGoogle: (credential: string) => Promise<AuthUser>;
  /** Cập nhật lại tài khoản sau khi sửa thông tin cá nhân */
  setUser: (user: AuthUser) => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | undefined>(undefined);

/** Khoá lưu vai trò lần đăng nhập gần nhất (chỉ để chuyển trang sớm, quyền thật vẫn do backend kiểm tra) */
export const LAST_ROLE_KEY = "petcare-last-role";

function toProfile(u: AuthUser): Profile {
  return {
    id: u.id,
    email: u.email,
    full_name: u.fullName,
    phone: u.phone,
    address: u.address,
    avatar_url: u.avatarUrl,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      return;
    }
    try {
      const data = await authService.checkLogin();
      setUser(data.user);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void refreshProfile().finally(() => setLoading(false));
    // Token hết hiệu lực (đăng nhập nơi khác, bị khoá) thì về trạng thái chưa đăng nhập
    const onExpired = () => setUser(null);
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [refreshProfile]);

  // Nhớ vai trò lần đăng nhập gần nhất: mở lại trang thì chuyển ngay về cổng nhân viên, không đợi API
  useEffect(() => {
    if (loading) return;
    try {
      if (user) localStorage.setItem(LAST_ROLE_KEY, user.role);
      else localStorage.removeItem(LAST_ROLE_KEY);
    } catch {
      // trình duyệt chặn lưu trữ thì vẫn chuyển trang sau khi API trả về
    }
  }, [user, loading]);

  const role = user ? ROLE_MAP[user.role] : null;
  const roles: AppRole[] = role ? [role] : [];

  const value: AuthState = {
    user,
    profile: user ? toProfile(user) : null,
    roles,
    loading,
    isStaff: role === "admin" || role === "doctor" || role === "nurse",
    hasRole: (r) => roles.includes(r),
    loginWithGoogle: async (credential) => {
      const data = await authService.loginWithGoogle(credential);
      tokenStore.set(data.token);
      setUser(data.user);
      return data.user;
    },
    setUser,
    refreshProfile,
    signOut: async () => {
      try {
        await authService.logout();
      } catch {
        // phiên đã hết hạn thì bỏ qua
      }
      tokenStore.clear();
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Được dùng các trang của khách (dịch vụ đã chọn, đặt lịch, thú cưng, hồ sơ khám…).
 * Admin cũng xem được vì đang ở trang người dùng. Bác sĩ, y tá dùng cổng riêng.
 * Backend cho cả CUSTOMER và ADMIN gọi /me/* (backend/src/routes/index.js): admin vừa là quản trị vừa là khách.
 */
export function canUseCustomerPages(user: Pick<AuthUser, "role"> | null | undefined) {
  return user?.role === "CUSTOMER" || user?.role === "ADMIN";
}

/**
 * Cổng riêng của nhân viên: admin, bác sĩ, y tá chỉ dùng trang của mình, không xem trang của khách
 * (layout gốc tự chuyển về đây). Khách hàng trả null.
 */
export function staffPortalPath(user: Pick<AuthUser, "role"> | null | undefined) {
  if (user?.role === "ADMIN") return "/admin" as const;
  if (user?.role === "DOCTOR") return "/bac-si" as const;
  if (user?.role === "NURSE") return "/y-ta" as const;
  return null;
}

/**
 * Cổng nhân viên theo vai trò đã nhớ của lần đăng nhập trước (còn token). Dùng để chuyển trang ngay khi mở,
 * trong lúc chờ API kiểm tra đăng nhập. null nếu không có hoặc là khách hàng.
 */
export function useRememberedPortal() {
  const [portal, setPortal] = useState<ReturnType<typeof staffPortalPath>>(null);
  useEffect(() => {
    try {
      const role = localStorage.getItem(LAST_ROLE_KEY);
      if (role && tokenStore.get()) setPortal(staffPortalPath({ role: role as Role }));
    } catch {
      // không đọc được bộ nhớ trình duyệt thì đợi API như cũ
    }
  }, []);
  return portal;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
