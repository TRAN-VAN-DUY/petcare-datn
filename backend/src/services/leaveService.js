import { LeaveModel } from '../models/leaveModel.js';
import { AppointmentModel } from '../models/appointmentModel.js';
import { ScheduleModel } from '../models/scheduleModel.js';
import { SESSION_RANGES, addDays, isValidDateStr, mondayOf, timeToMinutes, todayStr, weekdayOf } from '../utils/time.js';
import { badRequest, notFound } from '../utils/httpError.js';

// Bác sĩ đã có lịch hẹn trong buổi nghỉ chưa (để cảnh báo Admin).
async function hasAppointmentsInSession(doctorId, date, session) {
  const [s, e] = SESSION_RANGES[session];
  const appts = await AppointmentModel.activeByDoctorsOnDate([doctorId], date);
  return appts.some((a) => timeToMinutes(a.start_at.slice(11, 16)) < e && timeToMinutes(a.end_at.slice(11, 16)) > s);
}

export const LeaveService = {
  // Quy định: chỉ đăng ký cho các tuần sau tuần hiện tại, tối đa một buổi mỗi tuần, đúng ngày làm việc.
  async register(doctorId, { leaveDate, session, reason }) {
    if (!isValidDateStr(leaveDate)) throw badRequest('Vui lòng chọn ngày nghỉ');
    if (!SESSION_RANGES[session]) throw badRequest('Vui lòng chọn buổi sáng hoặc buổi chiều');
    if (!reason?.trim()) throw badRequest('Vui lòng nhập lý do');

    const weekStart = mondayOf(leaveDate);
    if (weekStart <= mondayOf(todayStr())) throw badRequest('Không thể đăng ký cho tuần đã bắt đầu');

    const schedule = (await ScheduleModel.getForDoctors([doctorId])).get(doctorId);
    if (!schedule.some((s) => s.weekday === weekdayOf(leaveDate))) throw badRequest('Ngày này không phải ngày làm việc');

    const count = await LeaveModel.countActiveInRange(doctorId, weekStart, addDays(weekStart, 6));
    if (count >= 1) throw badRequest('Bạn đã đăng ký đủ một buổi nghỉ trong tuần này');

    const r = await LeaveModel.create({ doctorId, leaveDate, session, reason: reason.trim() });
    const leave = await LeaveModel.findById(r.insertId);
    // Vẫn ghi nhận nếu đã có lịch hẹn; Admin sẽ thấy cảnh báo khi duyệt.
    return { ...leave, hasAppointments: await hasAppointmentsInSession(doctorId, leaveDate, session) };
  },

  async listWithWarnings(filter) {
    const leaves = await LeaveModel.list(filter);
    return Promise.all(
      leaves.map(async (l) => ({
        ...l,
        hasAppointments: l.status === 'REJECTED' ? false : await hasAppointmentsInSession(l.doctor_id, l.leave_date, l.session),
      })),
    );
  },

  async review(id, reviewerId, { status, rejectReason }) {
    if (!['APPROVED', 'REJECTED'].includes(status)) throw badRequest('Trạng thái không hợp lệ');
    if (status === 'REJECTED' && !rejectReason?.trim()) throw badRequest('Vui lòng nhập lý do từ chối');
    const leave = await LeaveModel.findById(id);
    if (!leave) throw notFound('Không tìm thấy yêu cầu nghỉ');
    if (leave.status !== 'PENDING') throw badRequest('Yêu cầu này đã được xử lý');
    await LeaveModel.review(id, { status, rejectReason, reviewerId });
    return LeaveModel.findById(id);
  },
};
