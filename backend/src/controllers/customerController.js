import { UserService } from '../services/userService.js';
import { PetService } from '../services/petService.js';
import { FavoriteService } from '../services/favoriteService.js';
import { AppointmentService } from '../services/appointmentService.js';
import { ReviewService } from '../services/reviewService.js';
import { NotificationService } from '../services/notificationService.js';
import { PaymentService } from '../services/paymentService.js';
import { ChatService } from '../services/chatService.js';
import { ok, created } from '../utils/response.js';

export const CustomerController = {
  // ---- Thông tin cá nhân ----
  updateProfile: async (req, res) => ok(res, await UserService.updateProfile(req.user, req.body), 'Đã lưu thông tin'),

  // ---- Thú cưng ----
  listPets: async (req, res) => ok(res, await PetService.listByOwner(req.user.id)),

  createPet: async (req, res) => created(res, await PetService.createForOwner(req.user.id, req.body), 'Đã thêm thú cưng'),

  updatePet: async (req, res) => ok(res, await PetService.updateOwn(req.user, req.params.id, req.body), 'Đã lưu thú cưng'),

  // Chi tiết thú cưng: thông tin, lịch sử đặt lịch, hồ sơ bệnh án
  petDetail: async (req, res) => ok(res, await PetService.ownDetail(req.user, req.params.id)),

  // ---- Dịch vụ đã chọn ----
  listFavorites: async (req, res) => ok(res, await FavoriteService.list(req.user.id)),

  addFavorite: async (req, res) => ok(res, await FavoriteService.add(req.user.id, req.body.serviceId), 'Đã thêm dịch vụ vào danh sách đã chọn'),

  removeFavorite: async (req, res) => ok(res, await FavoriteService.remove(req.user.id, req.params.serviceId), 'Đã xóa khỏi danh sách'),

  // ---- Lịch hẹn ----
  book: async (req, res) => created(res, await AppointmentService.book(req.user, req.body), 'Đặt lịch thành công'),

  myAppointments: async (req, res) => ok(res, await AppointmentService.listForCustomer(req.user.id, req.query)),

  appointmentDetail: async (req, res) => ok(res, await AppointmentService.customerDetail(req.user, req.params.id)),

  // ---- Thông báo (chuông) ----
  // ---- Lịch sử chat của tôi ----
  // GET /api/me/chats?status=&keyword=&from=&to=&page=&pageSize=
  chatHistory: async (req, res) => ok(res, await ChatService.history(req.query, { userId: req.user.id })),
  // GET /api/me/chats/:id → { conversation, messages }
  chatDetail: async (req, res) => ok(res, await ChatService.detail(Number(req.params.id), { userId: req.user.id })),

  notifications: async (req, res) => ok(res, await NotificationService.inbox(req.user.id)),

  readNotification: async (req, res) => ok(res, await NotificationService.markRead(req.user.id, req.params.id)),

  readAllNotifications: async (req, res) => ok(res, await NotificationService.markAllRead(req.user.id)),

  // ---- Đánh giá dịch vụ ----
  // PUT /api/me/appointments/:id/reviews  body: { reviews: [{ serviceId, rating (1–5), comment }] }
  // Chỉ đánh giá lịch hẹn đã hoàn thành; mỗi dịch vụ trong lịch hẹn một đánh giá, gửi lại là sửa.
  saveReviews: async (req, res) => ok(res, await ReviewService.saveForAppointment(req.user, req.params.id, req.body), 'Cảm ơn bạn đã đánh giá'),

  // ---- Thanh toán online ----
  createPaymentQr: async (req, res) => ok(res, await PaymentService.createQrForCustomer(req.user, req.params.id)),

  // Khách tự hủy lịch: lúc đóng mã QR khi đặt lịch, hoặc trong mục Lịch hẹn của tôi (gửi kèm lý do).
  // Chỉ lịch chưa khám, chưa thanh toán và chưa tới giờ hẹn.
  cancelAppointment: async (req, res) => ok(res, await AppointmentService.cancelByCustomer(req.user, req.params.id, req.body), 'Đã hủy lịch hẹn'),

  // DELETE /api/me/appointments/:id: đóng mã QR khi chưa trả tiền thì bỏ hẳn lịch hẹn vừa tạo.
  discardUnpaid: async (req, res) => ok(res, await AppointmentService.discardUnpaid(req.user, req.params.id), 'Đã bỏ lịch hẹn chưa thanh toán'),

  paymentStatus: async (req, res) => ok(res, await PaymentService.customerPaymentStatus(req.user, req.params.id)),
};
