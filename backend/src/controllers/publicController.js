import { HomeService } from '../services/homeService.js';
import { CatalogService } from '../services/catalogService.js';
import { ReviewService } from '../services/reviewService.js';
import { ContentService } from '../services/contentService.js';
import { UserService } from '../services/userService.js';
import { AppointmentService } from '../services/appointmentService.js';
import { ok } from '../utils/response.js';

const parseIds = (v) => String(v || '').split(',').filter(Boolean);

export const PublicController = {
  // GET /api/home: dịch vụ nổi bật, đội ngũ bác sĩ, nội dung giới thiệu
  home: async (req, res) => ok(res, await HomeService.home()),

  // GET /api/services?keyword=&categoryId=&minPrice=&maxPrice=
  services: async (req, res) => ok(res, await CatalogService.search(req.query)),

  serviceDetail: async (req, res) => ok(res, await CatalogService.activeDetail(req.params.id)),

  // GET /api/services/:id/often-with?limit=3  → dịch vụ hay được đặt chung lịch hẹn, kèm together_count
  oftenWith: async (req, res) => ok(res, await CatalogService.oftenBookedWith(req.params.id, req.query.limit)),

  // GET /api/services/:id/reviews?limit=&offset=&rating=&withComment=1&sort=newest|highest|lowest  → điểm trung bình, số lượt theo từng mức sao và các nhận xét
  serviceReviews: async (req, res) => ok(res, await ReviewService.serviceReviews(req.params.id, req.query)),

  // GET /api/posts?pinned=1  → bài viết đang hiện (pinned=1: chỉ bài ghim cho thanh thông báo đầu trang)
  posts: async (req, res) => ok(res, await ContentService.listVisiblePosts({ pinned: req.query.pinned === '1' })),

  postDetail: async (req, res) => ok(res, await ContentService.visiblePost(req.params.id)),

  categories: async (req, res) => ok(res, await CatalogService.listCategories()),
  doctors: async (req, res) => ok(res, await UserService.listDoctors()),

  // GET /api/booking/slots?date=&serviceIds=1,2  → các giờ còn bác sĩ rảnh
  slots: async (req, res) =>
    ok(res, await AppointmentService.bookingSlots({
      date: req.query.date,
      serviceIds: parseIds(req.query.serviceIds),
      petId: Number(req.query.petId) || null,
    })),

  // GET /api/booking/doctors?date=&startTime=&serviceIds=1,2  → bác sĩ nhận được toàn bộ khoảng thời gian
  freeDoctors: async (req, res) =>
    ok(res, await AppointmentService.bookingDoctors({
      date: req.query.date,
      startTime: req.query.startTime,
      serviceIds: parseIds(req.query.serviceIds),
    })),
};
