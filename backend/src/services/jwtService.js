import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

// Claims giống voting-backend: memberId, email, userAgent; hạn jwtExpirationDays ngày, HS256.
// jwtid ngẫu nhiên để hai lần đăng nhập trong cùng một giây không ra token trùng nhau (token_hash là UNIQUE).
export function generateToken({ userId, email, userAgent }) {
  return jwt.sign({ memberId: userId, email, userAgent }, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: `${env.jwtExpirationDays}d`,
    jwtid: crypto.randomUUID(),
  });
}

// Trả về { valid, claims } hoặc { valid: false, expired }
export function verifyToken(token) {
  try {
    return { valid: true, claims: jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] }) };
  } catch (err) {
    return { valid: false, expired: err.name === 'TokenExpiredError' };
  }
}

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
