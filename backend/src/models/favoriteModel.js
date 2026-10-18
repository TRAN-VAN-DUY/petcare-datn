import { query } from '../config/db.js';

export const FavoriteModel = {
  listByUser: (userId) =>
    query(
      `SELECT s.id, s.name, s.price, s.duration_minutes, s.image_url, s.status, c.name AS category_name
       FROM favorites f JOIN services s ON s.id = f.service_id JOIN service_categories c ON c.id = s.category_id
       WHERE f.user_id = ? ORDER BY f.created_at DESC`,
      [userId],
    ),
  add: (userId, serviceId) => query('INSERT IGNORE INTO favorites (user_id, service_id) VALUES (?, ?)', [userId, serviceId]),
  remove: (userId, serviceId) => query('DELETE FROM favorites WHERE user_id = ? AND service_id = ?', [userId, serviceId]),
};
