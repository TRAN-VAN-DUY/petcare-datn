import { NotificationModel } from '../models/notificationModel.js';
import { UserModel } from '../models/userModel.js';
import { emitToUser } from '../sockets/index.js';

export const REVIEW_REQUEST = 'REVIEW_REQUEST';
export const APPOINTMENT_CHANGED = 'APPOINTMENT_CHANGED';
export const APPOINTMENT_BOOKED = 'APPOINTMENT_BOOKED';
export const APPOINTMENT_CANCELLED = 'APPOINTMENT_CANCELLED';
export const PAYMENT_SUCCEEDED = 'PAYMENT_SUCCEEDED';
export const LEAVE_REVIEWED = 'LEAVE_REVIEWED';

// Lưu thông báo rồi đẩy ngay tới các tab đang mở của người nhận (chuông cập nhật không cần tải lại trang).
async function notify(data) {
  const n = await NotificationModel.create(data);
  emitToUser(data.userId, 'notification:new', n);
  return n;
}

const hhmm = (dt) => `${dt.slice(11, 16)} ${dt.slice(8, 10)}/${dt.slice(5, 7)}/${dt.slice(0, 4)}`;
const dmy = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const SESSION_LABEL = { MORNING: 'buổi sáng', AFTERNOON: 'buổi chiều' };
const vnd = (n) => `${Number(n).toLocaleString('vi-VN')} đ`;

// Thông báo phụ (đặt lịch, thanh toán, hủy) lỗi thì chỉ ghi log, không làm hỏng thao tác chính.
const safe = (fn) => (...args) => fn(...args).catch((err) => console.error('[notification]', err.message));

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

  // Lịch hẹn của bác sĩ bị hủy (khách tự hủy hoặc khách không đến): giờ này đã trống trở lại.
  appointmentCancelledForDoctor: safe((a) =>
    notify({
      userId: a.doctor_id,
      type: APPOINTMENT_CANCELLED,
      title: `Lịch hẹn ${hhmm(a.start_at)} đã hủy, giờ này đã trống`,
      body: `Bé ${a.pet_name} · Chủ: ${a.customer_name}${a.cancel_reason ? `. ${a.cancel_reason}` : ''}`,
      link: `/bac-si/${a.id}`,
      appointmentId: a.id,
    })),

  // Lịch hẹn bị hủy (khách tự hủy hoặc khách không đến): báo mọi y tá đang làm việc để sắp xếp lại quầy.
  appointmentCancelledForNurses: safe(async (a) => {
    const nurses = await UserModel.list({ roles: ['NURSE'], status: 'ACTIVE' });
    await Promise.all(
      nurses.map((n) =>
        notify({
          userId: n.id,
          type: APPOINTMENT_CANCELLED,
          title: `Lịch hẹn #${a.id} lúc ${hhmm(a.start_at)} đã hủy, giờ này đã trống`,
          body: `Chủ: ${a.customer_name} · Bé ${a.pet_name} · BS. ${a.doctor_name}${a.cancel_reason ? `. ${a.cancel_reason}` : ''}`,
          link: '/y-ta',
          appointmentId: a.id,
        }),
      ),
    );
  }),

  // Admin duyệt hoặc từ chối yêu cầu nghỉ: báo bác sĩ trong chuông thông báo.
  leaveReviewed: safe((leave) => {
    const when = `${SESSION_LABEL[leave.session] || leave.session} ${dmy(leave.leave_date)}`;
    const approved = leave.status === 'APPROVED';
    const extra = [approved ? null : leave.reject_reason && `Lý do: ${leave.reject_reason}`, leave.admin_note && `Ghi chú: ${leave.admin_note}`];
    return notify({
      userId: leave.doctor_id,
      type: LEAVE_REVIEWED,
      title: approved ? `Yêu cầu nghỉ ${when} đã được duyệt` : `Yêu cầu nghỉ ${when} bị từ chối`,
      body:
        [
          ...extra,
          approved && leave.cancelledAppointments
            ? `Phòng khám đã hủy ${leave.cancelledAppointments} lịch hẹn trong buổi này và báo cho khách`
            : null,
        ]
          .filter(Boolean)
          .join('. ') || (approved ? 'Buổi này đã được bỏ khỏi lịch nhận khách.' : 'Bạn vẫn làm việc theo lịch như cũ.'),
      link: '/bac-si?tab=schedule',
    });
  }),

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
