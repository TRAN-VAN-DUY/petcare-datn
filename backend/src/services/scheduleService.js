import { withTransaction } from '../config/db.js';
import { ScheduleModel } from '../models/scheduleModel.js';
import { LeaveModel } from '../models/leaveModel.js';
import { UserModel } from '../models/userModel.js';
import { AppointmentModel } from '../models/appointmentModel.js';
import { CLINIC_CLOSED_MESSAGE, CLINIC_WORKDAYS, addDays, isValidDateStr, isValidTimeStr, mondayOf, timeToMinutes, toDateTimeStr, todayStr, weekdayOf } from '../utils/time.js';
import { badRequest, conflict, notFound } from '../utils/httpError.js';

// Lịch làm việc một tuần: lịch theo thứ + buổi nghỉ đã duyệt + yêu cầu nghỉ trong tuần.
export async function weekSchedule(doctorIds, weekStartInput) {
  const weekStart = mondayOf(isValidDateStr(weekStartInput) ? weekStartInput : todayStr());
  const weekEnd = addDays(weekStart, 6);
  const [schedules, leaves] = await Promise.all([
    ScheduleModel.getForDoctors(doctorIds),
    LeaveModel.approvedInRange(doctorIds, weekStart, weekEnd),
  ]);
  return {
    weekStart,
    weekEnd,
    doctors: doctorIds.map((id) => ({
      doctorId: id,
      schedule: schedules.get(id),
      approvedLeaves: leaves.filter((l) => l.doctor_id === id),
    })),
  };
}

// Giờ làm việc của bác sĩ theo tuần.
export const ScheduleService = {
  // Bác sĩ xem tuần của mình, kèm mọi yêu cầu nghỉ đã gửi.
  async doctorWeek(doctorId, weekStart) {
    const data = await weekSchedule([doctorId], weekStart);
    const requests = await LeaveModel.list({ doctorId });
    return { ...data, schedule: data.doctors[0].schedule, approvedLeaves: data.doctors[0].approvedLeaves, requests };
  },

  // Y tá, Admin xem tuần của mọi bác sĩ (hoặc một bác sĩ nếu có doctorId), kèm tên bác sĩ.
  async staffWeek({ doctorId, weekStart }) {
    const doctors = await UserModel.listDoctors();
    const ids = doctorId ? doctors.filter((d) => d.id === Number(doctorId)).map((d) => d.id) : doctors.map((d) => d.id);
    const data = await weekSchedule(ids, weekStart);
    const names = new Map(doctors.map((d) => [d.id, d.full_name]));
    return { ...data, doctors: data.doctors.map((d) => ({ ...d, doctorName: names.get(d.doctorId) })) };
  },

  // Admin thay lịch làm việc theo thứ.  body: { days: [{ weekday, startTime, endTime }] }
  async updateDoctorSchedule(doctorId, body) {
    const doctor = await UserModel.findById(doctorId);
    if (!doctor || doctor.role !== 'DOCTOR') throw notFound('Không tìm thấy bác sĩ');
    const days = body.days || [];
    for (const d of days) {
      if (!(d.weekday >= 1 && d.weekday <= 7) || !isValidTimeStr(d.startTime) || !isValidTimeStr(d.endTime)) {
        throw badRequest('Lịch làm việc không hợp lệ');
      }
      if (timeToMinutes(d.startTime) >= timeToMinutes(d.endTime)) throw badRequest('Giờ bắt đầu phải trước giờ kết thúc');
      if (!CLINIC_WORKDAYS.includes(Number(d.weekday))) throw badRequest(CLINIC_CLOSED_MESSAGE);
    }
    // Không để lịch hẹn đã đặt của khách rơi ra ngoài giờ làm mới (bỏ ngày làm, rút ngắn giờ).
    const WD = ['', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
    const outside = (await AppointmentModel.upcomingByDoctor(doctor.id, toDateTimeStr(new Date()))).filter((a) => {
      const work = days.find((d) => Number(d.weekday) === weekdayOf(a.start_at.slice(0, 10)));
      return !work || timeToMinutes(a.start_at.slice(11, 16)) < timeToMinutes(work.startTime) || timeToMinutes(a.end_at.slice(11, 16)) > timeToMinutes(work.endTime);
    });
    if (outside.length) {
      const list = outside.slice(0, 5).map((a) => {
        const d = a.start_at.slice(0, 10);
        return `#${a.id} ${WD[weekdayOf(d)]} ${d.slice(8, 10)}/${d.slice(5, 7)} ${a.start_at.slice(11, 16)}–${a.end_at.slice(11, 16)} (bé ${a.pet_name}, ${a.customer_name})`;
      });
      throw conflict(`Không lưu được: còn ${outside.length} lịch hẹn của khách nằm ngoài lịch làm mới: ${list.join('; ')}${outside.length > 5 ? '…' : ''}. Hãy hủy hoặc chuyển các lịch hẹn đó trước.`);
    }
    await withTransaction((conn) => ScheduleModel.replace(doctor.id, days, conn));
    return (await ScheduleModel.getForDoctors([doctor.id])).get(doctor.id);
  },
};
