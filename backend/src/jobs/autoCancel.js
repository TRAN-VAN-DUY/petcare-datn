import { env } from '../config/env.js';
import { AppointmentService } from '../services/appointmentService.js';

// Mỗi phút hủy các lịch hẹn đã quá giờ hẹn AUTO_CANCEL_MINUTES phút (mặc định 15) mà khách chưa check-in.
const INTERVAL_MS = 60 * 1000;

export function startAutoCancelJob() {
  const run = async () => {
    try {
      const n = await AppointmentService.autoCancelNoShow(env.autoCancelMinutes);
      if (n) console.log(`[auto-cancel] Đã hủy ${n} lịch hẹn quá ${env.autoCancelMinutes} phút chưa check-in`);
    } catch (err) {
      console.error('[auto-cancel] Lỗi:', err.code || err.message);
    }
  };
  run();
  setInterval(run, INTERVAL_MS).unref();
}
