import { query, queryOne } from '../config/db.js';

const PUBLIC_FIELDS = `id, email, google_id, full_name, avatar_url, phone, address, role, status,
  experience_years, achievements, created_at`;

const U_FIELDS = PUBLIC_FIELDS.split(',').map((f) => `u.${f.trim()}`).join(', ');

// Số liệu cho trang quản lý tài khoản: khách (thú cưng, lịch hẹn, chi tiêu, đánh giá), bác sĩ (lịch hẹn, điểm đánh giá).
const STATS = `
  (SELECT COUNT(*) FROM pets p WHERE p.owner_id = u.id) AS pet_count,
  (SELECT COUNT(*) FROM appointments a WHERE a.user_id = u.id) AS appointment_count,
  (SELECT MAX(a.start_at) FROM appointments a WHERE a.user_id = u.id AND a.status = 'COMPLETED') AS last_visit,
  (SELECT COALESCE(SUM(a.total_amount), 0) FROM appointments a WHERE a.user_id = u.id AND a.payment_status = 'PAID') AS total_paid,
  (SELECT COUNT(*) FROM service_reviews r WHERE r.user_id = u.id) AS review_count,
  (SELECT COUNT(*) FROM appointments a WHERE a.doctor_id = u.id AND a.status = 'COMPLETED') AS doctor_completed_count,
  (SELECT COUNT(*) FROM appointments a WHERE a.doctor_id = u.id AND a.status IN ('BOOKED','CHECKED_IN','IN_PROGRESS')) AS doctor_upcoming_count,
  (SELECT ROUND(AVG(r.rating), 1) FROM service_reviews r JOIN appointments a ON a.id = r.appointment_id
     WHERE a.doctor_id = u.id AND r.status = 'VISIBLE') AS doctor_rating`;

export const UserModel = {
  findById: (id) => queryOne(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [id]),

  findByGoogleId: (googleId) => queryOne(`SELECT ${PUBLIC_FIELDS} FROM users WHERE google_id = ?`, [googleId]),

  findByEmail: (email) => queryOne(`SELECT ${PUBLIC_FIELDS} FROM users WHERE email = ?`, [email.toLowerCase()]),

  async createGoogleUser({ email, fullName, avatarUrl, googleId }) {
    const r = await query(
      `INSERT INTO users (email, google_id, full_name, avatar_url, role, status) VALUES (?, ?, ?, ?, 'CUSTOMER', 'ACTIVE')`,
      [email.toLowerCase(), googleId, fullName || '', avatarUrl || null],
    );
    return UserModel.findById(r.insertId);
  },

  updateGoogleId: (id, googleId) => query('UPDATE users SET google_id = ? WHERE id = ?', [googleId, id]),

  // Bổ sung ảnh đại diện và tên từ Google cho tài khoản tạo sẵn (Admin từ ADMIN_EMAIL, nhân viên do Admin tạo).
  // Chỉ điền khi đang trống hoặc là tên mặc định, không ghi đè thông tin người dùng đã tự sửa.
  fillFromGoogle: (id, { fullName, avatarUrl }) =>
    query(
      `UPDATE users SET
         avatar_url = IF(avatar_url IS NULL OR avatar_url = '', ?, avatar_url),
         full_name = IF(full_name IS NULL OR full_name IN ('', 'Admin', 'Quản trị viên'), ?, full_name)
       WHERE id = ?`,
      [avatarUrl || null, fullName || '', id],
    ),

  // Tạo Admin đầu tiên nếu chưa có (gắn google_id ở lần đăng nhập đầu).
  async ensureAdmin(email) {
    if (!email) return;
    const existing = await UserModel.findByEmail(email);
    if (!existing) {
      await query(`INSERT INTO users (email, full_name, role) VALUES (?, 'Admin', 'ADMIN')`, [email]);
    } else if (existing.role !== 'ADMIN') {
      await query(`UPDATE users SET role = 'ADMIN' WHERE id = ?`, [existing.id]);
    }
  },

  updateProfile: (id, { fullName, phone, address, avatarUrl }) =>
    query('UPDATE users SET full_name = ?, phone = ?, address = ?, avatar_url = ? WHERE id = ?', [
      fullName, phone || null, address || null, avatarUrl || null, id,
    ]),

  // Bác sĩ tự sửa hồ sơ: thêm số năm kinh nghiệm và thành tựu (hiển thị ở trang chủ, trang đặt lịch).
  updateDoctorProfile: (id, { fullName, phone, address, avatarUrl, experienceYears, achievements }) =>
    query('UPDATE users SET full_name = ?, phone = ?, address = ?, avatar_url = ?, experience_years = ?, achievements = ? WHERE id = ?', [
      fullName, phone || null, address || null, avatarUrl || null, experienceYears ?? null, achievements || null, id,
    ]),

  updateContact: (conn, id, { phone, address }) =>
    conn.query('UPDATE users SET phone = ?, address = ? WHERE id = ?', [phone, address, id]),

  setStatus: (id, status) => query('UPDATE users SET status = ? WHERE id = ?', [status, id]),

  // Danh sách tài khoản cho trang quản trị, kèm số liệu tổng hợp (STATS).
  list({ roles, keyword, status, limit = 2000, offset = 0 }) {
    const where = ['u.role IN (?)'];
    const params = [roles];
    if (keyword) {
      where.push('(u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }
    if (status) {
      where.push('u.status = ?');
      params.push(status);
    }
    params.push(Number(limit), Number(offset));
    return query(`SELECT ${U_FIELDS}, ${STATS} FROM users u WHERE ${where.join(' AND ')} ORDER BY u.id DESC LIMIT ? OFFSET ?`, params);
  },

  async createStaff({ email, fullName, phone, role, experienceYears, achievements, avatarUrl }) {
    const r = await query(
      `INSERT INTO users (email, full_name, phone, role, experience_years, achievements, avatar_url) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [email.toLowerCase(), fullName, phone || null, role, experienceYears ?? null, achievements || null, avatarUrl || null],
    );
    return UserModel.findById(r.insertId);
  },

  updateStaff: (id, { fullName, phone, role, experienceYears, achievements, avatarUrl, status }) =>
    query(
      `UPDATE users SET full_name = ?, phone = ?, role = ?, experience_years = ?, achievements = ?, avatar_url = ?, status = ? WHERE id = ?`,
      [fullName, phone || null, role, experienceYears ?? null, achievements || null, avatarUrl || null, status, id],
    ),

  // Số Admin đang hoạt động, không tính tài khoản id (kiểm tra trước khi hạ quyền hoặc khóa một Admin).
  async countActiveAdminsExcept(id) {
    const [{ n }] = await query("SELECT COUNT(*) AS n FROM users WHERE role = 'ADMIN' AND status = 'ACTIVE' AND id <> ?", [id]);
    return n;
  },

  listDoctors: ({ activeOnly = true } = {}) =>
    query(
      `SELECT id, full_name, avatar_url, experience_years, achievements FROM users
       WHERE role = 'DOCTOR' ${activeOnly ? "AND status = 'ACTIVE'" : ''} ORDER BY full_name`,
    ),
};
