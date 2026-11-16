import { UserService } from '../services/userService.js';
import { ok } from '../utils/response.js';

// Nhân viên (bác sĩ, y tá, admin) xem và sửa hồ sơ của chính mình.
export const ProfileController = {
  me: async (req, res) => ok(res, await UserService.myProfile(req.user)),
  // PUT /api/staff/profile (y tá, admin)
  updateStaff: async (req, res) => ok(res, await UserService.updateStaffProfile(req.user, req.body), 'Đã lưu hồ sơ'),
  // PUT /api/doctor/profile: thêm số năm kinh nghiệm, thành tựu
  updateDoctor: async (req, res) => ok(res, await UserService.updateDoctorProfile(req.user, req.body), 'Đã lưu hồ sơ'),
};
