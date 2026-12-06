import { query } from '../config/db.js';
import { CLINIC_WORKDAYS } from '../utils/time.js';

// Lịch mặc định: thứ Hai đến thứ Sáu, 08:00–17:00, thứ Bảy và Chủ nhật nghỉ.
export const DEFAULT_SCHEDULE = CLINIC_WORKDAYS.map((weekday) => ({ weekday, start_time: '08:00', end_time: '17:00' }));

export const ScheduleModel = {
  // Trả về Map doctorId -> [{weekday, start_time, end_time}] (dùng lịch mặc định nếu bác sĩ chưa có).
  async getForDoctors(doctorIds) {
    const map = new Map(doctorIds.map((id) => [id, DEFAULT_SCHEDULE]));
    if (!doctorIds.length) return map;
    const rows = await query(
      `SELECT doctor_id, weekday, TIME_FORMAT(start_time, '%H:%i') AS start_time, TIME_FORMAT(end_time, '%H:%i') AS end_time
       FROM doctor_schedules WHERE doctor_id IN (?) ORDER BY weekday`,
      [doctorIds],
    );
    const custom = new Map();
    rows.forEach((r) => {
      if (!custom.has(r.doctor_id)) custom.set(r.doctor_id, []);
      custom.get(r.doctor_id).push({ weekday: r.weekday, start_time: r.start_time, end_time: r.end_time });
    });
    custom.forEach((v, k) => map.set(k, v));
    return map;
  },

  // Ghi đè lịch tuần của bác sĩ. days: [{weekday, startTime, endTime}] (thứ không có = nghỉ).
  async replace(doctorId, days, conn) {
    await conn.query('DELETE FROM doctor_schedules WHERE doctor_id = ?', [doctorId]);
    for (const d of days) {
      await conn.query('INSERT INTO doctor_schedules (doctor_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?)', [
        doctorId, d.weekday, d.startTime, d.endTime,
      ]);
    }
  },
};
