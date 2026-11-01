import { ReviewModel } from '../models/reviewModel.js';
import { ServiceModel } from '../models/serviceModel.js';
import { NotificationModel } from '../models/notificationModel.js';
import { REVIEW_REQUEST } from './notificationService.js';
import { getOwnAppointment } from './appointmentService.js';
import { badRequest, notFound } from '../utils/httpError.js';

const MAX_COMMENT = 1000;

// Đánh giá hiện công khai: bỏ email và id tài khoản của khách.
const publicReview = ({ customer_email, user_id, appointment_id, status, ...r }) => r;

export const ReviewService = {
  // Điểm trung bình, số lượt theo từng mức sao và các nhận xét của một dịch vụ đang hoạt động.
  async serviceReviews(serviceId, { limit: rawLimit, offset: rawOffset }) {
    const s = await ServiceModel.findById(serviceId);
    if (!s || s.status !== 'ACTIVE') throw notFound('Không tìm thấy dịch vụ');
    const limit = Math.min(Number(rawLimit) || 10, 50);
    const offset = Math.max(Number(rawOffset) || 0, 0);
    const [summary, items] = await Promise.all([
      ReviewModel.summaryByService(s.id),
      ReviewModel.listVisibleByService(s.id, { limit, offset }),
    ]);
    return { summary, items: items.map(publicReview) };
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
  // filter: { serviceId, rating, status, keyword }
  adminSearch: (filter) => ReviewModel.search(filter),

  // Ẩn (HIDDEN) nhận xét không phù hợp hoặc hiện lại (VISIBLE). Không xóa để còn đối chiếu.
  async setStatus(id, status) {
    if (!['VISIBLE', 'HIDDEN'].includes(status)) throw badRequest('Trạng thái không hợp lệ');
    if (!(await ReviewModel.findById(id))) throw notFound('Không tìm thấy đánh giá');
    await ReviewModel.setStatus(id, status);
    return ReviewModel.findById(id);
  },
};
