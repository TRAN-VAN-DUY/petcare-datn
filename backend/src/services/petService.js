import { PetModel } from '../models/petModel.js';
import { UserModel } from '../models/userModel.js';
import { MedicalRecordModel } from '../models/medicalRecordModel.js';
import { getPetHistory } from './appointmentService.js';
import { isValidDateStr } from '../utils/time.js';
import { badRequest, forbidden, notFound } from '../utils/httpError.js';

// Kiểm tra dữ liệu thú cưng, dùng chung cho khách và Admin.
export function validatePet(b) {
  if (!b.name?.trim() || !b.species?.trim() || !['MALE', 'FEMALE'].includes(b.gender)) {
    throw badRequest('Vui lòng nhập tên, loài và giới tính');
  }
  if (b.weightKg !== undefined && b.weightKg !== null && b.weightKg !== '' && !(Number(b.weightKg) > 0 && Number(b.weightKg) < 200)) {
    throw badRequest('Cân nặng không hợp lệ');
  }
  if (b.birthDate && (!isValidDateStr(b.birthDate) || new Date(b.birthDate) > new Date())) throw badRequest('Ngày sinh không hợp lệ');
  return { ...b, name: b.name.trim(), species: b.species.trim(), weightKg: b.weightKg === '' ? null : b.weightKg };
}

// Thú cưng phải thuộc về khách đang đăng nhập.
async function ownPet(user, id) {
  const pet = await PetModel.findById(id);
  if (!pet) throw notFound('Không tìm thấy thú cưng');
  if (pet.owner_id !== user.id) throw forbidden();
  return pet;
}

async function findPet(id) {
  const pet = await PetModel.findById(id);
  if (!pet) throw notFound('Không tìm thấy thú cưng');
  return pet;
}

export const PetService = {
  // ---- Khách (chủ thú cưng) ----
  listByOwner: (ownerId) => PetModel.listByOwner(ownerId),

  createForOwner: (ownerId, body) => PetModel.create(ownerId, validatePet(body)),

  async updateOwn(user, id, body) {
    await ownPet(user, id);
    await PetModel.update(id, validatePet(body));
    return PetModel.findById(id);
  },

  // Chi tiết thú cưng: thông tin, lịch sử đặt lịch, hồ sơ bệnh án
  async ownDetail(user, id) {
    const pet = await ownPet(user, id);
    // history: hồ sơ khám bệnh (lịch hẹn + dịch vụ + ghi chú bác sĩ). appointments, records giữ cho client cũ.
    const [history, records] = await Promise.all([getPetHistory(pet.id, { hideHolds: true }), MedicalRecordModel.listByPet(pet.id)]);
    return { pet, history, appointments: history.map(({ services, record, ...a }) => a), records };
  },

  // ---- Admin ----
  search: (keyword) => PetModel.search(keyword),

  // Thêm thú cưng cho một khách (ownerId).
  async adminCreate(body) {
    const owner = await UserModel.findById(body.ownerId);
    if (!owner || owner.role !== 'CUSTOMER') throw badRequest('Vui lòng chọn chủ thú cưng');
    return PetModel.create(owner.id, validatePet(body));
  },

  // Sửa thông tin, có thể đổi chủ.
  async adminUpdate(id, body) {
    const pet = await findPet(id);
    const data = validatePet(body);
    if (body.ownerId && Number(body.ownerId) !== pet.owner_id) {
      const owner = await UserModel.findById(body.ownerId);
      if (!owner || owner.role !== 'CUSTOMER') throw badRequest('Chủ mới phải là tài khoản khách hàng');
      await PetModel.setOwner(pet.id, owner.id);
    }
    await PetModel.update(pet.id, data);
    return PetModel.findById(pet.id);
  },

  // Chỉ xóa được khi chưa có lịch hẹn (giữ hồ sơ khám).
  async adminDelete(id) {
    const pet = await findPet(id);
    const n = await PetModel.appointmentCount(pet.id);
    if (n) throw badRequest(`Bé ${pet.name} đã có ${n} lịch hẹn, không xóa được để giữ hồ sơ khám. Có thể sửa thông tin thay vì xóa.`);
    await PetModel.remove(pet.id);
    return null;
  },

  async adminDetail(id) {
    const pet = await findPet(id);
    const history = await getPetHistory(pet.id);
    return { pet, history, appointments: history.map(({ services, record, ...a }) => a) };
  },
};
