import { env } from '../config/env.js';
import { AuthService } from '../services/authService.js';
import { SESSION_COOKIE, getSessionToken } from '../middlewares/auth.js';
import { ok } from '../utils/response.js';

const cookieOptions = () => ({
  httpOnly: true,
  path: '/',
  sameSite: env.cookieSameSite.toLowerCase(),
  secure: env.cookieSecure,
});

export const toAuthUser = (u) => ({
  id: u.id,
  email: u.email,
  fullName: u.full_name,
  avatarUrl: u.avatar_url,
  phone: u.phone,
  address: u.address,
  role: u.role,
  status: u.status,
  experienceYears: u.experience_years ?? null,
  achievements: u.achievements ?? null,
});

export const AuthController = {
  // POST /api/auth/google  body: { token }
  async google(req, res) {
    const { user, token } = await AuthService.loginWithGoogle(req.body?.token, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: env.jwtExpirationDays * 24 * 60 * 60 * 1000 });
    // token: cho frontend khác tên miền gửi lại bằng header Authorization: Bearer <token> (cookie bên thứ ba hay bị chặn).
    ok(res, { user: toAuthUser(user), token, expiresInDays: env.jwtExpirationDays }, 'Đăng nhập thành công');
  },

  // GET /api/auth/check-login
  async checkLogin(req, res) {
    const user = await AuthService.checkLogin(getSessionToken(req));
    ok(res, { user: toAuthUser(user) });
  },

  // POST /api/auth/logout
  async logout(req, res) {
    await AuthService.logout(getSessionToken(req));
    res.clearCookie(SESSION_COOKIE, cookieOptions());
    ok(res, null, 'Đã đăng xuất');
  },
};
