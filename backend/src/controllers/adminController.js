import { withTransaction } from '../config/db.js';
import { UserModel } from '../models/userModel.js';
import { ServiceModel } from '../models/serviceModel.js';
import { ScheduleModel } from '../models/scheduleModel.js';
import { AppointmentModel } from '../models/appointmentModel.js';
import { PetModel } from '../models/petModel.js';
import { SiteContentModel } from '../models/siteContentModel.js';
import { ReviewModel } from '../models/reviewModel.js';
import { PostModel } from '../models/postModel.js';
import { validatePet } from './customerController.js';
import { LeaveService } from '../services/leaveService.js';
import { AppointmentService, getPetHistory } from '../services/appointmentService.js';
import { AuthService } from '../services/authService.js';
import { PHONE_REGEX } from '../services/appointmentService.js';
import { isValidTimeStr, timeToMinutes, todayStr, toDateTimeStr, weekdayOf } from '../utils/time.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/httpError.js';
import { query } from '../config/db.js';
import { ok, created } from '../utils/response.js';

// Trang "Nhân viên" liệt kê bác sĩ, y tá, admin; khi sửa được chọn mọi vai trò (kể cả đưa về khách hàng).
const STAFF_ROLES = ['DOCTOR', 'NURSE', 'ADMIN'];
const ALL_ROLES = ['CUSTOMER', 'DOCTOR', 'NURSE', 'ADMIN'];
const ACTIVE_APPT = ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Nhận 'YYYY-MM-DD HH:mm', 'YYYY-MM-DDTHH:mm' (ô datetime-local) hoặc có giây; trả về 'YYYY-MM-DD HH:mm:00'.
function parseDateTime(v, label) {
  if (v === undefined || v === null || v === '') return null;
  const m = /^(\d{4}-\d{2}-\d{2})[ T]([01]\d|2[0-3]):([0-5]\d)(:\d{2})?$/.exec(String(v).trim());
  if (!m) throw badRequest(`${label} không hợp lệ`);
  return `${m[1]} ${m[2]}:${m[3]}:00`;
}

function validatePost(b) {
  const title = String(b.title || '').trim();
  const content = String(b.content || '').trim();
  if (!title || !content) throw badRequest('Vui lòng nhập tiêu đề và nội dung');
  if (title.length > 200) throw badRequest('Tiêu đề tối đa 200 ký tự');
  const summary = String(b.summary || '').trim();
  if (summary.length > 300) throw badRequest('Mô tả ngắn tối đa 300 ký tự');
  if (!['DRAFT', 'PUBLISHED'].includes(b.status)) throw badRequest('Trạng thái không hợp lệ');
  const publishAt = parseDateTime(b.publishAt, 'Thời gian đăng') || toDateTimeStr(new Date());
  const expireAt = parseDateTime(b.expireAt, 'Thời gian hết hạn');
  if (expireAt && expireAt <= publishAt) throw badRequest('Thời gian hết hạn phải sau thời gian đăng');
  return { title, summary, content, imageUrl: b.imageUrl, isPinned: Boolean(b.isPinned), status: b.status, publishAt, expireAt };
}

