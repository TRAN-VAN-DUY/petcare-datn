import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { AUTH_EXPIRED_EVENT, api, tokenStore } from "@/FE/lib/api";
import type { AuthUser, Role } from "@/FE/lib/api-types";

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
      const data = await api.get<{ user: AuthUser }>("/auth/check-login");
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
      const data = await api.post<{ user: AuthUser; token: string }>("/auth/google", {
        token: credential,
      });
      tokenStore.set(data.token);
      setUser(data.user);
      return data.user;
    },
    setUser,
    refreshProfile,
    signOut: async () => {
      try {
        await api.post("/auth/logout");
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
 * Lưu ý: backend phải cho ADMIN gọi /me/* thì admin mới có dữ liệu (xem backend/src/routes/index.js).
 */
export function canUseCustomerPages(user: Pick<AuthUser, "role"> | null | undefined) {
  return user?.role === "CUSTOMER" || user?.role === "ADMIN";
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
