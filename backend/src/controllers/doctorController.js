import { ScheduleModel } from '../models/scheduleModel.js';
import { LeaveModel } from '../models/leaveModel.js';
import { AppointmentModel } from '../models/appointmentModel.js';
import { MedicalRecordModel } from '../models/medicalRecordModel.js';
import { LeaveService } from '../services/leaveService.js';
import { AppointmentService, getAppointmentDetail } from '../services/appointmentService.js';
import { NotificationModel } from '../models/notificationModel.js';
import { addDays, isValidDateStr, mondayOf, todayStr } from '../utils/time.js';
import { forbidden } from '../utils/httpError.js';
import { ok, created } from '../utils/response.js';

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

export const DoctorController = {
  async schedule(req, res) {
    const data = await weekSchedule([req.user.id], req.query.weekStart);
    const requests = await LeaveModel.list({ doctorId: req.user.id });
    ok(res, { ...data, schedule: data.doctors[0].schedule, approvedLeaves: data.doctors[0].approvedLeaves, requests });
  },

  async registerLeave(req, res) {
    created(res, await LeaveService.register(req.user.id, req.body), 'Đã gửi yêu cầu nghỉ, chờ Admin duyệt');
  },

  async appointments(req, res) {
    const { status, from, to } = req.query;
    ok(res, await AppointmentModel.list({ doctorId: req.user.id, status, from, to }));
  },

  async appointmentDetail(req, res) {
    const a = await getAppointmentDetail(req.params.id);
    if (a.doctor_id !== req.user.id) throw forbidden('Lịch hẹn không thuộc phân công của bạn');
    // Kèm lịch sử khám trước đó của thú cưng
    const history = (await MedicalRecordModel.listByPet(a.pet_id)).filter((r) => r.appointment_id !== a.id);
    ok(res, { ...a, history });
  },

  async notifications(req, res) {
    const [items, unread] = await Promise.all([
      NotificationModel.listByUser(req.user.id),
      NotificationModel.unreadCount(req.user.id),
    ]);
    ok(res, { items, unread });
  },

  async readNotification(req, res) {
    await NotificationModel.markRead(req.params.id, req.user.id);
    ok(res, { unread: await NotificationModel.unreadCount(req.user.id) });
  },

  async readAllNotifications(req, res) {
    await NotificationModel.markAllRead(req.user.id);
    ok(res, { unread: 0 });
  },

  async updateRecord(req, res) {
    const result = await AppointmentService.updateRecord(req.user, Number(req.params.id), req.body);
    ok(res, result, req.body.complete ? 'Lịch hẹn đã hoàn thành' : 'Đã lưu hồ sơ bệnh án');
  },
};
