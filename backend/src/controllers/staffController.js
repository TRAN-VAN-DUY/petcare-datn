import { AppointmentService } from '../services/appointmentService.js';
import { PaymentService } from '../services/paymentService.js';
import { ScheduleService } from '../services/scheduleService.js';
import { ChatService } from '../services/chatService.js';
import { UserService } from '../services/userService.js';
import { NotificationService } from '../services/notificationService.js';
import { ok } from '../utils/response.js';

// Dùng cho Y tá (và Admin).
export const StaffController = {
  // Chuông thông báo của y tá: lịch hẹn mới và lịch bị hủy
  notifications: async (req, res) => ok(res, await NotificationService.inbox(req.user.id)),

  readNotification: async (req, res) => ok(res, await NotificationService.markRead(req.user.id, req.params.id)),

  readAllNotifications: async (req, res) => ok(res, await NotificationService.markAllRead(req.user.id)),

  // Thông tin cá nhân của chính y tá đang đăng nhập
  profile: async (req, res) => ok(res, await UserService.staffProfile(req.user.id)),

  updateProfile: async (req, res) => ok(res, await UserService.updateProfile(req.user, req.body), 'Đã lưu thông tin'),

  appointments: async (req, res) => ok(res, await AppointmentService.listForStaff(req.query)),

  // Khách vừa quét QR tại quầy thì cập nhật trạng thái thanh toán ngay
  appointmentDetail: async (req, res) => ok(res, await PaymentService.appointmentDetailForCounter(req.params.id)),

  checkIn: async (req, res) => ok(res, await AppointmentService.checkIn(Number(req.params.id)), 'Đã check-in'),

  doctorSchedules: async (req, res) => ok(res, await ScheduleService.staffWeek(req.query)),

  records: async (req, res) => ok(res, await AppointmentService.searchRecords(req.query)),

  // Thanh toán tại quầy: sinh QR, sau đó y tá xác nhận đã nhận tiền.
  createCounterQr: async (req, res) => ok(res, await PaymentService.createCounterQr(req.params.id)),

  confirmPayment: async (req, res) => ok(res, await PaymentService.confirmAtCounter(req.params.id, req.user.id), 'Đã xác nhận thanh toán'),

  // ---- Chat ----
  chats: async (req, res) => ok(res, await ChatService.listForStaff(req.query.status)),
  chatMessages: async (req, res) => ok(res, await ChatService.messages(Number(req.params.id))),
  claimChat: async (req, res) => ok(res, await ChatService.claim(Number(req.params.id), req.user), 'Đã nhận hội thoại'),
  sendChat: async (req, res) => ok(res, await ChatService.sendFromStaff(Number(req.params.id), req.user, req.body.content)),
  closeChat: async (req, res) => ok(res, await ChatService.closeByStaff(Number(req.params.id), req.user), 'Đã kết thúc hội thoại'),
  returnChatToBot: async (req, res) => ok(res, await ChatService.returnToBot(Number(req.params.id), req.user), 'Đã trả lại cho chatbot'),
};
