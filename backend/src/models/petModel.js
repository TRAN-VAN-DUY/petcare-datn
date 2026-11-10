import { query, queryOne } from '../config/db.js';

const FIELDS = `p.id, p.owner_id, p.name, p.species, p.gender, p.breed, DATE_FORMAT(p.birth_date, '%Y-%m-%d') AS birth_date,
  p.weight_kg, p.identifying_marks, p.is_neutered, p.avatar_url, p.note, p.created_at`;

const values = (d) => [
  d.name, d.species, d.gender, d.breed || null, d.birthDate || null, d.weightKg ?? null,
  d.identifyingMarks || null, d.isNeutered ? 1 : 0, d.avatarUrl || null, d.note || null,
];

export const PetModel = {
  listByOwner: (ownerId) => query(`SELECT ${FIELDS} FROM pets p WHERE p.owner_id = ? ORDER BY p.id`, [ownerId]),

  findById: (id) =>
    queryOne(
      `SELECT ${FIELDS}, u.full_name AS owner_name, u.email AS owner_email, u.phone AS owner_phone, u.address AS owner_address,
       u.avatar_url AS owner_avatar FROM pets p JOIN users u ON u.id = p.owner_id WHERE p.id = ?`,
      [id],
    ),

  async create(ownerId, d) {
    const r = await query(
      `INSERT INTO pets (name, species, gender, breed, birth_date, weight_kg, identifying_marks, is_neutered, avatar_url, note, owner_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...values(d), ownerId],
    );
    return PetModel.findById(r.insertId);
  },

  update: (id, d) =>
    query(
      `UPDATE pets SET name = ?, species = ?, gender = ?, breed = ?, birth_date = ?, weight_kg = ?, identifying_marks = ?,
       is_neutered = ?, avatar_url = ?, note = ? WHERE id = ?`,
      [...values(d), id],
    ),

  // Admin: đổi chủ, xóa (chỉ khi chưa có lịch hẹn), đếm lịch hẹn.
  setOwner: (id, ownerId) => query('UPDATE pets SET owner_id = ? WHERE id = ?', [ownerId, id]),
  remove: (id) => query('DELETE FROM pets WHERE id = ?', [id]),
  async appointmentCount(id) {
    const r = await queryOne('SELECT COUNT(*) AS n FROM appointments WHERE pet_id = ?', [id]);
    return Number(r.n);
  },

  // Admin: tìm theo tên thú cưng hoặc tên chủ
  search: (keyword) =>
    query(
      `SELECT ${FIELDS}, u.full_name AS owner_name, u.email AS owner_email, u.phone AS owner_phone, u.avatar_url AS owner_avatar,
       (SELECT COUNT(*) FROM appointments a WHERE a.pet_id = p.id AND a.status = 'COMPLETED') AS visit_count,
       (SELECT MAX(a.start_at) FROM appointments a WHERE a.pet_id = p.id AND a.status = 'COMPLETED') AS last_visit
       FROM pets p JOIN users u ON u.id = p.owner_id
       ${keyword ? 'WHERE p.name LIKE ? OR u.full_name LIKE ?' : ''} ORDER BY p.id DESC LIMIT 3000`,
      keyword ? [`%${keyword}%`, `%${keyword}%`] : [],
    ),
};
