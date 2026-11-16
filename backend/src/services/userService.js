import { UserModel } from '../models/userModel.js';
import { PetModel } from '../models/petModel.js';
import { AppointmentModel } from '../models/appointmentModel.js';
import { AuthService, toAuthUser } from './authService.js';
import { PHONE_REGEX } from './appointmentService.js';
import { todayStr } from '../utils/time.js';
import { badRequest, forbidden, notFound } from '../utils/httpError.js';

// Trang "Nhân viên" liệt kê bác sĩ, y tá, admin; khi sửa được chọn mọi vai trò (kể cả đưa về khách hàng).
const STAFF_ROLES = ['DOCTOR', 'NURSE', 'ADMIN'];
const ALL_ROLES = ['CUSTOMER', 'DOCTOR', 'NURSE', 'ADMIN'];
const ACTIVE_APPT = ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS'];
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    const n = await UserModel.countActiveAdminsExcept(target.id);
    if (n === 0) throw badRequest('Hệ thống cần ít nhất một Admin đang hoạt động');
  }

  if (target.role === 'DOCTOR' && (role !== 'DOCTOR' || status === 'LOCKED')) {
    const upcoming = (await AppointmentModel.list({ doctorId: target.id, from: todayStr(), limit: 500 }))
      .filter((a) => ACTIVE_APPT.includes(a.status));
    if (upcoming.length) throw badRequest(`Bác sĩ còn ${upcoming.length} lịch hẹn sắp tới, hãy hủy hoặc chuyển các lịch đó trước`);
  }
}

// Tài khoản khách hàng phải tồn tại và đúng vai trò CUSTOMER.
async function findCustomer(id) {
  const u = await UserModel.findById(id);
  if (!u || u.role !== 'CUSTOMER') throw notFound('Không tìm thấy tài khoản');
  return u;
}

// Kiểm tra thông tin cơ bản khi nhân viên tự sửa hồ sơ.
function staffBasic(b) {
  const fullName = String(b.fullName || '').trim();
  if (!fullName) throw badRequest('Vui lòng nhập họ tên');
  if (fullName.length > 150) throw badRequest('Họ tên tối đa 150 ký tự');
  const phone = String(b.phone || '').trim();
  if (phone && !PHONE_REGEX.test(phone)) throw badRequest('Số điện thoại không đúng định dạng');
  return { fullName, phone, address: String(b.address || '').trim(), avatarUrl: b.avatarUrl || null };
}

