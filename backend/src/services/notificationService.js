import { NotificationModel } from '../models/notificationModel.js';
import { emitToUser } from '../sockets/index.js';

export const REVIEW_REQUEST = 'REVIEW_REQUEST';
export const APPOINTMENT_CHANGED = 'APPOINTMENT_CHANGED';
export const APPOINTMENT_CANCELLED = 'APPOINTMENT_CANCELLED';

// Lưu thông báo rồi đẩy ngay tới các tab đang mở của người nhận (chuông cập nhật không cần tải lại trang).
async function notify(data) {
  const n = await NotificationModel.create(data);
  emitToUser(data.userId, 'notification:new', n);
  return n;
}

const hhmm = (dt) => `${dt.slice(11, 16)} ${dt.slice(8, 10)}/${dt.slice(5, 7)}/${dt.slice(0, 4)}`;

export const NotificationService = {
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

  // Lịch hẹn bị hủy tự động (quá giờ chưa check-in).
  appointmentCancelled: (a, reason) =>
    notify({
      userId: a.user_id,
      type: APPOINTMENT_CANCELLED,
      title: `Lịch hẹn #${a.id} lúc ${hhmm(a.start_at)} đã bị hủy`,
      body: `${reason}. Bé ${a.pet_name} · BS. ${a.doctor_name}. Bạn có thể đặt lại lịch mới trên website.`,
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
