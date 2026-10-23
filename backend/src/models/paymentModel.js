import { query, queryOne } from '../config/db.js';

export const PaymentModel = {
  create: ({ appointmentId, orderCode, amount, method, checkoutUrl, qrCode }) =>
    query(
      'INSERT INTO payments (appointment_id, order_code, amount, method, checkout_url, qr_code) VALUES (?, ?, ?, ?, ?, ?)',
      [appointmentId, orderCode, amount, method, checkoutUrl, qrCode],
    ),

  findByOrderCode: (orderCode) => queryOne('SELECT * FROM payments WHERE order_code = ?', [orderCode]),

  latestPendingByAppointment: (appointmentId) =>
    queryOne("SELECT * FROM payments WHERE appointment_id = ? AND status = 'PENDING' ORDER BY id DESC LIMIT 1", [appointmentId]),

  // Trả về true nếu lần này mới chuyển sang PAID
  markPaid: (id, { reference, confirmedBy }) =>
    query("UPDATE payments SET status = 'PAID', reference = ?, confirmed_by = ?, paid_at = NOW() WHERE id = ? AND status = 'PENDING'", [
      reference || null, confirmedBy || null, id,
    ]).then((r) => r.affectedRows === 1),

  cancelPendingByAppointment: (appointmentId) =>
    query("UPDATE payments SET status = 'CANCELLED' WHERE appointment_id = ? AND status = 'PENDING'", [appointmentId]),

  recordManual: ({ appointmentId, orderCode, amount, confirmedBy }) =>
    query(
      "INSERT INTO payments (appointment_id, order_code, amount, method, status, confirmed_by, paid_at) VALUES (?, ?, ?, 'COUNTER', 'PAID', ?, NOW())",
      [appointmentId, orderCode, amount, confirmedBy],
    ),
};
