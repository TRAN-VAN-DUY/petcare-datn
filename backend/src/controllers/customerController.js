import { UserModel } from '../models/userModel.js';
import { PetModel } from '../models/petModel.js';
import { FavoriteModel } from '../models/favoriteModel.js';
import { ServiceModel } from '../models/serviceModel.js';
import { AppointmentModel } from '../models/appointmentModel.js';
import { MedicalRecordModel } from '../models/medicalRecordModel.js';
import { ReviewModel } from '../models/reviewModel.js';
import { NotificationModel } from '../models/notificationModel.js';
import { REVIEW_REQUEST } from '../services/notificationService.js';
import { AppointmentService, PHONE_REGEX, getAppointmentDetail, getPetHistory } from '../services/appointmentService.js';
import { PaymentService } from '../services/paymentService.js';
import { ChatService } from '../services/chatService.js';
import { AuthService } from '../services/authService.js';
import { toAuthUser } from './authController.js';
import { badRequest, forbidden, notFound } from '../utils/httpError.js';
import { isValidDateStr } from '../utils/time.js';
import { ok, created } from '../utils/response.js';

// Dùng chung cho Admin (adminController).
export function validatePet(b) {
  if (!b.name?.trim() || !b.species?.trim() || !['MALE', 'FEMALE'].includes(b.gender)) {
    throw badRequest('Vui lòng nhập tên, loài và giới tính');
  }
  if (b.weightKg !== undefined && b.weightKg !== null && b.weightKg !== '' && !(Number(b.weightKg) > 0 && Number(b.weightKg) < 200)) {
    throw badRequest('Cân nặng không hợp lệ');
  }
  if (b.birthDate && (!isValidDateStr(b.birthDate) || new Date(b.birthDate) > new Date())) throw badRequest('Ngày sinh không hợp lệ');
  return { ...b, name: b.name.trim(), species: b.species.trim(), weightKg: b.weightKg === '' ? null : b.weightKg };
}

async function ownPet(user, id) {
  const pet = await PetModel.findById(id);
  if (!pet) throw notFound('Không tìm thấy thú cưng');
  if (pet.owner_id !== user.id) throw forbidden();
  return pet;
}

const MAX_COMMENT = 1000;

async function ownAppointment(user, id) {
  const a = await getAppointmentDetail(id);
  if (a.user_id !== user.id) throw forbidden();
  return a;
}