function validateService(b) {
  if (!b.name?.trim() || !b.categoryId) throw badRequest('Vui lòng nhập tên và loại dịch vụ');
  if (!(Number.isInteger(Number(b.price)) && Number(b.price) >= 0)) throw badRequest('Giá không hợp lệ');
  if (!(Number.isInteger(Number(b.durationMinutes)) && Number(b.durationMinutes) > 0 && Number(b.durationMinutes) <= 480)) {
    throw badRequest('Thời lượng không hợp lệ');
  }
  const text = (v) => String(v || '').trim();
  if (b.gallery !== undefined && !Array.isArray(b.gallery)) throw badRequest('Ảnh phụ phải là danh sách đường dẫn');
  const gallery = (b.gallery || []).map(text).filter(Boolean);
  if (gallery.length > 8) throw badRequest('Tối đa 8 ảnh phụ cho mỗi dịch vụ');
  if (gallery.some((u) => !/^https?:\/\//.test(u) || u.length > 500)) throw badRequest('Đường dẫn ảnh phụ không hợp lệ');
  if (text(b.description).length > 5000 || text(b.processSteps).length > 5000 || text(b.preparationNotes).length > 5000) {
    throw badRequest('Mô tả, quy trình, lưu ý tối đa 5.000 ký tự mỗi mục');
  }
  return {
    ...b,
    name: b.name.trim(),
    description: text(b.description),
    processSteps: text(b.processSteps),
    preparationNotes: text(b.preparationNotes),
    price: Number(b.price),
    durationMinutes: Number(b.durationMinutes),
    status: b.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    gallery: b.gallery === undefined ? undefined : gallery,
  };
}

function validateStaff(b, { isNew }) {
  if (!b.fullName?.trim()) throw badRequest('Vui lòng nhập họ tên');
  if (isNew && !EMAIL_REGEX.test(b.email || '')) throw badRequest('Email Google không hợp lệ');
  if (!ALL_ROLES.includes(b.role)) throw badRequest('Vai trò không hợp lệ');
  if (b.phone && !PHONE_REGEX.test(b.phone)) throw badRequest('Số điện thoại không đúng định dạng');
  return { ...b, fullName: b.fullName.trim(), experienceYears: b.experienceYears === '' ? null : b.experienceYears };
}

// Kiểm tra trước khi đổi vai trò hoặc khóa tài khoản.
async function guardRoleChange(actor, target, { role, status }) {
  const isSelf = actor.id === target.id;
  if (isSelf && role !== target.role) throw forbidden('Bạn không thể tự đổi vai trò của chính mình');
  if (isSelf && status === 'LOCKED') throw forbidden('Bạn không thể tự khóa tài khoản của chính mình');

  const losingAdmin = target.role === 'ADMIN' && target.status === 'ACTIVE' && (role !== 'ADMIN' || status === 'LOCKED');
  if (losingAdmin) {
    const [{ n }] = await query("SELECT COUNT(*) AS n FROM users WHERE role = 'ADMIN' AND status = 'ACTIVE' AND id <> ?", [target.id]);
    if (n === 0) throw badRequest('Hệ thống cần ít nhất một Admin đang hoạt động');
  }

  if (target.role === 'DOCTOR' && (role !== 'DOCTOR' || status === 'LOCKED')) {
    const upcoming = (await AppointmentModel.list({ doctorId: target.id, from: todayStr(), limit: 500 }))
      .filter((a) => ACTIVE_APPT.includes(a.status));
    if (upcoming.length) throw badRequest(`Bác sĩ còn ${upcoming.length} lịch hẹn sắp tới, hãy hủy hoặc chuyển các lịch đó trước`);
  }
}

export const AdminController = {
  // ---- Tài khoản khách ----
  async customers(req, res) {
    ok(res, await UserModel.list({ roles: ['CUSTOMER'], keyword: req.query.keyword, status: req.query.status }));
  },

  async customerDetail(req, res) {
    const u = await UserModel.findById(req.params.id);
    if (!u || u.role !== 'CUSTOMER') throw notFound('Không tìm thấy tài khoản');
    const [[stats], pets, appointments] = await Promise.all([
      UserModel.list({ roles: ['CUSTOMER'], keyword: u.email, limit: 1 }),
      PetModel.listByOwner(u.id),
      AppointmentModel.list({ userId: u.id, limit: 20 }),
    ]);
    ok(res, { ...stats, ...u, pets, appointments });
  },

  // Khóa thì hủy luôn phiên đăng nhập đang có.
  async setCustomerStatus(req, res) {
    const { status } = req.body;
    if (!['ACTIVE', 'LOCKED'].includes(status)) throw badRequest('Trạng thái không hợp lệ');
    const u = await UserModel.findById(req.params.id);
    if (!u || u.role !== 'CUSTOMER') throw notFound('Không tìm thấy tài khoản');
    await UserModel.setStatus(u.id, status);
    if (status === 'LOCKED') await AuthService.revokeAllSessions(u.id);
    ok(res, await UserModel.findById(u.id), status === 'LOCKED' ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản');
  },

  // ---- Tài khoản nhân viên ----
  staff: async (req, res) => ok(res, await UserModel.list({ roles: STAFF_ROLES, keyword: req.query.keyword, status: req.query.status })),

  // GET /api/admin/users/lookup?email=  → tài khoản đã có (để điền sẵn form thêm nhân viên)
  async lookupUser(req, res) {
    const email = (req.query.email || '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(email)) return ok(res, null);
    const u = await UserModel.findByEmail(email);
    if (!u) return ok(res, null);
    const [pets, appointments] = await Promise.all([
      PetModel.listByOwner(u.id),
      AppointmentModel.list({ userId: u.id, limit: 500 }),
    ]);
    ok(res, {
      ...u,
      petCount: pets.length,
      upcomingAppointmentCount: appointments.filter((a) => ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS'].includes(a.status)).length,
    });
  },

  // Email chưa có: tạo mới. Email đã có (ví dụ khách đã từng đăng nhập): cập nhật thông tin và vai trò, giữ nguyên lịch sử.
  async createStaff(req, res) {
    const d = validateStaff(req.body, { isNew: true });
    const existing = await UserModel.findByEmail(d.email);
    if (!existing) return created(res, await UserModel.createStaff(d), 'Đã tạo tài khoản');
    await guardRoleChange(req.user, existing, { role: d.role, status: existing.status });
    await UserModel.updateStaff(existing.id, { ...d, status: existing.status });
    if (d.role !== existing.role) await AuthService.revokeAllSessions(existing.id); // đăng nhập lại để nhận vai trò mới
    ok(res, await UserModel.findById(existing.id), 'Đã cập nhật vai trò cho tài khoản có sẵn');
  },

  async updateStaff(req, res) {
    const u = await UserModel.findById(req.params.id);
    if (!u) throw notFound('Không tìm thấy tài khoản');
    const d = validateStaff(req.body, { isNew: false });
    const status = d.status === 'LOCKED' ? 'LOCKED' : 'ACTIVE';
    await guardRoleChange(req.user, u, { role: d.role, status });
    await UserModel.updateStaff(u.id, { ...d, status });
    if (status === 'LOCKED' || d.role !== u.role) await AuthService.revokeAllSessions(u.id);
    ok(res, await UserModel.findById(u.id), 'Đã lưu tài khoản');
  },

  // ---- Dịch vụ ----
  async services(req, res) {
    const list = await ServiceModel.search({ keyword: req.query.keyword, categoryId: req.query.categoryId, includeInactive: true });
    const gallery = await ServiceModel.galleryOf(list.map((s) => s.id));
    ok(res, list.map((s) => ({ ...s, gallery: gallery.get(s.id) || [] })));
  },
  async createService(req, res) {
    const d = validateService(req.body);
    const s = await ServiceModel.create(d);
    if (d.gallery) await ServiceModel.setGallery(s.id, d.gallery);
    created(res, { ...s, gallery: await ServiceModel.gallery(s.id) }, 'Đã thêm dịch vụ');
  },
  async updateService(req, res) {
    if (!(await ServiceModel.findById(req.params.id))) throw notFound('Không tìm thấy dịch vụ');
    const d = validateService(req.body);
    await ServiceModel.update(req.params.id, d);
    // Không gửi gallery thì giữ nguyên ảnh phụ (client cũ không biết trường này).
    if (d.gallery) await ServiceModel.setGallery(Number(req.params.id), d.gallery);
    ok(res, { ...(await ServiceModel.findById(req.params.id)), gallery: await ServiceModel.gallery(req.params.id) }, 'Đã lưu dịch vụ');
  },
  async renameCategory(req, res) {
    const name = String(req.body.name || '').trim();
    if (!name) throw badRequest('Vui lòng nhập tên loại dịch vụ');
    await ServiceModel.renameCategory(req.params.id, name);
    ok(res, await ServiceModel.listCategories(), 'Đã đổi tên loại dịch vụ');
  },

  async createCategory(req, res) {
    if (!req.body.name?.trim()) throw badRequest('Vui lòng nhập tên loại dịch vụ');
    await ServiceModel.createCategory(req.body.name.trim());
    created(res, await ServiceModel.listCategories(), 'Đã thêm loại dịch vụ');
  },

  // ---- Lịch làm việc và lịch nghỉ ----
  // PUT /api/admin/doctors/:id/schedule  body: { days: [{ weekday, startTime, endTime }] }
  async updateSchedule(req, res) {
    const doctor = await UserModel.findById(req.params.id);
    if (!doctor || doctor.role !== 'DOCTOR') throw notFound('Không tìm thấy bác sĩ');
    const days = req.body.days || [];
    for (const d of days) {
      if (!(d.weekday >= 1 && d.weekday <= 7) || !isValidTimeStr(d.startTime) || !isValidTimeStr(d.endTime)) {
        throw badRequest('Lịch làm việc không hợp lệ');
      }
      if (timeToMinutes(d.startTime) >= timeToMinutes(d.endTime)) throw badRequest('Giờ bắt đầu phải trước giờ kết thúc');
    }
    // Không để lịch hẹn đã đặt của khách rơi ra ngoài giờ làm mới (bỏ ngày làm, rút ngắn giờ).
    const WD = ['', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
    const outside = (await AppointmentModel.upcomingByDoctor(doctor.id, toDateTimeStr(new Date()))).filter((a) => {
      const work = days.find((d) => Number(d.weekday) === weekdayOf(a.start_at.slice(0, 10)));
      return !work || timeToMinutes(a.start_at.slice(11, 16)) < timeToMinutes(work.startTime) || timeToMinutes(a.end_at.slice(11, 16)) > timeToMinutes(work.endTime);
    });
    if (outside.length) {
      const list = outside.slice(0, 5).map((a) => {
        const d = a.start_at.slice(0, 10);
        return `#${a.id} ${WD[weekdayOf(d)]} ${d.slice(8, 10)}/${d.slice(5, 7)} ${a.start_at.slice(11, 16)}–${a.end_at.slice(11, 16)} (bé ${a.pet_name}, ${a.customer_name})`;
      });
      throw conflict(`Không lưu được: còn ${outside.length} lịch hẹn của khách nằm ngoài lịch làm mới: ${list.join('; ')}${outside.length > 5 ? '…' : ''}. Hãy hủy hoặc chuyển các lịch hẹn đó trước.`);
    }
    await withTransaction((conn) => ScheduleModel.replace(doctor.id, days, conn));
    ok(res, (await ScheduleModel.getForDoctors([doctor.id])).get(doctor.id), 'Đã lưu lịch làm việc');
  },

  async leaves(req, res) {
    ok(res, await LeaveService.listWithWarnings({ status: req.query.status, doctorId: req.query.doctorId }));
  },
  reviewLeave: async (req, res) => ok(res, await LeaveService.review(Number(req.params.id), req.user.id, req.body), 'Đã cập nhật yêu cầu nghỉ'),

  // ---- Lịch hẹn ----
  async appointments(req, res) {
    const { from, to, doctorId, status, keyword, userId } = req.query;
    ok(res, await AppointmentModel.list({ from, to, doctorId, status, keyword, userId }));
  },
  updateAppointmentStatus: async (req, res) =>
    ok(res, await AppointmentService.adminUpdateStatus(Number(req.params.id), req.body), 'Đã cập nhật lịch hẹn'),

  // PUT /api/admin/appointments/:id/schedule  body: { date, startTime, doctorId }
  rescheduleAppointment: async (req, res) =>
    ok(res, await AppointmentService.adminReschedule(Number(req.params.id), req.body), 'Đã đổi lịch hẹn, khách nhận được thông báo'),

  // PUT /api/admin/appointments/:id/record  body: { notes, healthStatus, weightKg }
  updateRecord: async (req, res) => ok(res, await AppointmentService.adminUpdateRecord(Number(req.params.id), req.body), 'Đã lưu hồ sơ khám'),

  // ---- Sửa thông tin khách ----
  async updateCustomer(req, res) {
    const u = await UserModel.findById(req.params.id);
    if (!u || u.role !== 'CUSTOMER') throw notFound('Không tìm thấy tài khoản');
    const fullName = String(req.body.fullName || '').trim();
    const phone = String(req.body.phone || '').trim();
    if (!fullName) throw badRequest('Vui lòng nhập họ tên');
    if (phone && !PHONE_REGEX.test(phone)) throw badRequest('Số điện thoại không đúng định dạng');
    await UserModel.updateProfile(u.id, { fullName, phone: phone || null, address: String(req.body.address || '').trim() || null, avatarUrl: req.body.avatarUrl || null });
    AuthService.refreshCachedUser(u.id);
    ok(res, await UserModel.findById(u.id), 'Đã lưu thông tin khách hàng');
  },

  // ---- Thú cưng ----
  pets: async (req, res) => ok(res, await PetModel.search(req.query.keyword)),
  // Thêm thú cưng cho một khách (ownerId), sửa (có thể đổi chủ), xóa khi chưa có lịch hẹn.
  async createPet(req, res) {
    const owner = await UserModel.findById(req.body.ownerId);
    if (!owner || owner.role !== 'CUSTOMER') throw badRequest('Vui lòng chọn chủ thú cưng');
    created(res, await PetModel.create(owner.id, validatePet(req.body)), 'Đã thêm thú cưng');
  },

  async updatePet(req, res) {
    const pet = await PetModel.findById(req.params.id);
    if (!pet) throw notFound('Không tìm thấy thú cưng');
    const data = validatePet(req.body);
    if (req.body.ownerId && Number(req.body.ownerId) !== pet.owner_id) {
      const owner = await UserModel.findById(req.body.ownerId);
      if (!owner || owner.role !== 'CUSTOMER') throw badRequest('Chủ mới phải là tài khoản khách hàng');
      await PetModel.setOwner(pet.id, owner.id);
    }
    await PetModel.update(pet.id, data);
    ok(res, await PetModel.findById(pet.id), 'Đã lưu thú cưng');
  },

  async deletePet(req, res) {
    const pet = await PetModel.findById(req.params.id);
    if (!pet) throw notFound('Không tìm thấy thú cưng');
    const n = await PetModel.appointmentCount(pet.id);
    if (n) throw badRequest(`Bé ${pet.name} đã có ${n} lịch hẹn, không xóa được để giữ hồ sơ khám. Có thể sửa thông tin thay vì xóa.`);
    await PetModel.remove(pet.id);
    ok(res, null, 'Đã xóa thú cưng');
  },

  async petDetail(req, res) {
    const pet = await PetModel.findById(req.params.id);
    if (!pet) throw notFound('Không tìm thấy thú cưng');
    const history = await getPetHistory(pet.id);
    ok(res, { pet, history, appointments: history.map(({ services, record, ...a }) => a) });
  },

  // ---- Nội dung trang chủ ----
  async updateContent(req, res) {
    await SiteContentModel.upsert(req.params.key, req.body.title || null, req.body.body || null);
    ok(res, await SiteContentModel.all(), 'Đã lưu nội dung');
  },

  // ---- Đánh giá dịch vụ ----
  // GET /api/admin/reviews?serviceId=&rating=&status=&keyword=
  reviews: async (req, res) => ok(res, await ReviewModel.search(req.query)),

  // Ẩn (HIDDEN) nhận xét không phù hợp hoặc hiện lại (VISIBLE). Không xóa để còn đối chiếu.
  async setReviewStatus(req, res) {
    if (!['VISIBLE', 'HIDDEN'].includes(req.body.status)) throw badRequest('Trạng thái không hợp lệ');
    if (!(await ReviewModel.findById(req.params.id))) throw notFound('Không tìm thấy đánh giá');
    await ReviewModel.setStatus(req.params.id, req.body.status);
    ok(res, await ReviewModel.findById(req.params.id), req.body.status === 'HIDDEN' ? 'Đã ẩn đánh giá' : 'Đã hiện lại đánh giá');
  },

  // ---- Bài viết ----
  posts: async (req, res) => ok(res, await PostModel.listAll()),

  async createPost(req, res) {
    const id = await PostModel.create(validatePost(req.body), req.user.id);
    created(res, await PostModel.findById(id), 'Đã đăng bài viết');
  },

  async updatePost(req, res) {
    if (!(await PostModel.findById(req.params.id))) throw notFound('Không tìm thấy bài viết');
    await PostModel.update(req.params.id, validatePost(req.body));
    ok(res, await PostModel.findById(req.params.id), 'Đã lưu bài viết');
  },

  async deletePost(req, res) {
    if (!(await PostModel.findById(req.params.id))) throw notFound('Không tìm thấy bài viết');
    await PostModel.remove(req.params.id);
    ok(res, null, 'Đã xóa bài viết');
  },
};
