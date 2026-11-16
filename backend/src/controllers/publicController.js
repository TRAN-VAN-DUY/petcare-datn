import { ServiceModel } from '../models/serviceModel.js';
import { UserModel } from '../models/userModel.js';
import { SiteContentModel } from '../models/siteContentModel.js';
import { ReviewModel } from '../models/reviewModel.js';
import { PostModel } from '../models/postModel.js';
import { AvailabilityService } from '../services/availabilityService.js';
import { loadServices } from '../services/appointmentService.js';
import { isValidDateStr, isValidTimeStr } from '../utils/time.js';
import { badRequest, notFound } from '../utils/httpError.js';
import { ok } from '../utils/response.js';

const parseIds = (v) => String(v || '').split(',').filter(Boolean);

// Đánh giá hiện công khai: bỏ email và id tài khoản của khách.
const publicReview = ({ customer_email, user_id, appointment_id, status, ...r }) => r;

export const PublicController = {
  // GET /api/home: dịch vụ nổi bật, đội ngũ bác sĩ, nội dung giới thiệu
  async home(req, res) {
    const [featured, doctors, contents, posts] = await Promise.all([
      ServiceModel.search({ featured: true }),
      UserModel.listDoctors(),
      SiteContentModel.all(),
      PostModel.listVisible({ limit: 4 }),
    ]);
    ok(res, { featured, doctors, posts, contents: Object.fromEntries(contents.map((c) => [c.content_key, c])) });
  },

  // GET /api/services?keyword=&categoryId=&minPrice=&maxPrice=
  async services(req, res) {
    const { keyword, categoryId, minPrice, maxPrice } = req.query;
    ok(res, await ServiceModel.search({ keyword, categoryId, minPrice, maxPrice }));
  },

  async serviceDetail(req, res) {
    const s = await ServiceModel.findById(req.params.id);
    if (!s || s.status !== 'ACTIVE') throw notFound('Không tìm thấy dịch vụ');
    const gallery = await ServiceModel.gallery(s.id);
    // images: ảnh chính đứng đầu, sau đó là ảnh phụ (dùng cho bộ sưu tập ở trang chi tiết).
    ok(res, { ...s, gallery, images: [s.image_url, ...gallery].filter(Boolean) });
  },

  // GET /api/services/:id/reviews?limit=&offset=  → điểm trung bình, số lượt theo từng mức sao và các nhận xét
  async serviceReviews(req, res) {
    const s = await ServiceModel.findById(req.params.id);
    if (!s || s.status !== 'ACTIVE') throw notFound('Không tìm thấy dịch vụ');
    const limit = Math.min(Number(req.query.limit) || 10, 50);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const sort = ReviewModel.SORTS.includes(req.query.sort) ? req.query.sort : 'newest';
    const filter = {
      rating: req.query.rating,
      withComment: ['1', 'true'].includes(String(req.query.withComment ?? '').toLowerCase()),
    };
    const [summary, total, items] = await Promise.all([
      ReviewModel.summaryByService(s.id),
      ReviewModel.countVisibleByService(s.id, filter),
      ReviewModel.listVisibleByService(s.id, { limit, offset, sort, ...filter }),
    ]);
    ok(res, { summary, total, items: items.map(publicReview) });
  },

  // GET /api/posts?pinned=1  → bài viết đang hiện (pinned=1: chỉ bài ghim cho thanh thông báo đầu trang)
  posts: async (req, res) => ok(res, await PostModel.listVisible({ pinned: req.query.pinned === '1' })),

  async postDetail(req, res) {
    const p = await PostModel.findVisibleById(req.params.id);
    if (!p) throw notFound('Không tìm thấy bài viết hoặc bài viết đã hết hạn');
    ok(res, p);
  },

  categories: async (req, res) => ok(res, await ServiceModel.listCategories()),
  doctors: async (req, res) => ok(res, await UserModel.listDoctors()),

  // GET /api/booking/slots?date=&serviceIds=1,2  → các giờ còn bác sĩ rảnh
  async slots(req, res) {
    const { date } = req.query;
    if (!isValidDateStr(date)) throw badRequest('Ngày không hợp lệ');
    const { totalDuration, totalAmount } = await loadServices(parseIds(req.query.serviceIds));
    const petId = Number(req.query.petId) || null;
    ok(res, { totalDuration, totalAmount, slots: await AvailabilityService.availableSlots(date, totalDuration, { petId }) });
  },

  // GET /api/booking/doctors?date=&startTime=&serviceIds=1,2  → bác sĩ nhận được toàn bộ khoảng thời gian
  async freeDoctors(req, res) {
    const { date, startTime } = req.query;
    if (!isValidDateStr(date) || !isValidTimeStr(startTime)) throw badRequest('Ngày hoặc giờ không hợp lệ');
    const { totalDuration } = await loadServices(parseIds(req.query.serviceIds));
    ok(res, await AvailabilityService.freeDoctors(date, startTime, totalDuration));
  },
};
