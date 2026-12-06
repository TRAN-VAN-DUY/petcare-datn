import { UserModel } from '../models/userModel.js';
import { ScheduleModel } from '../models/scheduleModel.js';
import { LeaveModel } from '../models/leaveModel.js';
import { AppointmentModel } from '../models/appointmentModel.js';
import { SESSION_RANGES, isClinicWorkday, minutesToTime, timeToMinutes, weekdayOf, todayStr } from '../utils/time.js';

export const SLOT_STEP_MINUTES = 30;

const overlaps = (aStart, aEnd, bStart, bEnd) => aStart < bEnd && bStart < aEnd;
const minutesOfDateTime = (dt) => timeToMinutes(dt.slice(11, 16));

// Dữ liệu cần để kiểm tra rảnh của các bác sĩ trong một ngày.
async function loadDay(date, conn) {
  const doctors = await UserModel.listDoctors();
  const ids = doctors.map((d) => d.id);
  const [schedules, leaves, appts] = await Promise.all([
    ScheduleModel.getForDoctors(ids),
    LeaveModel.approvedInRange(ids, date, date),
    AppointmentModel.activeByDoctorsOnDate(ids, date, conn),
  ]);
  return { doctors, schedules, leaves, appts };
}

// Bác sĩ có rảnh suốt [start, start + duration) không.
function isFree(day, doctorId, date, startMin, duration, excludeAppointmentId) {
  const endMin = startMin + duration;
  // Thứ Bảy, Chủ nhật phòng khám nghỉ: không bác sĩ nào nhận lịch, dù lịch tuần có ghi giờ làm.
  if (!isClinicWorkday(date)) return false;
  const wd = weekdayOf(date);
  const work = day.schedules.get(doctorId).find((s) => s.weekday === wd);
  if (!work || startMin < timeToMinutes(work.start_time) || endMin > timeToMinutes(work.end_time)) return false;

  const onLeave = day.leaves.some((l) => {
    if (l.doctor_id !== doctorId || l.leave_date !== date) return false;
    const [ls, le] = SESSION_RANGES[l.session];
    return overlaps(startMin, endMin, ls, le);
  });
  if (onLeave) return false;

  return !day.appts.some(
    (a) =>
      a.doctor_id === doctorId &&
      a.id !== excludeAppointmentId &&
      overlaps(startMin, endMin, minutesOfDateTime(a.start_at), minutesOfDateTime(a.end_at)),
  );
}

// Không cho đặt giờ đã qua.
function isPast(date, startMin) {
  const today = todayStr();
  if (date < today) return true;
  if (date > today) return false;
  const now = new Date();
  return startMin <= now.getHours() * 60 + now.getMinutes();
}

export const AvailabilityService = {
  // Danh sách bác sĩ nhận được toàn bộ khoảng thời gian. excludeAppointmentId: bỏ qua lịch hẹn đang đổi giờ.
  async freeDoctors(date, startTime, duration, conn, excludeAppointmentId) {
    const startMin = timeToMinutes(startTime);
    if (!isClinicWorkday(date) || isPast(date, startMin)) return [];
    const day = await loadDay(date, conn);
    return day.doctors.filter((d) => isFree(day, d.id, date, startMin, duration, excludeAppointmentId));
  },

  // Giờ bắt đầu còn trống của TỪNG bác sĩ trong một ngày (chatbot: "bác sĩ X tuần sau trống hôm nào").
  // Trả về Map doctorId -> ['08:00', '08:30', ...]. doctorIds: chỉ tính các bác sĩ này (bỏ trống: tất cả).
  async freeTimesByDoctor(date, duration, doctorIds) {
    const day = await loadDay(date);
    const doctors = doctorIds?.length ? day.doctors.filter((d) => doctorIds.includes(d.id)) : day.doctors;
    const result = new Map(doctors.map((d) => [d.id, []]));
    for (let m = timeToMinutes('08:00'); m + duration <= timeToMinutes('17:00'); m += SLOT_STEP_MINUTES) {
      if (isPast(date, m)) continue;
      doctors.forEach((d) => isFree(day, d.id, date, m, duration) && result.get(d.id).push(minutesToTime(m)));
    }
    return { doctors, freeTimes: result };
  },

  // Các giờ bắt đầu (bước 30 phút) có ít nhất một bác sĩ rảnh.
  // petId: bỏ các giờ thú cưng này đã có lịch hẹn khác (một bé không thể khám hai nơi cùng lúc).
  async availableSlots(date, duration, { petId } = {}) {
    if (!isClinicWorkday(date)) return [];
    const day = await loadDay(date);
    const petBusy = petId
      ? (await AppointmentModel.activeByPetOverlapping(petId, `${date} 00:00:00`, `${date} 23:59:59`)).map((a) => [
        minutesOfDateTime(a.start_at), minutesOfDateTime(a.end_at),
      ])
      : [];
    const slots = [];
    for (let m = timeToMinutes('08:00'); m + duration <= timeToMinutes('17:00'); m += SLOT_STEP_MINUTES) {
      if (isPast(date, m)) continue;
      if (petBusy.some(([s, e]) => overlaps(m, m + duration, s, e))) continue;
      const count = day.doctors.filter((d) => isFree(day, d.id, date, m, duration)).length;
      if (count > 0) slots.push({ time: minutesToTime(m), doctorCount: count });
    }
    return slots;
  },
};
