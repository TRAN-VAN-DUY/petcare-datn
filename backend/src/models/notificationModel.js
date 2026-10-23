import { query, queryOne } from '../config/db.js';

const SELECT = 'SELECT id, user_id, type, title, body, link, appointment_id, is_read, created_at FROM notifications';

export const NotificationModel = {
  async create({ userId, type, title, body, link, appointmentId }) {
    const r = await query('INSERT INTO notifications (user_id, type, title, body, link, appointment_id) VALUES (?, ?, ?, ?, ?, ?)', [
      userId, type, title, body || null, link || null, appointmentId || null,
    ]);
    return queryOne(`${SELECT} WHERE id = ?`, [r.insertId]);
  },

  listByUser: (userId, limit = 20) => query(`${SELECT} WHERE user_id = ? ORDER BY id DESC LIMIT ?`, [userId, Number(limit)]),

  async unreadCount(userId) {
    const row = await queryOne('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0', [userId]);
    return Number(row.n);
  },

  // Chỉ đánh dấu thông báo của chính người đó.
  markRead: (id, userId) => query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [id, userId]),
  markAllRead: (userId) => query('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [userId]),
  markReadByAppointment: (userId, appointmentId, type) =>
    query('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND appointment_id = ? AND type = ? AND is_read = 0', [
      userId, appointmentId, type,
    ]),
};
