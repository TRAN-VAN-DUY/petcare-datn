import { query, queryOne } from '../config/db.js';

const SELECT = `SELECT r.id, r.appointment_id, r.pet_id, r.doctor_id, d.full_name AS doctor_name, r.notes, r.health_status,
  r.weight_kg, r.created_at, r.updated_at, a.start_at, a.payment_status, p.name AS pet_name, o.full_name AS owner_name
  FROM medical_records r
  JOIN appointments a ON a.id = r.appointment_id
  JOIN users d ON d.id = r.doctor_id
  JOIN pets p ON p.id = r.pet_id
  JOIN users o ON o.id = p.owner_id`;

export const MedicalRecordModel = {
  findByAppointment: (appointmentId) => queryOne(`${SELECT} WHERE r.appointment_id = ?`, [appointmentId]),

  listByPet: (petId) => query(`${SELECT} WHERE r.pet_id = ? ORDER BY a.start_at DESC`, [petId]),

  upsert: ({ appointmentId, petId, doctorId, notes, healthStatus, weightKg }) =>
    query(
      `INSERT INTO medical_records (appointment_id, pet_id, doctor_id, notes, health_status, weight_kg) VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE notes = VALUES(notes), health_status = VALUES(health_status), weight_kg = VALUES(weight_kg)`,
      [appointmentId, petId, doctorId, notes, healthStatus || null, weightKg ?? null],
    ),

  // Y tá: tra cứu theo tên chủ, tên thú cưng, mã hồ sơ, ngày, bác sĩ, trạng thái thanh toán
  search({ keyword, doctorId, paymentStatus, from, to }) {
    const where = [];
    const params = [];
    if (keyword) {
      where.push('(o.full_name LIKE ? OR p.name LIKE ? OR r.id = ?)');
      params.push(`%${keyword}%`, `%${keyword}%`, Number(keyword) || 0);
    }
    if (doctorId) {
      where.push('r.doctor_id = ?');
      params.push(doctorId);
    }
    if (paymentStatus) {
      where.push('a.payment_status = ?');
      params.push(paymentStatus);
    }
    if (from) {
      where.push('a.start_at >= ?');
      params.push(`${from} 00:00:00`);
    }
    if (to) {
      where.push('a.start_at <= ?');
      params.push(`${to} 23:59:59`);
    }
    return query(`${SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY a.start_at DESC LIMIT 200`, params);
  },
};