export const UserService = {
  // ---- Khách tự sửa thông tin cá nhân ----
  async updateProfile(user, body) {
    const { fullName, phone, address, avatarUrl } = body;
    if (!fullName?.trim()) throw badRequest('Vui lòng nhập họ tên');
    if (phone && !PHONE_REGEX.test(phone)) throw badRequest('Số điện thoại không đúng định dạng');
    await UserModel.updateProfile(user.id, { fullName: fullName.trim(), phone, address, avatarUrl });
    AuthService.refreshCachedUser(user.id);
    return toAuthUser(await UserModel.findById(user.id));
  },

  // ---- Nhân viên (bác sĩ, y tá, admin) xem và sửa hồ sơ của chính mình. Vai trò, trạng thái chỉ Admin đổi được ----
  myProfile: async (user) => toAuthUser(await UserModel.findById(user.id)),

  // PUT /staff/profile (y tá, admin)
  async updateStaffProfile(user, body) {
    await UserModel.updateProfile(user.id, staffBasic(body));
    AuthService.refreshCachedUser(user.id);
    return toAuthUser(await UserModel.findById(user.id));
  },

  // PUT /doctor/profile: thêm số năm kinh nghiệm, thành tựu (hiện ở trang chủ, trang đặt lịch)
  async updateDoctorProfile(user, body) {
    const basic = staffBasic(body);
    const { experienceYears, achievements } = body;
    const years = experienceYears === '' || experienceYears === undefined || experienceYears === null ? null : Number(experienceYears);
    if (years !== null && !(Number.isInteger(years) && years >= 0 && years <= 60)) throw badRequest('Số năm kinh nghiệm không hợp lệ');
    if (achievements && String(achievements).length > 2000) throw badRequest('Thành tựu tối đa 2000 ký tự');
    await UserModel.updateDoctorProfile(user.id, { ...basic, experienceYears: years, achievements: String(achievements || '').trim() });
    AuthService.refreshCachedUser(user.id);
    return toAuthUser(await UserModel.findById(user.id));
  },

  // Đội ngũ bác sĩ đang hoạt động (trang công khai).
  listDoctors: () => UserModel.listDoctors(),

  // ---- Admin: tài khoản khách ----
  listCustomers: ({ keyword, status }) => UserModel.list({ roles: ['CUSTOMER'], keyword, status }),

  async customerDetail(id) {
    const u = await findCustomer(id);
    const [[stats], pets, appointments] = await Promise.all([
      UserModel.list({ roles: ['CUSTOMER'], keyword: u.email, limit: 1 }),
      PetModel.listByOwner(u.id),
      AppointmentModel.list({ userId: u.id, limit: 20 }),
    ]);
    return { ...stats, ...u, pets, appointments };
  },

  // Khóa thì hủy luôn phiên đăng nhập đang có.
  async setCustomerStatus(id, status) {
    if (!['ACTIVE', 'LOCKED'].includes(status)) throw badRequest('Trạng thái không hợp lệ');
    const u = await findCustomer(id);
    await UserModel.setStatus(u.id, status);
    if (status === 'LOCKED') await AuthService.revokeAllSessions(u.id);
    return UserModel.findById(u.id);
  },

  async updateCustomer(id, body) {
    const u = await findCustomer(id);
    const fullName = String(body.fullName || '').trim();
    const phone = String(body.phone || '').trim();
    if (!fullName) throw badRequest('Vui lòng nhập họ tên');
    if (phone && !PHONE_REGEX.test(phone)) throw badRequest('Số điện thoại không đúng định dạng');
    await UserModel.updateProfile(u.id, { fullName, phone: phone || null, address: String(body.address || '').trim() || null, avatarUrl: body.avatarUrl || null });
    AuthService.refreshCachedUser(u.id);
    return UserModel.findById(u.id);
  },

  // ---- Admin: tài khoản nhân viên ----
  listStaff: ({ keyword, status }) => UserModel.list({ roles: STAFF_ROLES, keyword, status }),

  // Tài khoản đã có theo email (để điền sẵn form thêm nhân viên); email sai hoặc chưa có thì trả null.
  async lookupByEmail(rawEmail) {
    const email = (rawEmail || '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(email)) return null;
    const u = await UserModel.findByEmail(email);
    if (!u) return null;
    const [pets, appointments] = await Promise.all([
      PetModel.listByOwner(u.id),
      AppointmentModel.list({ userId: u.id, limit: 500 }),
    ]);
    return {
      ...u,
      petCount: pets.length,
      upcomingAppointmentCount: appointments.filter((a) => ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS'].includes(a.status)).length,
    };
  },

  // Email chưa có: tạo mới (isNew = true). Email đã có (ví dụ khách đã từng đăng nhập): cập nhật thông tin và vai trò, giữ nguyên lịch sử.
  async createStaff(actor, body) {
    const d = validateStaff(body, { isNew: true });
    const existing = await UserModel.findByEmail(d.email);
    if (!existing) return { isNew: true, user: await UserModel.createStaff(d) };
    await guardRoleChange(actor, existing, { role: d.role, status: existing.status });
    await UserModel.updateStaff(existing.id, { ...d, status: existing.status });
    if (d.role !== existing.role) await AuthService.revokeAllSessions(existing.id); // đăng nhập lại để nhận vai trò mới
    return { isNew: false, user: await UserModel.findById(existing.id) };
  },

  async updateStaff(actor, id, body) {
    const u = await UserModel.findById(id);
    if (!u) throw notFound('Không tìm thấy tài khoản');
    const d = validateStaff(body, { isNew: false });
    const status = d.status === 'LOCKED' ? 'LOCKED' : 'ACTIVE';
    await guardRoleChange(actor, u, { role: d.role, status });
    await UserModel.updateStaff(u.id, { ...d, status });
    if (status === 'LOCKED' || d.role !== u.role) await AuthService.revokeAllSessions(u.id);
    return UserModel.findById(u.id);
  },
};