export const CustomerController = {
  // ---- Thông tin cá nhân ----
  async updateProfile(req, res) {
    const { fullName, phone, address, avatarUrl } = req.body;
    if (!fullName?.trim()) throw badRequest('Vui lòng nhập họ tên');
    if (phone && !PHONE_REGEX.test(phone)) throw badRequest('Số điện thoại không đúng định dạng');
    await UserModel.updateProfile(req.user.id, { fullName: fullName.trim(), phone, address, avatarUrl });
    AuthService.refreshCachedUser(req.user.id);
    ok(res, toAuthUser(await UserModel.findById(req.user.id)), 'Đã lưu thông tin');
  },

  // ---- Thú cưng ----
  listPets: async (req, res) => ok(res, await PetModel.listByOwner(req.user.id)),

  async createPet(req, res) {
    created(res, await PetModel.create(req.user.id, validatePet(req.body)), 'Đã thêm thú cưng');
  },

  async updatePet(req, res) {
    await ownPet(req.user, req.params.id);
    await PetModel.update(req.params.id, validatePet(req.body));
    ok(res, await PetModel.findById(req.params.id), 'Đã lưu thú cưng');
  },

  // Chi tiết thú cưng: thông tin, lịch sử đặt lịch, hồ sơ bệnh án
  async petDetail(req, res) {
    const pet = await ownPet(req.user, req.params.id);
    // history: hồ sơ khám bệnh (lịch hẹn + dịch vụ + ghi chú bác sĩ). appointments, records giữ cho client cũ.
    const [history, records] = await Promise.all([getPetHistory(pet.id), MedicalRecordModel.listByPet(pet.id)]);
    ok(res, { pet, history, appointments: history.map(({ services, record, ...a }) => a), records });
  },

  // ---- Dịch vụ đã chọn ----
  listFavorites: async (req, res) => ok(res, await FavoriteModel.listByUser(req.user.id)),

  async addFavorite(req, res) {
    const s = await ServiceModel.findById(req.body.serviceId);
    if (!s || s.status !== 'ACTIVE') throw notFound('Không tìm thấy dịch vụ');
    await FavoriteModel.add(req.user.id, s.id);
    ok(res, null, 'Đã thêm dịch vụ vào danh sách đã chọn');
  },

  async removeFavorite(req, res) {
    await FavoriteModel.remove(req.user.id, req.params.serviceId);
    ok(res, null, 'Đã xóa khỏi danh sách');
  },

  // ---- Lịch hẹn ----
  async book(req, res) {
    created(res, await AppointmentService.book(req.user, req.body), 'Đặt lịch thành công');
  },

  async myAppointments(req, res) {
    const { petId, status, from, to } = req.query;
    ok(res, await AppointmentModel.list({ userId: req.user.id, petId, status, from, to }));
  },

  async appointmentDetail(req, res) {
    const a = await ownAppointment(req.user, req.params.id);
    ok(res, { ...a, reviews: await ReviewModel.listByAppointment(a.id) });
  },

  // ---- Thông báo (chuông) ----
  // ---- Lịch sử chat của tôi ----
  // GET /api/me/chats?status=&keyword=&from=&to=&page=&pageSize=
  chatHistory: async (req, res) => ok(res, await ChatService.history(req.query, { userId: req.user.id })),
  // GET /api/me/chats/:id → { conversation, messages }
  chatDetail: async (req, res) => ok(res, await ChatService.detail(Number(req.params.id), { userId: req.user.id })),

  async notifications(req, res) {
    const [items, unread] = await Promise.all([NotificationModel.listByUser(req.user.id), NotificationModel.unreadCount(req.user.id)]);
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

  // ---- Đánh giá dịch vụ ----
  // PUT /api/me/appointments/:id/reviews  body: { reviews: [{ serviceId, rating (1–5), comment }] }
  // Chỉ đánh giá lịch hẹn đã hoàn thành; mỗi dịch vụ trong lịch hẹn một đánh giá, gửi lại là sửa.
  async saveReviews(req, res) {
    const a = await ownAppointment(req.user, req.params.id);
    if (a.status !== 'COMPLETED') throw badRequest('Chỉ đánh giá được lịch hẹn đã hoàn thành');
    const list = Array.isArray(req.body.reviews) ? req.body.reviews : [];
    if (!list.length) throw badRequest('Vui lòng chọn số sao cho ít nhất một dịch vụ');
    const serviceIds = new Set(a.services.map((s) => s.service_id));
    const clean = list.map((r) => {
      const serviceId = Number(r.serviceId);
      const rating = Number(r.rating);
      const comment = String(r.comment || '').trim();
      if (!serviceIds.has(serviceId)) throw badRequest('Dịch vụ không thuộc lịch hẹn này');
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw badRequest('Số sao phải từ 1 đến 5');
      if (comment.length > MAX_COMMENT) throw badRequest(`Nhận xét tối đa ${MAX_COMMENT} ký tự`);
      return { appointmentId: a.id, serviceId, userId: req.user.id, rating, comment };
    });
    for (const r of clean) await ReviewModel.upsert(r);
    await NotificationModel.markReadByAppointment(req.user.id, a.id, REVIEW_REQUEST);
    ok(res, await ReviewModel.listByAppointment(a.id), 'Cảm ơn bạn đã đánh giá');
  },

  // ---- Thanh toán online ----
  // Khách hủy lịch hẹn chưa check-in, kèm lý do.
  async cancelAppointment(req, res) {
    ok(res, await AppointmentService.customerCancel(req.user, Number(req.params.id), req.body?.reason), 'Đã hủy lịch hẹn');
  },

  // Đóng mã QR khi chưa thanh toán: bỏ lịch hẹn vừa tạo, không lưu lại.
  async discardUnpaid(req, res) {
    ok(res, await AppointmentService.discardUnpaid(req.user, Number(req.params.id)), 'Đã bỏ lịch hẹn chưa thanh toán');
  },

  async createPaymentQr(req, res) {
    const a = await ownAppointment(req.user, req.params.id);
    if (a.payment_method !== 'ONLINE') throw badRequest('Lịch hẹn này chọn thanh toán tại quầy');
    ok(res, await PaymentService.createQr(a, 'ONLINE'));
  },

  async paymentStatus(req, res) {
    let a = await ownAppointment(req.user, req.params.id);
    if (a.payment_status === 'UNPAID') {
      await PaymentService.syncWithProvider(a.id);
      a = await ownAppointment(req.user, req.params.id);
    }
    ok(res, { paymentStatus: a.payment_status });
  },
};
