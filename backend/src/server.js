import http from 'node:http';
import { env } from './config/env.js';
import { pool } from './config/db.js';
import { createApp } from './app.js';
import { initSocket } from './sockets/index.js';
import { UserModel } from './models/userModel.js';
import { PaymentService } from './services/paymentService.js';
import { AppointmentService } from './services/appointmentService.js';
import { addMissingColumns } from '../database/migrations.js';

const DB_RETRY_MS = 30 * 1000;
const HOLD_SWEEP_MS = 60 * 1000;

// Mỗi phút: hủy lịch giữ chỗ thanh toán online quá hạn và lịch khách không đến quá 15 phút (trả giờ trống cho bác sĩ).
function sweepAppointments() {
  PaymentService.expireOnlineHolds().catch((err) => console.error('[payment] Không hủy được lịch giữ chỗ quá hạn:', err.message));
  AppointmentService.expireNoShows().catch((err) => console.error('[appointment] Không hủy được lịch khách không đến:', err.message));
}
function startHoldSweeper() {
  sweepAppointments();
  setInterval(sweepAppointments, HOLD_SWEEP_MS).unref();
}

// Kết nối MySQL và tạo Admin đầu tiên. Database chưa sẵn sàng (ví dụ Aiven bản miễn phí tự tắt khi lâu không dùng)
// thì không tắt server: vẫn phục vụ trang web, API báo "cơ sở dữ liệu tạm thời không truy cập được", và thử lại sau.
async function connectDatabase() {
  try {
    await pool.query('SELECT 1');
    // Thêm các cột mới còn thiếu (database tạo từ bản cũ) để deploy code mới không bị lỗi thiếu cột. Chạy lại nhiều lần vẫn an toàn.
    const added = await addMissingColumns(pool, env.db.database);
    if (added.length) console.log(`Đã thêm cột còn thiếu: ${added.join(', ')}`);
    await UserModel.ensureAdmin(env.adminEmail);
    console.log('Đã kết nối cơ sở dữ liệu');
    startHoldSweeper();
  } catch (err) {
    console.error(`Chưa kết nối được cơ sở dữ liệu (${err.code || err.message}). Thử lại sau ${DB_RETRY_MS / 1000} giây.`);
    setTimeout(connectDatabase, DB_RETRY_MS).unref();
  }
}

const server = http.createServer(createApp());
initSocket(server);
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Cổng ${env.port} đang được chương trình khác dùng (có thể backend đã chạy ở terminal khác).`);
    console.error(`Tắt chương trình đó (Ctrl+C) hoặc đổi PORT trong .env. Xem tiến trình đang dùng cổng: lsof -i :${env.port}`);
    process.exit(1);
  }
  throw err;
});
server.listen(env.port, () => {
  console.log(`Backend chạy tại http://localhost:${env.port}`);
  connectDatabase();
});
