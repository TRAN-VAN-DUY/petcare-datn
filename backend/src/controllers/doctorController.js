import { ScheduleService } from '../services/scheduleService.js';
import { LeaveService } from '../services/leaveService.js';
import { AppointmentService } from '../services/appointmentService.js';
import { NotificationService } from '../services/notificationService.js';
import { UserService } from '../services/userService.js';
import { ok, created } from '../utils/response.js';

export const DoctorController = {
  // Thông tin cá nhân của bác sĩ đang đăng nhập (đọc từ bảng users) và lưu chỉnh sửa
  profile: async (req, res) => ok(res, await UserService.ownProfile(req.user.id)),

  updateProfile: async (req, res) => ok(res, await UserService.updateProfile(req.user, req.body), 'Đã lưu thông tin'),

  // Lịch làm việc một tuần của bác sĩ đang đăng nhập, kèm các yêu cầu nghỉ đã gửi.
  schedule: async (req, res) => ok(res, await ScheduleService.doctorWeek(req.user.id, req.query.weekStart)),

  async registerLeave(req, res) {
    created(res, await LeaveService.register(req.user.id, req.body), 'Đã gửi yêu cầu nghỉ, chờ Admin duyệt');
  },

  appointments: async (req, res) => ok(res, await AppointmentService.listForDoctor(req.user.id, req.query)),

  // Kèm lịch sử khám trước đó của thú cưng
  appointmentDetail: async (req, res) => ok(res, await AppointmentService.doctorDetail(req.user, req.params.id)),

  notifications: async (req, res) => ok(res, await NotificationService.inbox(req.user.id)),

  readNotification: async (req, res) => ok(res, await NotificationService.markRead(req.user.id, req.params.id)),

  readAllNotifications: async (req, res) => ok(res, await NotificationService.markAllRead(req.user.id)),

  async updateRecord(req, res) {
    const result = await AppointmentService.updateRecord(req.user, Number(req.params.id), req.body);
    ok(res, result, req.body.complete ? 'Lịch hẹn đã hoàn thành' : 'Đã lưu hồ sơ bệnh án');
  },
};
