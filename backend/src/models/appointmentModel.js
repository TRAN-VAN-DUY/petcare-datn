import { query, queryOne } from '../config/db.js';

const SELECT = `SELECT a.id, a.user_id, a.pet_id, a.doctor_id, a.start_at, a.end_at, a.total_duration, a.total_amount,
  a.status, a.payment_method, a.payment_status, a.source, a.cancel_reason, a.note, a.created_at,
  p.name AS pet_name, p.species AS pet_species, p.gender AS pet_gender, p.breed AS pet_breed,
  DATE_FORMAT(p.birth_date, '%Y-%m-%d') AS pet_birth_date, p.weight_kg AS pet_weight_kg,
  p.identifying_marks AS pet_identifying_marks, p.is_neutered AS pet_is_neutered,
  p.avatar_url AS pet_avatar_url, p.note AS pet_note, d.full_name AS doctor_name,
  c.full_name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
  (SELECT COUNT(*) FROM service_reviews r WHERE r.appointment_id = a.id) AS review_count
  FROM appointments a
  JOIN pets p ON p.id = a.pet_id
  JOIN users d ON d.id = a.doctor_id
  JOIN users c ON c.id = a.user_id`;

export const AppointmentModel = {
  findById: (id) => queryOne(`${SELECT} WHERE a.id = ?`, [id]),

  // Dịch vụ của nhiều lịch hẹn một lần (hồ sơ khám bệnh của thú cưng).
  servicesOf: (appointmentIds) =>
    appointmentIds.length
      ? query(
          `SELECT id, appointment_id, service_id, service_name, price, duration_minutes, is_done, done_at FROM appointment_services
           WHERE appointment_id IN (?) ORDER BY id`,
          [appointmentIds],
        )
      : [],

  services: (appointmentId) =>
    query(
      `SELECT id, service_id, service_name, price, duration_minutes, is_done, done_at FROM appointment_services
       WHERE appointment_id = ? ORDER BY id`,
      [appointmentId],
    ),

  // Bộ lọc dùng chung cho khách, bác sĩ, y tá, admin.
  // hideHolds: bỏ các lịch giữ chỗ đã hủy (thanh toán online, chưa trả tiền, đã hủy: khách đóng mã QR hoặc quá hạn).
  // Lịch online chỉ được đặt khi đã trả tiền nên các lịch này chưa từng là lịch hẹn thật, khách không cần thấy.
  list({ userId, doctorId, petId, status, from, to, keyword, hideHolds = false, limit }) {
    const where = [];
    const params = [];
    const add = (sql, ...v) => {
      where.push(sql);
      params.push(...v);
    };
    if (hideHolds) add("NOT (a.status = 'CANCELLED' AND a.payment_method = 'ONLINE' AND a.payment_status = 'UNPAID')");
    if (userId) add('a.user_id = ?', userId);
    if (doctorId) add('a.doctor_id = ?', doctorId);
    if (petId) add('a.pet_id = ?', petId);
    if (status) add('a.status = ?', status);
    if (from) add('a.start_at >= ?', `${from} 00:00:00`);
    if (to) add('a.start_at <= ?', `${to} 23:59:59`);
    if (keyword) add('(c.full_name LIKE ? OR p.name LIKE ?)', `%${keyword}%`, `%${keyword}%`);
    // Không giới hạn số dòng: bác sĩ, y tá, admin cần thấy đủ lịch của mọi tuần. Chỉ cắt khi nơi gọi truyền limit.
    const lim = Number(limit) > 0 ? ` LIMIT ${Math.floor(Number(limit))}` : '';
    return query(`${SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY a.start_at DESC${lim}`, params);
  },

  // Lịch hẹn còn hiệu lực của các bác sĩ trong một ngày (để tính giờ rảnh).
  // Truyền conn khi đang trong transaction đặt lịch để khóa các dòng này (FOR UPDATE).
  // Lịch hẹn chưa hủy của một thú cưng chồng lên khoảng [startAt, endAt) (kiểm tra trùng lịch của bệnh nhân).
  // excludeId: bỏ qua chính lịch hẹn đang đổi giờ.
  async activeByPetOverlapping(petId, startAt, endAt, conn, excludeId = 0) {
    const sql = `SELECT id, start_at, end_at FROM appointments
      WHERE pet_id = ? AND status <> 'CANCELLED' AND start_at < ? AND end_at > ? AND id <> ?`;
    const params = [petId, endAt, startAt, excludeId];
    if (!conn) return query(sql, params);
    const [rows] = await conn.query(sql, params);
    return rows;
  },

  // Admin đổi ngày giờ, bác sĩ của lịch hẹn.
  reschedule: (conn, id, { doctorId, startAt, endAt }) =>
    conn.query('UPDATE appointments SET doctor_id = ?, start_at = ?, end_at = ? WHERE id = ?', [doctorId, startAt, endAt, id]),

  // Lịch hẹn sắp tới chưa hủy, chưa xong của một bác sĩ (kiểm tra khi Admin sửa lịch làm việc).
  upcomingByDoctor: (doctorId, fromDateTime) =>
    query(
      `SELECT a.id, a.start_at, a.end_at, p.name AS pet_name, c.full_name AS customer_name FROM appointments a
       JOIN pets p ON p.id = a.pet_id JOIN users c ON c.id = a.user_id
       WHERE a.doctor_id = ? AND a.status IN ('BOOKED','CHECKED_IN','IN_PROGRESS') AND a.start_at >= ? ORDER BY a.start_at`,
      [doctorId, fromDateTime],
    ),

  async activeByDoctorsOnDate(doctorIds, date, conn) {
    if (!doctorIds.length) return [];
    const sql = `SELECT id, doctor_id, start_at, end_at FROM appointments
      WHERE doctor_id IN (?) AND status <> 'CANCELLED' AND start_at < ? AND end_at > ?`;
    const params = [doctorIds, `${date} 23:59:59`, `${date} 00:00:00`];
    if (!conn) return query(sql, params);
    const [rows] = await conn.query(`${sql} FOR UPDATE`, params);
    return rows;
  },

  async create(conn, a, services) {
    const [r] = await conn.query(
      `INSERT INTO appointments (user_id, pet_id, doctor_id, start_at, end_at, total_duration, total_amount, payment_method, note, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [a.userId, a.petId, a.doctorId, a.startAt, a.endAt, a.totalDuration, a.totalAmount, a.paymentMethod, a.note || null,
        a.source === 'CHAT' ? 'CHAT' : 'WEB'],
    );
    for (const s of services) {
      await conn.query(
        'INSERT INTO appointment_services (appointment_id, service_id, service_name, price, duration_minutes) VALUES (?, ?, ?, ?, ?)',
        [r.insertId, s.id, s.name, s.price, s.duration_minutes],
      );
    }
    return r.insertId;
  },

  // Phòng khám hủy lịch chưa khám (ví dụ bác sĩ được duyệt nghỉ): chỉ hủy khi lịch còn BOOKED/CHECKED_IN,
  // điều kiện nằm trong câu UPDATE nên lịch vừa chuyển sang khám ở nơi khác không bị hủy nhầm. Trả về true nếu đã hủy.
  async cancelIfNotStarted(id, cancelReason) {
    const r = await query(
      "UPDATE appointments SET status = 'CANCELLED', cancel_reason = ? WHERE id = ? AND status IN ('BOOKED','CHECKED_IN')",
      [cancelReason, id],
    );
    return r.affectedRows === 1;
  },

  setStatus: (id, status, cancelReason = null) =>
    query('UPDATE appointments SET status = ?, cancel_reason = COALESCE(?, cancel_reason) WHERE id = ?', [status, cancelReason, id]),

  // Khách đóng mã QR khi chưa trả tiền: xóa hẳn lịch hẹn vừa tạo cùng dữ liệu đi kèm (trong transaction).
  async deleteUnpaid(conn, id) {
    for (const table of ['notifications', 'payments', 'appointment_services']) {
      await conn.query(`DELETE FROM ${table} WHERE appointment_id = ?`, [id]);
    }
    await conn.query("DELETE FROM appointments WHERE id = ? AND payment_status = 'UNPAID'", [id]);
  },

  // Đánh dấu đã thanh toán; trả về true nếu lần này mới đổi (tránh xử lý trùng).
  // Lịch đã hủy (ví dụ khách đóng mã QR rồi tiền mới về) thì không đổi, để không gửi mail "thanh toán thành công" cho lịch đã hủy.
  markPaid: (id) =>
    query("UPDATE appointments SET payment_status = 'PAID' WHERE id = ? AND payment_status = 'UNPAID' AND status <> 'CANCELLED'", [id]).then(
      (r) => r.affectedRows === 1,
    ),

  // Lịch đang chờ khách đến (BOOKED, chưa check-in) mà đã quá giờ hẹn `minutes` phút: khách không đến.
  overdueBooked: (minutes) =>
    query(
      `SELECT id, start_at, start_at >= NOW() - INTERVAL 1 DAY AS recent FROM appointments
       WHERE status = 'BOOKED' AND start_at < NOW() - INTERVAL ? MINUTE`,
      [Number(minutes)],
    ),

  // Lịch giữ chỗ thanh toán online đã quá hạn: chưa trả tiền và mã QR mới nhất đã tạo quá `minutes` phút
  // (khách đóng tab, tắt máy... mà không bấm dấu X nên lịch chưa được hủy).
  expiredOnlineHolds: (minutes) =>
    query(
      `SELECT a.id FROM appointments a JOIN payments p ON p.appointment_id = a.id AND p.status = 'PENDING' AND p.method = 'ONLINE'
       WHERE a.payment_method = 'ONLINE' AND a.payment_status = 'UNPAID' AND a.status = 'BOOKED'
       GROUP BY a.id HAVING MAX(p.created_at) < NOW() - INTERVAL ? MINUTE`,
      [Number(minutes)],
    ).then((rows) => rows.map((r) => r.id)),

  setServicesDone: (appointmentId, doneIds) =>
    query(
      `UPDATE appointment_services SET is_done = IF(id IN (?), 1, 0), done_at = IF(id IN (?), COALESCE(done_at, NOW()), NULL)
       WHERE appointment_id = ?`,
      [doneIds.length ? doneIds : [0], doneIds.length ? doneIds : [0], appointmentId],
    ),
};
