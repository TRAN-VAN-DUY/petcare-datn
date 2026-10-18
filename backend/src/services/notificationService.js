import { NotificationModel } from '../models/notificationModel.js';
import { emitToUser } from '../sockets/index.js';

export const REVIEW_REQUEST = 'REVIEW_REQUEST';

// Lưu thông báo rồi đẩy ngay tới các tab đang mở của người nhận (chuông cập nhật không cần tải lại trang).
async function notify(data) {
  const n = await NotificationModel.create(data);
  emitToUser(data.userId, 'notification:new', n);
  return n;
}

export const NotificationService = {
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
