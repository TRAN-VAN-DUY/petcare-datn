import { NotificationModel } from '../models/notificationModel.js';
import { UserModel } from '../models/userModel.js';
import { emitToUser } from '../sockets/index.js';

export const REVIEW_REQUEST = 'REVIEW_REQUEST';
export const APPOINTMENT_CHANGED = 'APPOINTMENT_CHANGED';
export const APPOINTMENT_BOOKED = 'APPOINTMENT_BOOKED';
export const APPOINTMENT_CANCELLED = 'APPOINTMENT_CANCELLED';
export const PAYMENT_SUCCEEDED = 'PAYMENT_SUCCEEDED';

// Lưu thông báo rồi đẩy ngay tới các tab đang mở của người nhận (chuông cập nhật không cần tải lại trang).
async function notify(data) {
  const n = await NotificationModel.create(data);
  emitToUser(data.userId, 'notification:new', n);
  return n;
}

const hhmm = (dt) => `${dt.slice(11, 16)} ${dt.slice(8, 10)}/${dt.slice(5, 7)}/${dt.slice(0, 4)}`;
const vnd = (n) => `${Number(n).toLocaleString('vi-VN')} đ`;

// Thông báo phụ (đặt lịch, thanh toán, hủy) lỗi thì chỉ ghi log, không làm hỏng thao tác chính.
const safe = (fn) => (...args) => fn(...args).catch((err) => console.error('[notification]', err.message));

// Gửi cho mọi y tá đang hoạt động. Lưu vào DB từng người, nên y tá đang offline mở chuông vẫn thấy.
async function notifyNurses(data) {
  const nurses = await UserModel.list({ roles: ['NURSE'], status: 'ACTIVE' });
  await Promise.all(nurses.map((n) => notify({ ...data, userId: n.id })));
}

export const NotificationService = {
  // ---- Chuông thông báo của người dùng đang đăng nhập (khách, bác sĩ) ----
  async inbox(userId) {
    const [items, unread] = await Promise.all([NotificationModel.listByUser(userId), NotificationModel.unreadCount(userId)]);
    return { items, unread };
  },

  async markRead(userId, id) {
    await NotificationModel.markRead(id, userId);
    return { unread: await NotificationModel.unreadCount(userId) };
  },

  async markAllRead(userId) {
    await NotificationModel.markAllRead(userId);
    return { unread: 0 };
  },

  // Khách đặt lịch thành công.
  appointmentBooked: safe((a) =>
    notify({
      userId: a.user_id,
      type: APPOINTMENT_BOOKED,
      title: `Đặt lịch #${a.id} thành công, hẹn gặp bạn lúc ${hhmm(a.start_at)}`,
      body: `Bé ${a.pet_name} · BS. ${a.doctor_name}. Bạn nhớ đến sớm vài phút nhé.`,
      link: `/lich-hen/${a.id}`,
      appointmentId: a.id,
    })),

  // Khách vừa đặt lịch với bác sĩ: báo cho bác sĩ để xem trong chuông thông báo.
  appointmentBookedForDoctor: safe((a) =>
    notify({
      userId: a.doctor_id,
      type: APPOINTMENT_BOOKED,
      title: `Có lịch hẹn mới: ${hhmm(a.start_at)}`,
      body: `Bé ${a.pet_name} · Chủ: ${a.customer_name}`,
      link: `/bac-si/${a.id}`,
      appointmentId: a.id,
    })),

  // Có lịch hẹn mới được đặt với bất kỳ bác sĩ nào: báo cho mọi y tá.
  appointmentBookedForNurses: safe((a) =>
    notifyNurses({
      type: APPOINTMENT_BOOKED,
      title: `Lịch hẹn mới #${a.id}: ${hhmm(a.start_at)}`,
      body: `Chủ: ${a.customer_name} · Bé ${a.pet_name} · BS. ${a.doctor_name}`,
      link: '/y-ta',
      appointmentId: a.id,
    })),

  // Lịch hẹn bị hủy (khách tự hủy hoặc phòng khám hủy): báo cho mọi y tá.
  // Lịch online chưa thanh toán (khách đóng mã QR) chưa từng được đặt nên không báo.
  appointmentCancelledForNurses: safe(async (a) => {
    if (a.payment_method === 'ONLINE' && a.payment_status !== 'PAID') return;
    await notifyNurses({
      type: APPOINTMENT_CANCELLED,
      title: `Lịch hẹn #${a.id} lúc ${hhmm(a.start_at)} đã bị hủy`,
      body: `Chủ: ${a.customer_name} · Bé ${a.pet_name} · BS. ${a.doctor_name}${a.cancel_reason ? ` · ${a.cancel_reason}` : ''}`,
      link: '/y-ta',
      appointmentId: a.id,
    });
  }),

  // Lịch hẹn đã được thanh toán (chuyển khoản hoặc y tá xác nhận tại quầy).
  paymentSucceeded: safe((a) =>
    notify({
      userId: a.user_id,
      type: PAYMENT_SUCCEEDED,
      title: `Đã nhận thanh toán ${vnd(a.total_amount)} cho lịch hẹn #${a.id}`,
      body: `Bé ${a.pet_name} · ${hhmm(a.start_at)}. Cảm ơn bạn.`,
      link: `/lich-hen/${a.id}`,
      appointmentId: a.id,
    })),

  // Phòng khám hủy lịch hẹn.
  appointmentCancelled: safe((a) =>
    notify({
      userId: a.user_id,
      type: APPOINTMENT_CANCELLED,
      title: `Lịch hẹn #${a.id} lúc ${hhmm(a.start_at)} đã bị hủy`,
      body: a.cancel_reason ? `Lý do: ${a.cancel_reason}` : 'Bạn liên hệ phòng khám để đặt lại giờ khác nhé.',
      link: `/lich-hen/${a.id}`,
      appointmentId: a.id,
    })),

  // Phòng khám đổi ngày giờ hoặc bác sĩ của lịch hẹn.
  appointmentChanged: (a) =>
    notify({
      userId: a.user_id,
      type: APPOINTMENT_CHANGED,
      title: `Lịch hẹn #${a.id} đã được đổi sang ${hhmm(a.start_at)}`,
      body: `Bé ${a.pet_name} · BS. ${a.doctor_name}. Liên hệ phòng khám nếu giờ mới không phù hợp.`,
      link: `/lich-hen/${a.id}`,
      appointmentId: a.id,
    }),

  // Lịch hẹn hoàn thành: mời khách đánh giá các dịch vụ vừa dùng.
  reviewRequest: (a, services) =>
    notify({
      userId: a.user_id,
      type: REVIEW_REQUEST,
      title: `Lịch hẹn #${a.id} đã hoàn tất. Mời bạn đánh giá dịch vụ`,
      body: `${services.map((s) => s.service_name).join(', ')} cho bé ${a.pet_name}. Bạn thấy dịch vụ thế nào?`,
      link: `/lich-hen/${a.id}#danh-gia`,
      appointmentId: a.id,
    }),
};
