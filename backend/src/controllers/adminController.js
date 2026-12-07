import { UserService } from '../services/userService.js';
import { CatalogService } from '../services/catalogService.js';
import { ScheduleService } from '../services/scheduleService.js';
import { LeaveService } from '../services/leaveService.js';
import { AppointmentService } from '../services/appointmentService.js';
import { PetService } from '../services/petService.js';
import { ContentService } from '../services/contentService.js';
import { ReviewService } from '../services/reviewService.js';
import { ok, created } from '../utils/response.js';

// Controller chỉ đọc request, gọi service rồi trả response; nghiệp vụ và kiểm tra dữ liệu nằm ở services/.
export const AdminController = {
  // ---- Tài khoản khách ----
  customers: async (req, res) => ok(res, await UserService.listCustomers(req.query)),

  customerDetail: async (req, res) => ok(res, await UserService.customerDetail(req.params.id)),

  // Khóa thì hủy luôn phiên đăng nhập đang có.
  async setCustomerStatus(req, res) {
    const { status } = req.body;
    const user = await UserService.setCustomerStatus(req.params.id, status);
    ok(res, user, status === 'LOCKED' ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản');
  },

  // ---- Tài khoản nhân viên ----
  staff: async (req, res) => ok(res, await UserService.listStaff(req.query)),

  // GET /api/admin/users/lookup?email=  → tài khoản đã có (để điền sẵn form thêm nhân viên)
  lookupUser: async (req, res) => ok(res, await UserService.lookupByEmail(req.query.email)),

  // Email chưa có: tạo mới. Email đã có (ví dụ khách đã từng đăng nhập): cập nhật thông tin và vai trò, giữ nguyên lịch sử.
  async createStaff(req, res) {
    const { isNew, user } = await UserService.createStaff(req.user, req.body);
    if (isNew) return created(res, user, 'Đã tạo tài khoản');
    ok(res, user, 'Đã cập nhật vai trò cho tài khoản có sẵn');
  },

  updateStaff: async (req, res) => ok(res, await UserService.updateStaff(req.user, req.params.id, req.body), 'Đã lưu tài khoản'),

  // ---- Dịch vụ ----
  services: async (req, res) => ok(res, await CatalogService.adminSearch(req.query)),
  createService: async (req, res) => created(res, await CatalogService.create(req.body), 'Đã thêm dịch vụ'),
  updateService: async (req, res) => ok(res, await CatalogService.update(req.params.id, req.body), 'Đã lưu dịch vụ'),
  renameCategory: async (req, res) => ok(res, await CatalogService.renameCategory(req.params.id, req.body), 'Đã đổi tên loại dịch vụ'),
  createCategory: async (req, res) => created(res, await CatalogService.createCategory(req.body), 'Đã thêm loại dịch vụ'),

  // ---- Lịch làm việc và lịch nghỉ ----
  // PUT /api/admin/doctors/:id/schedule  body: { days: [{ weekday, startTime, endTime }] }
  updateSchedule: async (req, res) => ok(res, await ScheduleService.updateDoctorSchedule(req.params.id, req.body), 'Đã lưu lịch làm việc'),

  async leaves(req, res) {
    ok(res, await LeaveService.listWithWarnings({ status: req.query.status, doctorId: req.query.doctorId }));
  },
  reviewLeave: async (req, res) => ok(res, await LeaveService.review(Number(req.params.id), req.user.id, req.body), 'Đã cập nhật yêu cầu nghỉ'),

  // ---- Lịch hẹn ----
  appointments: async (req, res) => ok(res, await AppointmentService.listForAdmin(req.query)),
  updateAppointmentStatus: async (req, res) =>
    ok(res, await AppointmentService.adminUpdateStatus(Number(req.params.id), req.body), 'Đã cập nhật lịch hẹn'),

  // PUT /api/admin/appointments/:id/schedule  body: { date, startTime, doctorId }
  rescheduleAppointment: async (req, res) =>
    ok(res, await AppointmentService.adminReschedule(Number(req.params.id), req.body), 'Đã đổi lịch hẹn, khách nhận được thông báo'),

  // PUT /api/admin/appointments/:id/record  body: { notes, healthStatus, weightKg }
  updateRecord: async (req, res) => ok(res, await AppointmentService.adminUpdateRecord(Number(req.params.id), req.body), 'Đã lưu hồ sơ khám'),

  // ---- Sửa thông tin khách ----
  updateCustomer: async (req, res) => ok(res, await UserService.updateCustomer(req.params.id, req.body), 'Đã lưu thông tin khách hàng'),

  // ---- Thú cưng ----
  pets: async (req, res) => ok(res, await PetService.search(req.query.keyword)),
  // Thêm thú cưng cho một khách (ownerId), sửa (có thể đổi chủ), xóa khi chưa có lịch hẹn.
  createPet: async (req, res) => created(res, await PetService.adminCreate(req.body), 'Đã thêm thú cưng'),
  updatePet: async (req, res) => ok(res, await PetService.adminUpdate(req.params.id, req.body), 'Đã lưu thú cưng'),
  deletePet: async (req, res) => ok(res, await PetService.adminDelete(req.params.id), 'Đã xóa thú cưng'),
  petDetail: async (req, res) => ok(res, await PetService.adminDetail(req.params.id)),

  // ---- Nội dung trang chủ ----
  updateContent: async (req, res) => ok(res, await ContentService.updateSiteContent(req.params.key, req.body), 'Đã lưu nội dung'),

  // ---- Đánh giá dịch vụ ----
  // GET /api/admin/reviews?serviceId=&rating=&status=&replied=&keyword=
  reviews: async (req, res) => ok(res, await ReviewService.adminSearch(req.query)),

  // Ẩn (HIDDEN) nhận xét không phù hợp hoặc hiện lại (VISIBLE). Không xóa để còn đối chiếu.
  async setReviewStatus(req, res) {
    const review = await ReviewService.setStatus(req.params.id, req.body.status);
    ok(res, review, req.body.status === 'HIDDEN' ? 'Đã ẩn đánh giá' : 'Đã hiện lại đánh giá');
  },

  // PUT /api/admin/reviews/:id/reply  { reply }  → phản hồi công khai của phòng khám (rỗng: xóa phản hồi)
  async replyReview(req, res) {
    const review = await ReviewService.reply(req.params.id, req.body, req.user.id);
    ok(res, review, review.reply ? 'Đã lưu phản hồi' : 'Đã xóa phản hồi');
  },

  // ---- Bài viết ----
  posts: async (req, res) => ok(res, await ContentService.listAllPosts()),
  createPost: async (req, res) => created(res, await ContentService.createPost(req.body, req.user.id), 'Đã đăng bài viết'),
  updatePost: async (req, res) => ok(res, await ContentService.updatePost(req.params.id, req.body), 'Đã lưu bài viết'),
  deletePost: async (req, res) => ok(res, await ContentService.deletePost(req.params.id), 'Đã xóa bài viết'),
};
