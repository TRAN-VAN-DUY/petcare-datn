// Bổ sung cột mới cho database đã tạo từ trước. CREATE TABLE IF NOT EXISTS trong schema.sql không thêm cột vào bảng đã có,
// nên mỗi lần thêm cột vào schema.sql thì thêm một dòng ở đây. Chạy lại nhiều lần vẫn an toàn (chỉ thêm cột còn thiếu).
export const COLUMNS = [
  ['services', 'process_steps', 'TEXT NULL AFTER description'],
  ['services', 'preparation_notes', 'TEXT NULL AFTER process_steps'],
  ['services', 'aftercare_notes', 'TEXT NULL AFTER preparation_notes'],
  ['services', 'target_species', "VARCHAR(20) NOT NULL DEFAULT 'ALL' AFTER aftercare_notes"],
  ['service_reviews', 'reply', 'VARCHAR(1000) NULL AFTER status'],
  ['service_reviews', 'replied_by', 'INT NULL AFTER reply'],
  ['service_reviews', 'replied_at', 'DATETIME NULL AFTER replied_by'],
  ['doctor_leaves', 'note', 'VARCHAR(500) NULL AFTER reason'],
  ['doctor_leaves', 'admin_note', 'VARCHAR(500) NULL AFTER reject_reason'],
  // Đặt lịch qua chatbot: bản nháp đặt lịch của hội thoại, và nguồn tạo lịch hẹn (form web hay chatbot).
  ['conversations', 'booking_draft', 'JSON NULL AFTER bot_fail_count'],
  ['appointments', 'source', "ENUM('WEB','CHAT') NOT NULL DEFAULT 'WEB' AFTER payment_status"],
];

// Bảng thêm sau khi database đã tạo (CREATE TABLE IF NOT EXISTS, chạy lại an toàn).
export const TABLES = [
  ['service_images', `CREATE TABLE IF NOT EXISTS service_images (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    service_id  INT NOT NULL,
    image_url   VARCHAR(500) NOT NULL,
    sort_order  INT NOT NULL DEFAULT 0,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_service_image (service_id, sort_order),
    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
  )`],
];

export async function addMissingColumns(conn, dbName) {
  const added = [];
  for (const [table, sql] of TABLES) {
    const [rows] = await conn.query('SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?', [dbName, table]);
    if (!rows.length) {
      await conn.query(sql);
      added.push(table);
    }
  }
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
