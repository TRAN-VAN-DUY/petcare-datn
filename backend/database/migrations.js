// Bổ sung cột mới cho database đã tạo từ trước. CREATE TABLE IF NOT EXISTS trong schema.sql không thêm cột vào bảng đã có,
// nên mỗi lần thêm cột vào schema.sql thì thêm một dòng ở đây. Chạy lại nhiều lần vẫn an toàn (chỉ thêm cột còn thiếu).
export const COLUMNS = [
  ['services', 'process_steps', 'TEXT NULL AFTER description'],
  ['services', 'preparation_notes', 'TEXT NULL AFTER process_steps'],
  ['doctor_leaves', 'note', 'VARCHAR(500) NULL AFTER reason'],
  ['doctor_leaves', 'admin_note', 'VARCHAR(500) NULL AFTER reject_reason'],
  // Đặt lịch qua chatbot: bản nháp đặt lịch của hội thoại, và nguồn tạo lịch hẹn (form web hay chatbot).
  ['conversations', 'booking_draft', 'JSON NULL AFTER bot_fail_count'],
  ['appointments', 'source', "ENUM('WEB','CHAT') NOT NULL DEFAULT 'WEB' AFTER payment_status"],
];

export async function addMissingColumns(conn, dbName) {
  const added = [];
  for (const [table, column, definition] of COLUMNS) {
    const [rows] = await conn.query(
      'SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?',
      [dbName, table, column],
    );
    if (!rows.length) {
      await conn.query(`ALTER TABLE \`${dbName}\`.\`${table}\` ADD COLUMN \`${column}\` ${definition}`);
      added.push(`${table}.${column}`);
    }
  }
  return added;
}
