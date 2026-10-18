import { query, queryOne } from '../config/db.js';

const PUBLIC_FIELDS = `id, email, google_id, full_name, avatar_url, phone, address, role, status,
  experience_years, achievements, created_at`;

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

  updateContact: (conn, id, { phone, address }) =>
    conn.query('UPDATE users SET phone = ?, address = ? WHERE id = ?', [phone, address, id]),

  setStatus: (id, status) => query('UPDATE users SET status = ? WHERE id = ?', [status, id]),

  list({ roles, keyword, status, limit = 50, offset = 0 }) {
    const where = ['role IN (?)'];
    const params = [roles];
    if (keyword) {
      where.push('(full_name LIKE ? OR email LIKE ? OR phone LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }
    if (status) {
      where.push('status = ?');
      params.push(status);
    }
    params.push(Number(limit), Number(offset));
    return query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE ${where.join(' AND ')} ORDER BY id DESC LIMIT ? OFFSET ?`, params);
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

  listDoctors: ({ activeOnly = true } = {}) =>
    query(
      `SELECT id, full_name, avatar_url, experience_years, achievements FROM users
       WHERE role = 'DOCTOR' ${activeOnly ? "AND status = 'ACTIVE'" : ''} ORDER BY full_name`,
    ),
};
