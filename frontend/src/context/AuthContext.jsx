import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { resetSocket } from '../socket.js';

const AuthContext = createContext(null);
const PROFILE_KEY = 'userProfile';

// Phiên thật nằm trong cookie HttpOnly; localStorage chỉ lưu hồ sơ hiển thị (giống voting-backend).
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(PROFILE_KEY)) || null;
    } catch {
      return null;
    }
  });
  const [ready, setReady] = useState(false);

  const saveUser = useCallback((u) => {
    setUser(u);
    if (u) localStorage.setItem(PROFILE_KEY, JSON.stringify(u));
    else localStorage.removeItem(PROFILE_KEY);
  }, []);

  // Kiểm tra phiên khi mở trang
  useEffect(() => {
    api
      .get('/auth/check-login')
      .then((d) => saveUser(d.user))
      .catch(() => saveUser(null))
      .finally(() => setReady(true));
  }, [saveUser]);

  const loginWithGoogle = useCallback(
    async (credential) => {
      const d = await api.post('/auth/google', { token: credential });
      resetSocket(); // kết nối lại socket với cookie phiên mới
      saveUser(d.user);
      return d.user;
    },
    [saveUser],
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      window.google?.accounts?.id?.disableAutoSelect();
      resetSocket();
      saveUser(null);
    }
  }, [saveUser]);

  return (
    <AuthContext.Provider value={{ user, ready, loginWithGoogle, logout, setUser: saveUser }}>{children}</AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

// Trang chủ theo vai trò sau khi đăng nhập
export const homeOf = (role) =>
  ({ DOCTOR: '/bac-si/lich-hen', NURSE: '/y-ta/lich-hen', ADMIN: '/admin/lich-hen' })[role] || '/';
