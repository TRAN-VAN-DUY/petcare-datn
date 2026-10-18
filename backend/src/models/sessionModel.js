import { query, queryOne } from '../config/db.js';

export const SessionModel = {
  create: ({ token, tokenHash, userId, ipAddress, userAgent, expiresAt }) =>
    query(
      `INSERT INTO session_tokens (token, token_hash, user_id, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [token, tokenHash, userId, ipAddress, userAgent, expiresAt],
    ),

  findByHash: (tokenHash) => queryOne('SELECT * FROM session_tokens WHERE token_hash = ?', [tokenHash]),

  findActiveByUser: (userId) =>
    query('SELECT token_hash FROM session_tokens WHERE user_id = ? AND is_deleted = 0', [userId]),

  deactivateAllByUser: (userId) =>
    query('UPDATE session_tokens SET is_deleted = 1 WHERE user_id = ? AND is_deleted = 0', [userId]),

  deactivate: (tokenHash) => query('UPDATE session_tokens SET is_deleted = 1 WHERE token_hash = ?', [tokenHash]),
};
