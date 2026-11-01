import { AuthService } from '../services/authService.js';
import { forbidden } from '../utils/httpError.js';

export const SESSION_COOKIE = 'sessionToken';

// Token phiên lấy từ cookie sessionToken (frontend cùng tên miền) hoặc header Authorization: Bearer <token>
// (frontend khác tên miền, app di động, Swagger, Postman).
export function getSessionToken(req) {
  const auth = req.get?.('authorization') || '';
  if (/^Bearer\s+/i.test(auth)) return auth.replace(/^Bearer\s+/i, '').trim() || null;
  return req.cookies?.[SESSION_COOKIE] || null;
}

// Bắt buộc đăng nhập; gắn req.user.
export async function requireAuth(req, res, next) {
  try {
    req.user = await AuthService.checkLogin(getSessionToken(req));
    next();
  } catch (err) {
    next(err);
  }
}

// Không bắt buộc đăng nhập; có phiên hợp lệ thì gắn req.user.
export async function optionalAuth(req, res, next) {
  const token = getSessionToken(req);
  if (token) {
    try {
      req.user = await AuthService.checkLogin(token);
    } catch {
      req.user = null;
    }
  }
  next();
}

// Dùng sau requireAuth.
export const requireRole =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user?.role) ? next() : next(forbidden());
