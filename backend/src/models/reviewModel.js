import { query, queryOne } from '../config/db.js';

const SELECT = `SELECT r.id, r.appointment_id, r.service_id, s.name AS service_name, r.user_id, u.full_name AS customer_name,
  u.avatar_url AS customer_avatar, u.email AS customer_email, p.name AS pet_name, p.species AS pet_species,
  d.full_name AS doctor_name, r.rating, r.comment, r.status, r.reply, r.replied_by, rb.full_name AS replied_by_name, r.replied_at,
  r.created_at, r.updated_at
  FROM service_reviews r
  JOIN services s ON s.id = r.service_id
  JOIN users u ON u.id = r.user_id
  JOIN appointments a ON a.id = r.appointment_id
  JOIN pets p ON p.id = a.pet_id
  JOIN users d ON d.id = a.doctor_id
  LEFT JOIN users rb ON rb.id = r.replied_by`;

// Cách sắp xếp đánh giá công khai. Giá trị lạ thì dùng newest.
const SORTS = {
  newest: 'r.created_at DESC, r.id DESC',
  oldest: 'r.created_at ASC, r.id ASC',
  highest: 'r.rating DESC, r.created_at DESC, r.id DESC',
  lowest: 'r.rating ASC, r.created_at DESC, r.id DESC',
};

// Điều kiện lọc đánh giá công khai: rating 1–5 (bỏ qua nếu không hợp lệ), withComment chỉ lấy đánh giá có nhận xét.
const visibleFilter = (serviceId, { rating, withComment } = {}) => {
  const where = ["r.service_id = ?", "r.status = 'VISIBLE'"];
  const params = [serviceId];
  const star = Number(rating);
  if (Number.isInteger(star) && star >= 1 && star <= 5) {
    where.push('r.rating = ?');
    params.push(star);
  }
  if (withComment) where.push("TRIM(COALESCE(r.comment, '')) <> ''");
  return { where: where.join(' AND '), params };
};

export const ReviewModel = {
  SORTS: Object.keys(SORTS),

  // Đánh giá công khai của một dịch vụ (chỉ VISIBLE), có lọc theo sao và sắp xếp.
  listVisibleByService(serviceId, { limit = 20, offset = 0, rating, withComment, sort = 'newest' } = {}) {
    const { where, params } = visibleFilter(serviceId, { rating, withComment });
    const orderBy = SORTS[sort] || SORTS.newest;
    return query(`${SELECT} WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`, [...params, Number(limit), Number(offset)]);
  },

  // Tổng số đánh giá khớp bộ lọc (để phân trang).
  async countVisibleByService(serviceId, filter = {}) {
    const { where, params } = visibleFilter(serviceId, filter);
    const row = await queryOne(`SELECT COUNT(*) AS n FROM service_reviews r WHERE ${where}`, params);
    return Number(row?.n || 0);
  },

  // Điểm trung bình, tổng số, số lượt theo từng mức sao, số đánh giá có nhận xét, tỉ lệ 4–5 sao (chỉ VISIBLE).
  async summaryByService(serviceId) {
    const rows = await query(
      `SELECT rating, COUNT(*) AS n, SUM(comment IS NOT NULL AND comment <> '') AS with_comment
       FROM service_reviews WHERE service_id = ? AND status = 'VISIBLE' GROUP BY rating`,
      [serviceId],
    );
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let withComment = 0;
    rows.forEach((r) => {
      distribution[r.rating] = Number(r.n);
      withComment += Number(r.with_comment);
    });
    const count = Object.values(distribution).reduce((a, b) => a + b, 0);
    const sum = Object.entries(distribution).reduce((acc, [star, n]) => acc + Number(star) * n, 0);
    return {
      average: count ? Math.round((sum / count) * 10) / 10 : null,
      count,
      distribution,
      withComment,
      satisfiedPercent: count ? Math.round(((distribution[4] + distribution[5]) / count) * 100) : null,
    };
  },

  // Đánh giá của một khách (chatbot: hồ sơ của chính khách).
  listByUser: (userId) => query(`${SELECT} WHERE r.user_id = ? ORDER BY r.id DESC`, [userId]),

  listByAppointment: (appointmentId) => query(`${SELECT} WHERE r.appointment_id = ? ORDER BY r.id`, [appointmentId]),

  // Lưu hoặc sửa đánh giá của một dịch vụ trong lịch hẹn. Sửa không làm hiện lại nhận xét Admin đã ẩn.
  upsert: ({ appointmentId, serviceId, userId, rating, comment }) =>
    query(
      `INSERT INTO service_reviews (appointment_id, service_id, user_id, rating, comment) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment)`,
      [appointmentId, serviceId, userId, rating, comment || null],
    ),

  // Admin: lọc theo dịch vụ, số sao, trạng thái, đã/chưa phản hồi, tìm theo tên khách hoặc nội dung.
  search({ serviceId, rating, status, replied, keyword, limit = 2000 }) {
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
    if (replied === '1') where.push('r.reply IS NOT NULL');
    if (replied === '0') where.push('r.reply IS NULL');
    if (keyword) {
      where.push('(u.full_name LIKE ? OR u.email LIKE ? OR r.comment LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }
    params.push(Number(limit));
    return query(`${SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY r.created_at DESC LIMIT ?`, params);
  },

  findById: (id) => queryOne(`${SELECT} WHERE r.id = ?`, [id]),

  setStatus: (id, status) => query('UPDATE service_reviews SET status = ? WHERE id = ?', [status, id]),

  // Lưu hoặc xóa (reply = null) phản hồi của phòng khám. Không đổi updated_at để giữ mốc thời gian khách sửa đánh giá.
  setReply: (id, reply, userId) =>
    query(
      `UPDATE service_reviews SET reply = ?, replied_by = ?, replied_at = IF(? IS NULL, NULL, NOW()), updated_at = updated_at
       WHERE id = ?`,
      [reply, reply ? userId : null, reply, id],
    ),
};
