import { LeaveModel } from '../models/leaveModel.js';
import { AppointmentModel } from '../models/appointmentModel.js';
import { ScheduleModel } from '../models/scheduleModel.js';
import { NotificationService } from './notificationService.js';
import { SESSION_RANGES, addDays, isValidDateStr, mondayOf, timeToMinutes, todayStr, weekdayOf } from '../utils/time.js';
import { badRequest, conflict, notFound } from '../utils/httpError.js';

export const WEEKLY_LEAVE_LIMIT = 1;
export const EXTRA_LEAVE_NEEDS_CONFIRM = 'EXTRA_LEAVE_NEEDS_CONFIRM';

// Bác sĩ đã có lịch hẹn trong buổi nghỉ chưa (để cảnh báo Admin).
async function hasAppointmentsInSession(doctorId, date, session) {
  const [s, e] = SESSION_RANGES[session];
  const appts = await AppointmentModel.activeByDoctorsOnDate([doctorId], date);
  return appts.some((a) => timeToMinutes(a.start_at.slice(11, 16)) < e && timeToMinutes(a.end_at.slice(11, 16)) > s);
}

export const LeaveService = {
  // Quy định: chỉ đăng ký cho các tuần sau tuần hiện tại, đúng ngày làm việc, một buổi mỗi tuần.
  // Đăng ký thêm buổi trong cùng tuần: bác sĩ phải xác nhận (confirmExtra = true); Admin thấy cảnh báo khi duyệt.
  async register(doctorId, { leaveDate, session, reason, note, confirmExtra }) {
    if (!isValidDateStr(leaveDate)) throw badRequest('Vui lòng chọn ngày nghỉ');
    if (!SESSION_RANGES[session]) throw badRequest('Vui lòng chọn buổi sáng hoặc buổi chiều');
    if (!reason?.trim()) throw badRequest('Vui lòng nhập lý do');
    if (reason.trim().length > 500 || String(note || '').trim().length > 500) throw badRequest('Lý do và ghi chú tối đa 500 ký tự');

    const weekStart = mondayOf(leaveDate);
    if (weekStart <= mondayOf(todayStr())) throw badRequest('Không thể đăng ký cho tuần đã bắt đầu');

    const schedule = (await ScheduleModel.getForDoctors([doctorId])).get(doctorId);
    if (!schedule.some((s) => s.weekday === weekdayOf(leaveDate))) throw badRequest('Ngày này không phải ngày làm việc');

    if (await LeaveModel.findActiveSame(doctorId, leaveDate, session)) throw badRequest('Bạn đã đăng ký nghỉ buổi này rồi');

    const count = await LeaveModel.countActiveInRange(doctorId, weekStart, addDays(weekStart, 6));
    if (count >= WEEKLY_LEAVE_LIMIT && !confirmExtra) {
      throw conflict(
        `Tuần này bạn đã đăng ký ${count} buổi nghỉ, quy định tối đa ${WEEKLY_LEAVE_LIMIT} buổi mỗi tuần. Nếu vẫn gửi, Admin sẽ thấy cảnh báo khi duyệt.`,
        EXTRA_LEAVE_NEEDS_CONFIRM,
      );
    }

    const r = await LeaveModel.create({ doctorId, leaveDate, session, reason: reason.trim(), note: String(note || '').trim() });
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
        // Vượt quy định một buổi mỗi tuần (tính các yêu cầu chưa bị từ chối trong cùng tuần).
        overWeeklyLimit: l.status !== 'REJECTED' && Number(l.week_count) > WEEKLY_LEAVE_LIMIT,
      })),
    );
  },

  async review(id, reviewerId, { status, rejectReason, adminNote }) {
    if (!['APPROVED', 'REJECTED'].includes(status)) throw badRequest('Trạng thái không hợp lệ');
    if (status === 'REJECTED' && !rejectReason?.trim()) throw badRequest('Vui lòng nhập lý do từ chối');
    const leave = await LeaveModel.findById(id);
    if (!leave) throw notFound('Không tìm thấy yêu cầu nghỉ');
    if (leave.status !== 'PENDING') throw badRequest('Yêu cầu này đã được xử lý');
    if (String(adminNote || '').length > 500) throw badRequest('Ghi chú tối đa 500 ký tự');
    await LeaveModel.review(id, { status, rejectReason, adminNote: String(adminNote || '').trim(), reviewerId });
    const reviewed = await LeaveModel.findById(id);
    // Báo bác sĩ kết quả trong chuông thông báo (lỗi gửi thông báo không làm hỏng việc duyệt)
    NotificationService.leaveReviewed(reviewed);
    return reviewed;
  },
};
