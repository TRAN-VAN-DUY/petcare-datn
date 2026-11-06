import { query, queryOne } from '../config/db.js';

const SELECT = `SELECT r.id, r.appointment_id, r.service_id, s.name AS service_name, r.user_id, u.full_name AS customer_name,
  u.avatar_url AS customer_avatar, u.email AS customer_email, p.name AS pet_name, p.species AS pet_species,
  r.rating, r.comment, r.status, r.created_at, r.updated_at
  FROM service_reviews r
  JOIN services s ON s.id = r.service_id
  JOIN users u ON u.id = r.user_id
  JOIN appointments a ON a.id = r.appointment_id
  JOIN pets p ON p.id = a.pet_id`;

export const ReviewModel = {
  // Đánh giá công khai của một dịch vụ (chỉ VISIBLE), mới nhất trước.
  listVisibleByService: (serviceId, { limit = 20, offset = 0 } = {}) =>
    query(`${SELECT} WHERE r.service_id = ? AND r.status = 'VISIBLE' ORDER BY r.created_at DESC LIMIT ? OFFSET ?`, [
      serviceId, Number(limit), Number(offset),
    ]),

  // Điểm trung bình, tổng số và số lượt theo từng mức sao (chỉ VISIBLE).
  async summaryByService(serviceId) {
    const rows = await query(
      `SELECT rating, COUNT(*) AS n FROM service_reviews WHERE service_id = ? AND status = 'VISIBLE' GROUP BY rating`,
      [serviceId],
    );
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    rows.forEach((r) => { distribution[r.rating] = Number(r.n); });
    const count = Object.values(distribution).reduce((a, b) => a + b, 0);
    const sum = Object.entries(distribution).reduce((acc, [star, n]) => acc + Number(star) * n, 0);
    return { average: count ? Math.round((sum / count) * 10) / 10 : null, count, distribution };
  },

  listByAppointment: (appointmentId) => query(`${SELECT} WHERE r.appointment_id = ? ORDER BY r.id`, [appointmentId]),

  // Lưu hoặc sửa đánh giá của một dịch vụ trong lịch hẹn. Sửa không làm hiện lại nhận xét Admin đã ẩn.
  upsert: ({ appointmentId, serviceId, userId, rating, comment }) =>
    query(
      `INSERT INTO service_reviews (appointment_id, service_id, user_id, rating, comment) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment)`,
      [appointmentId, serviceId, userId, rating, comment || null],
    ),

  // Admin: lọc theo dịch vụ, số sao, trạng thái, tìm theo tên khách hoặc nội dung.
  search({ serviceId, rating, status, keyword, limit = 2000 }) {
    const where = [];
    const params = [];
    if (serviceId) {
      where.push('r.service_id = ?');
      params.push(serviceId);
    }
    if (rating) {
      where.push('r.rating = ?');
      params.push(Number(rating));
    }
    if (status) {
      where.push('r.status = ?');
      params.push(status);
    }
    if (keyword) {
      where.push('(u.full_name LIKE ? OR u.email LIKE ? OR r.comment LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }
    params.push(Number(limit));
    return query(`${SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY r.created_at DESC LIMIT ?`, params);
  },

  findById: (id) => queryOne(`${SELECT} WHERE r.id = ?`, [id]),

  setStatus: (id, status) => query('UPDATE service_reviews SET status = ? WHERE id = ?', [status, id]),
};
