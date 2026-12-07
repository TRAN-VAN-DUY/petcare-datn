import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';
import { UserModel } from '../models/userModel.js';
import { SessionModel } from '../models/sessionModel.js';
import { generateToken, verifyToken, hashToken } from './jwtService.js';
import { sessionCache } from './sessionCache.js';
import { toDateTimeStr } from '../utils/time.js';
import { badRequest, forbidden, unauthorized } from '../utils/httpError.js';

const googleClient = new OAuth2Client();

// Kiểm tra Google ID token (chữ ký, hạn, đúng Client ID) và lấy thông tin người dùng.
async function verifyGoogleToken(idToken) {
  if (!env.googleClientId) throw new Error('GOOGLE_CLIENT_ID chưa được cấu hình');
  try {
    const ticket = await googleClient.verifyIdToken({ idToken, audience: env.googleClientId });
    const p = ticket.getPayload();
    if (!p?.email || !p.email_verified) throw new Error('Email Google chưa xác minh');
    return { googleId: p.sub, email: p.email.toLowerCase(), fullName: p.name, avatarUrl: p.picture };
  } catch {
    throw unauthorized('Mã xác thực Google không hợp lệ hoặc đã hết hạn');
  }
}

// Hủy toàn bộ phiên cũ của tài khoản (DB + cache), giống deleteOldSessionToken.
async function deleteOldSessions(userId) {
  const old = await SessionModel.findActiveByUser(userId);
  old.forEach((s) => sessionCache.invalidate(s.token_hash));
  await SessionModel.deactivateAllByUser(userId);
}

async function createSessionForUser(user, { ipAddress, userAgent }) {
  await deleteOldSessions(user.id);
  const token = generateToken({ userId: user.id, email: user.email, userAgent });
  const expiresAt = new Date(Date.now() + env.jwtExpirationDays * 24 * 60 * 60 * 1000);
  await SessionModel.create({
    token,
    tokenHash: hashToken(token),
    userId: user.id,
    ipAddress,
    userAgent: (userAgent || '').slice(0, 500),
    expiresAt: toDateTimeStr(expiresAt),
  });
  return token;
}

// Thông tin tài khoản trả về cho frontend sau khi đăng nhập, kiểm tra phiên hoặc sửa hồ sơ.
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

export const AuthService = {
  async loginWithGoogle(idToken, meta) {
    if (!idToken) throw badRequest('Thiếu mã xác thực Google');
    const g = await verifyGoogleToken(idToken);

    let user = (await UserModel.findByGoogleId(g.googleId)) || (await UserModel.findByEmail(g.email));
    if (user) {
      if (user.status !== 'ACTIVE') {
        throw forbidden('Tài khoản của bạn không được phép đăng nhập. Vui lòng liên hệ quản trị viên.');
      }
      if (!user.google_id) await UserModel.updateGoogleId(user.id, g.googleId);
      if (!user.avatar_url || !user.full_name || ['Admin', 'Quản trị viên'].includes(user.full_name)) {
        await UserModel.fillFromGoogle(user.id, g);
      }
      user = await UserModel.findById(user.id);
    } else {
      user = await UserModel.createGoogleUser(g);
    }

    // Luôn tạo phiên mới, không dùng lại phiên cũ.
    const token = await createSessionForUser(user, meta);
    return { user, token };
  },

  // Kiểm tra phiên: JWT -> cache -> DB -> hạn -> trạng thái tài khoản. Trả về user hoặc ném lỗi.
  async checkLogin(token) {
    if (!token) throw unauthorized('Chưa đăng nhập');
    const v = verifyToken(token);
    if (!v.valid) throw unauthorized(v.expired ? 'Phiên đăng nhập đã hết hạn' : 'Phiên đăng nhập không hợp lệ');

    const tokenHash = hashToken(token);
    const cached = sessionCache.get(tokenHash);
    if (cached) return cached;

    const session = await SessionModel.findByHash(tokenHash);
    if (!session || session.is_deleted) throw unauthorized('Chưa đăng nhập');
    if (new Date(session.expires_at.replace(' ', 'T')) < new Date()) throw unauthorized('Phiên đăng nhập đã hết hạn');

    const user = await UserModel.findById(session.user_id);
    if (!user || user.status !== 'ACTIVE') throw unauthorized('Tài khoản không được phép đăng nhập');

    sessionCache.set(tokenHash, user);
    return user;
  },

  async logout(token) {
    if (!token) return;
    const tokenHash = hashToken(token);
    await SessionModel.deactivate(tokenHash);
    sessionCache.invalidate(tokenHash);
  },

  // Dùng khi Admin khóa tài khoản hoặc đổi vai trò.
  async revokeAllSessions(userId) {
    await deleteOldSessions(userId);
    sessionCache.invalidateUser(userId);
  },

  // Làm mới user trong cache sau khi sửa thông tin.
  refreshCachedUser(userId) {
    sessionCache.invalidateUser(userId);
  },
};
