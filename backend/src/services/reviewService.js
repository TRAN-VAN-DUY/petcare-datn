import { ReviewModel } from '../models/reviewModel.js';
import { ServiceModel } from '../models/serviceModel.js';
import { NotificationModel } from '../models/notificationModel.js';
import { REVIEW_REQUEST } from './notificationService.js';
import { getOwnAppointment } from './appointmentService.js';
import { badRequest, notFound } from '../utils/httpError.js';

const MAX_COMMENT = 1000;

// Rút gọn tên khách khi hiện công khai: Nguyễn Thị Hoa → Nguyễn T. Hoa.
const shortName = (name = '') => {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 2) return name;
  return [parts[0], ...parts.slice(1, -1).map((p) => `${p[0]}.`), parts.at(-1)].join(' ');
};

// Đánh giá hiện công khai: bỏ email, id tài khoản của khách và người trả lời; rút gọn tên khách.
const publicReview = ({ customer_email, user_id, appointment_id, status, replied_by, replied_by_name, customer_name, ...r }) => ({
  ...r,
  customer_name: shortName(customer_name),
});

export const ReviewService = {
  // Điểm trung bình, số lượt theo từng mức sao và các nhận xét của một dịch vụ đang hoạt động.
  // Lọc: rating (1–5), withComment=1 (chỉ đánh giá có nhận xét); sort: newest | highest | lowest.
  async serviceReviews(serviceId, { limit: rawLimit, offset: rawOffset, rating, withComment, sort }) {
    const s = await ServiceModel.findById(serviceId);
    if (!s || s.status !== 'ACTIVE') throw notFound('Không tìm thấy dịch vụ');
    const limit = Math.min(Number(rawLimit) || 10, 50);
    const offset = Math.max(Number(rawOffset) || 0, 0);
    const safeSort = ReviewModel.SORTS.includes(sort) ? sort : 'newest';
    const filter = { rating, withComment: ['1', 'true'].includes(String(withComment ?? '').toLowerCase()) };
    const [summary, total, items] = await Promise.all([
      ReviewModel.summaryByService(s.id),
      ReviewModel.countVisibleByService(s.id, filter),
      ReviewModel.listVisibleByService(s.id, { limit, offset, sort: safeSort, ...filter }),
    ]);
    return { summary, total, items: items.map(publicReview) };
  },

  // Khách đánh giá lịch hẹn đã hoàn thành; mỗi dịch vụ trong lịch hẹn một đánh giá, gửi lại là sửa.
  async saveForAppointment(user, appointmentId, body) {
    const a = await getOwnAppointment(user, appointmentId);
    if (a.status !== 'COMPLETED') throw badRequest('Chỉ đánh giá được lịch hẹn đã hoàn thành');
    const list = Array.isArray(body.reviews) ? body.reviews : [];
    if (!list.length) throw badRequest('Vui lòng chọn số sao cho ít nhất một dịch vụ');
    const serviceIds = new Set(a.services.map((s) => s.service_id));
    const clean = list.map((r) => {
      const serviceId = Number(r.serviceId);
      const rating = Number(r.rating);
      const comment = String(r.comment || '').trim();
      if (!serviceIds.has(serviceId)) throw badRequest('Dịch vụ không thuộc lịch hẹn này');
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw badRequest('Số sao phải từ 1 đến 5');
      if (comment.length > MAX_COMMENT) throw badRequest(`Nhận xét tối đa ${MAX_COMMENT} ký tự`);
      return { appointmentId: a.id, serviceId, userId: user.id, rating, comment };
    });
    for (const r of clean) await ReviewModel.upsert(r);
    await NotificationModel.markReadByAppointment(user.id, a.id, REVIEW_REQUEST);
    return ReviewModel.listByAppointment(a.id);
  },

  // ---- Admin ----
  // filter: { serviceId, rating, status, replied (1 | 0), keyword }
  adminSearch: (filter) => ReviewModel.search(filter),

  // Ẩn (HIDDEN) nhận xét không phù hợp hoặc hiện lại (VISIBLE). Không xóa để còn đối chiếu.
  async setStatus(id, status) {
    if (!['VISIBLE', 'HIDDEN'].includes(status)) throw badRequest('Trạng thái không hợp lệ');
    if (!(await ReviewModel.findById(id))) throw notFound('Không tìm thấy đánh giá');
    await ReviewModel.setStatus(id, status);
    return ReviewModel.findById(id);
  },

  // Phản hồi công khai của phòng khám dưới nhận xét. Nội dung rỗng là xóa phản hồi.
  async reply(id, body, userId) {
    const reply = String(body?.reply || '').trim();
    if (reply.length > MAX_COMMENT) throw badRequest(`Phản hồi tối đa ${MAX_COMMENT} ký tự`);
    if (!(await ReviewModel.findById(id))) throw notFound('Không tìm thấy đánh giá');
    await ReviewModel.setReply(id, reply || null, userId);
    return ReviewModel.findById(id);
  },
};
