// Đổi giờ đóng cửa từ 16:00 sang 17:00 cho lịch làm việc đã lưu của bác sĩ và y tá.
// Chỉ đổi ca kết thúc lúc 16:00 (cả ngày 08:00–16:00 và ca chiều 12:00–16:00); ca sáng 08:00–12:00 giữ nguyên.
// Chạy thử (không ghi):  npm run hours:extend
// Ghi thật:              npm run hours:extend -- --apply
import { pool, query } from '../src/config/db.js';
import { env } from '../src/config/env.js';

const apply = process.argv.includes('--apply');
console.log(`Database: ${env.db.user}@${env.db.host}:${env.db.port}/${env.db.database}`);

try {
  const rows = await query(
    `SELECT s.doctor_id, u.full_name, s.weekday, s.start_time, s.end_time
       FROM doctor_schedules s JOIN users u ON u.id = s.doctor_id
      WHERE s.end_time = '16:00:00'
      ORDER BY u.full_name, s.weekday`,
  );
  console.log(`Có ${rows.length} ca kết thúc lúc 16:00.`);
  for (const r of rows) console.log(`  ${r.full_name} · thứ ${r.weekday} · ${r.start_time.slice(0, 5)}–16:00 → 17:00`);

  if (!apply) {
    console.log('\nChạy thử, chưa ghi. Thêm --apply để cập nhật.');
  } else if (rows.length) {
    const res = await query(`UPDATE doctor_schedules SET end_time = '17:00:00' WHERE end_time = '16:00:00'`);
    console.log(`\nĐã cập nhật ${res.affectedRows} ca.`);
  }
} catch (err) {
  console.error('Lỗi:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
