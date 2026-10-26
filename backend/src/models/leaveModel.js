import { query, queryOne } from '../config/db.js';

const SELECT = `SELECT l.id, l.doctor_id, u.full_name AS doctor_name, DATE_FORMAT(l.leave_date, '%Y-%m-%d') AS leave_date,
  l.session, l.reason, l.note, l.status, l.reject_reason, l.admin_note, l.created_at, l.reviewed_at, r.full_name AS reviewer_name,
  (SELECT COUNT(*) FROM doctor_leaves w WHERE w.doctor_id = l.doctor_id AND w.status <> 'REJECTED'
     AND YEARWEEK(w.leave_date, 1) = YEARWEEK(l.leave_date, 1)) AS week_count
  FROM doctor_leaves l JOIN users u ON u.id = l.doctor_id LEFT JOIN users r ON r.id = l.reviewed_by`;

export const LeaveModel = {
  create: ({ doctorId, leaveDate, session, reason, note }) =>
    query('INSERT INTO doctor_leaves (doctor_id, leave_date, session, reason, note) VALUES (?, ?, ?, ?, ?)', [
      doctorId, leaveDate, session, reason, note || null,
    ]),

  // Đã có yêu cầu (chưa bị từ chối) cho đúng ngày và buổi này chưa.
  findActiveSame: (doctorId, leaveDate, session) =>
    queryOne(`SELECT id FROM doctor_leaves WHERE doctor_id = ? AND leave_date = ? AND session = ? AND status <> 'REJECTED'`, [
      doctorId, leaveDate, session,
    ]),

  findById: (id) => queryOne(`${SELECT} WHERE l.id = ?`, [id]),

  // Số yêu cầu chưa bị từ chối trong tuần [from, to]
  countActiveInRange: (doctorId, from, to, excludeId = 0) =>
    queryOne(
      `SELECT COUNT(*) AS n FROM doctor_leaves WHERE doctor_id = ? AND leave_date BETWEEN ? AND ? AND status <> 'REJECTED' AND id <> ?`,
      [doctorId, from, to, excludeId],
    ).then((r) => r.n),

  list({ doctorId, status, from, to }) {
    const where = [];
    const params = [];
    if (doctorId) {
      where.push('l.doctor_id = ?');
      params.push(doctorId);
    }
    if (status) {
      where.push('l.status = ?');
      params.push(status);
    }
    if (from && to) {
      where.push('l.leave_date BETWEEN ? AND ?');
      params.push(from, to);
    }
    return query(`${SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY l.leave_date DESC, l.id DESC`, params);
  },

  // Buổi nghỉ đã duyệt của nhiều bác sĩ trong khoảng ngày
  approvedInRange: (doctorIds, from, to) =>
    doctorIds.length
      ? query(
          `SELECT doctor_id, DATE_FORMAT(leave_date, '%Y-%m-%d') AS leave_date, session FROM doctor_leaves
           WHERE doctor_id IN (?) AND leave_date BETWEEN ? AND ? AND status = 'APPROVED'`,
          [doctorIds, from, to],
        )
      : [],

  review: (id, { status, rejectReason, adminNote, reviewerId }) =>
    query('UPDATE doctor_leaves SET status = ?, reject_reason = ?, admin_note = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?', [
      status, rejectReason || null, adminNote || null, reviewerId, id,
    ]),
};
