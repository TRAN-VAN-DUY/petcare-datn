import { UserModel } from '../models/userModel.js';
import { AuthService } from '../services/authService.js';
import { PHONE_REGEX } from '../services/appointmentService.js';
import { toAuthUser } from './authController.js';
import { badRequest } from '../utils/httpError.js';
import { ok } from '../utils/response.js';

// Nhân viên (bác sĩ, y tá, admin) xem và sửa hồ sơ của chính mình. Vai trò, trạng thái tài khoản chỉ Admin đổi được.
function validateBasic(b) {
  const fullName = String(b.fullName || '').trim();
  if (!fullName) throw badRequest('Vui lòng nhập họ tên');
  if (fullName.length > 150) throw badRequest('Họ tên tối đa 150 ký tự');
  const phone = String(b.phone || '').trim();
  if (phone && !PHONE_REGEX.test(phone)) throw badRequest('Số điện thoại không đúng định dạng');
  return { fullName, phone, address: String(b.address || '').trim(), avatarUrl: b.avatarUrl || null };
}

async function respond(req, res) {
  AuthService.refreshCachedUser(req.user.id);
  ok(res, toAuthUser(await UserModel.findById(req.user.id)), 'Đã lưu hồ sơ');
}

export const ProfileController = {
  me: async (req, res) => ok(res, toAuthUser(await UserModel.findById(req.user.id))),

  // PUT /api/staff/profile (y tá, admin)
  async updateStaff(req, res) {
    await UserModel.updateProfile(req.user.id, validateBasic(req.body));
    await respond(req, res);
  },

  // PUT /api/doctor/profile: thêm số năm kinh nghiệm, thành tựu
  async updateDoctor(req, res) {
    const basic = validateBasic(req.body);
    const { experienceYears, achievements } = req.body;
    const years = experienceYears === '' || experienceYears === undefined || experienceYears === null ? null : Number(experienceYears);
    if (years !== null && !(Number.isInteger(years) && years >= 0 && years <= 60)) throw badRequest('Số năm kinh nghiệm không hợp lệ');
    if (achievements && String(achievements).length > 2000) throw badRequest('Thành tựu tối đa 2000 ký tự');
    await UserModel.updateDoctorProfile(req.user.id, { ...basic, experienceYears: years, achievements: String(achievements || '').trim() });
    await respond(req, res);
  },
};
