import { AppointmentModel } from '../models/appointmentModel.js';
import { MedicalRecordModel } from '../models/medicalRecordModel.js';
import { UserModel } from '../models/userModel.js';
import { AppointmentService, getAppointmentDetail } from '../services/appointmentService.js';
import { PaymentService } from '../services/paymentService.js';
import { ChatService } from '../services/chatService.js';
import { weekSchedule } from './doctorController.js';
import { ok } from '../utils/response.js';
import { notFound } from '../utils/httpError.js';

// Dùng cho Y tá (và Admin).
export const StaffController = {
  async appointments(req, res) {
    const { date, from, to, doctorId, status, keyword } = req.query;
    ok(res, await AppointmentModel.list({ from: date || from, to: date || to, doctorId, status, keyword }));
  },

  async appointmentDetail(req, res) {
    const a = await getAppointmentDetail(req.params.id);
    if (a.payment_status !== 'UNPAID') return ok(res, a);
    await PaymentService.syncWithProvider(a.id); // khách vừa quét QR tại quầy thì cập nhật ngay
    ok(res, await getAppointmentDetail(req.params.id));
  },

  checkIn: async (req, res) => ok(res, await AppointmentService.checkIn(Number(req.params.id)), 'Đã check-in'),

  async doctorSchedules(req, res) {
    const doctors = await UserModel.listDoctors();
    const ids = req.query.doctorId ? doctors.filter((d) => d.id === Number(req.query.doctorId)).map((d) => d.id) : doctors.map((d) => d.id);
    const data = await weekSchedule(ids, req.query.weekStart);
    const names = new Map(doctors.map((d) => [d.id, d.full_name]));
    ok(res, { ...data, doctors: data.doctors.map((d) => ({ ...d, doctorName: names.get(d.doctorId) })) });
  },

  async records(req, res) {
    const { keyword, doctorId, paymentStatus, from, to } = req.query;
    ok(res, await MedicalRecordModel.search({ keyword, doctorId, paymentStatus, from, to }));
  },

  // Thanh toán tại quầy: sinh QR, sau đó y tá xác nhận đã nhận tiền.
  async createCounterQr(req, res) {
    const a = await AppointmentModel.findById(req.params.id);
    if (!a) throw notFound('Không tìm thấy lịch hẹn');
    ok(res, await PaymentService.createQr(a, 'COUNTER'));
  },

  async confirmPayment(req, res) {
    await PaymentService.confirmManually(Number(req.params.id), req.user.id);
    ok(res, await getAppointmentDetail(req.params.id), 'Đã xác nhận thanh toán');
  },

  // ---- Chat ----
  chats: async (req, res) => ok(res, await ChatService.listForStaff(req.query.status)),
  // GET /api/staff/chats/history?status=&staffId=&keyword=&from=&to=&page=&pageSize=
  chatHistory: async (req, res) => ok(res, await ChatService.history(req.query)),
  // GET /api/staff/chats/:id → { conversation, messages }
  chatDetail: async (req, res) => ok(res, await ChatService.detail(Number(req.params.id))),
  chatMessages: async (req, res) => ok(res, await ChatService.messages(Number(req.params.id))),
  claimChat: async (req, res) => ok(res, await ChatService.claim(Number(req.params.id), req.user), 'Đã nhận hội thoại'),
  sendChat: async (req, res) => ok(res, await ChatService.sendFromStaff(Number(req.params.id), req.user, req.body.content)),
  closeChat: async (req, res) => ok(res, await ChatService.closeByStaff(Number(req.params.id), req.user), 'Đã kết thúc hội thoại'),
  returnChatToBot: async (req, res) => ok(res, await ChatService.returnToBot(Number(req.params.id), req.user), 'Đã trả lại cho chatbot'),
};
