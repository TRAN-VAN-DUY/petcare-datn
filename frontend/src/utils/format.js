export const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')}đ`;

// 'YYYY-MM-DD HH:mm:ss' -> 'HH:mm dd/MM/yyyy'
export const dateTime = (s) => (s ? `${s.slice(11, 16)} ${dateOnly(s)}` : '');
export const dateOnly = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '');

const pad = (n) => String(n).padStart(2, '0');
export const toDateInput = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (dateStr, n) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return toDateInput(new Date(y, m - 1, d + n));
};
export const mondayOf = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const js = new Date(y, m - 1, d).getDay();
  return addDays(dateStr, -((js + 6) % 7));
};

export const WEEKDAYS = ['', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];

export const APPOINTMENT_STATUS = {
  BOOKED: { label: 'Đã đặt', color: 'info' },
  CHECKED_IN: { label: 'Đã check-in', color: 'secondary' },
  IN_PROGRESS: { label: 'Đang thực hiện', color: 'warning' },
  COMPLETED: { label: 'Hoàn thành', color: 'success' },
  CANCELLED: { label: 'Đã hủy', color: 'default' },
};
export const PAYMENT_STATUS = {
  UNPAID: { label: 'Chưa thanh toán', color: 'warning' },
  PAID: { label: 'Đã thanh toán', color: 'success' },
};
export const PAYMENT_METHOD = { ONLINE: 'Thanh toán online', COUNTER: 'Thanh toán tại quầy' };
export const LEAVE_STATUS = {
  PENDING: { label: 'Chờ duyệt', color: 'warning' },
  APPROVED: { label: 'Đã duyệt', color: 'success' },
  REJECTED: { label: 'Từ chối', color: 'error' },
};
export const SESSION_LABEL = { MORNING: 'Buổi sáng', AFTERNOON: 'Buổi chiều' };
export const ROLE_LABEL = { CUSTOMER: 'Khách hàng', DOCTOR: 'Bác sĩ', NURSE: 'Y tá', ADMIN: 'Admin' };
export const SPECIES_LABEL = { ALL: 'Chó và mèo', Chó: 'Chó', Mèo: 'Mèo' }; // loài áp dụng của dịch vụ
export const GENDER_LABEL = { MALE: 'Đực', FEMALE: 'Cái' };
export const CHAT_STATUS = {
  BOT: { label: 'Chatbot', color: 'default' },
  WAITING_STAFF: { label: 'Chờ nhân viên', color: 'warning' },
  WITH_STAFF: { label: 'Đang tư vấn', color: 'info' },
  CLOSED: { label: 'Đã đóng', color: 'default' },
};

// Giờ hiện tại dạng 'YYYY-MM-DD HH:mm:ss' để so với DATETIME từ server (cùng giờ Việt Nam).
export const nowStr = (d = new Date()) => `${toDateInput(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
// 'YYYY-MM-DD HH:mm:ss' <-> giá trị ô <input type="datetime-local"> ('YYYY-MM-DDTHH:mm')
export const toDateTimeInput = (s) => (s ? s.slice(0, 16).replace(' ', 'T') : '');

// Trạng thái hiển thị của bài viết đối với khách.
export const postState = (a, now = nowStr()) => {
  if (a.status === 'DRAFT') return { label: 'Bản nháp', color: 'default' };
  if (a.publish_at > now) return { label: 'Hẹn giờ đăng', color: 'info' };
  if (a.expire_at && a.expire_at <= now) return { label: 'Hết hạn', color: 'default' };
  return { label: 'Đang hiện', color: 'success' };
};
