import { LeaveModel } from '../models/leaveModel.js';
import { AppointmentModel } from '../models/appointmentModel.js';
import { ScheduleModel } from '../models/scheduleModel.js';
import { PaymentModel } from '../models/paymentModel.js';
import { NotificationService } from './notificationService.js';
import { MailService } from './mailService.js';
import { getAppointmentDetail } from './appointmentService.js';
import { SESSION_RANGES, addDays, isClinicWorkday, isValidDateStr, mondayOf, timeToMinutes, todayStr, weekdayOf } from '../utils/time.js';
import { badRequest, conflict, notFound } from '../utils/httpError.js';

export const WEEKLY_LEAVE_LIMIT = 1;
export const EXTRA_LEAVE_NEEDS_CONFIRM = 'EXTRA_LEAVE_NEEDS_CONFIRM';

// Lý do ghi vào lịch hẹn bị hủy khi bác sĩ được duyệt nghỉ (hiện trong email, chuông thông báo và trang chi tiết lịch hẹn).
export const DOCTOR_LEAVE_CANCEL_REASON = 'Bác sĩ bận việc đột xuất';

// Lịch hẹn chưa hủy của bác sĩ chồng lên buổi nghỉ.
async function appointmentsInSession(doctorId, date, session) {
  const [s, e] = SESSION_RANGES[session];
  const appts = await AppointmentModel.activeByDoctorsOnDate([doctorId], date);
  return appts.filter((a) => timeToMinutes(a.start_at.slice(11, 16)) < e && timeToMinutes(a.end_at.slice(11, 16)) > s);
}

// Bác sĩ đã có lịch hẹn trong buổi nghỉ chưa (để cảnh báo Admin).
const hasAppointmentsInSession = async (doctorId, date, session) =>
  (await appointmentsInSession(doctorId, date, session)).length > 0;

// Duyệt nghỉ khi buổi đó đã có lịch: hủy mọi lịch chưa khám của bác sĩ trong buổi, vô hiệu mã QR đang chờ,
// báo từng khách (chuông + email) kèm lý do, báo y tá để sắp xếp quầy. Giờ đó trống lại (lịch CANCELLED không còn tính).
// Lỗi gửi mail/thông báo của một lịch không chặn các lịch còn lại.
async function cancelAppointmentsForLeave(leave) {
  const appts = await appointmentsInSession(leave.doctor_id, leave.leave_date, leave.session);
  let cancelled = 0;
  for (const a of appts) {
    if (!(await AppointmentModel.cancelIfNotStarted(a.id, DOCTOR_LEAVE_CANCEL_REASON))) continue;
    cancelled++;
    await PaymentModel.cancelPendingByAppointment(a.id);
    try {
      const detail = await getAppointmentDetail(a.id);
      NotificationService.appointmentCancelled(detail);
      NotificationService.appointmentCancelledForNurses(detail);
      MailService.appointmentCancelled(detail, detail.services);
    } catch (err) {
      console.error(`[leave] Không báo được việc hủy lịch hẹn #${a.id}:`, err.message);
    }
  }
  return cancelled;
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
    if (!isClinicWorkday(leaveDate) || !schedule.some((s) => s.weekday === weekdayOf(leaveDate))) throw badRequest('Ngày này không phải ngày làm việc');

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
    // Duyệt: hủy các lịch hẹn đã có trong buổi nghỉ và báo khách
    const cancelledAppointments = status === 'APPROVED' ? await cancelAppointmentsForLeave(reviewed) : 0;
    // Báo bác sĩ kết quả trong chuông thông báo (lỗi gửi thông báo không làm hỏng việc duyệt)
    const result = { ...reviewed, cancelledAppointments };
    NotificationService.leaveReviewed(result);
    return result;
  },
};
