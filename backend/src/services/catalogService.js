import { ServiceModel } from '../models/serviceModel.js';
import { badRequest, notFound } from '../utils/httpError.js';

const SPECIES = ['ALL', 'Chó', 'Mèo'];

function validateService(b) {
  if (!b.name?.trim() || !b.categoryId) throw badRequest('Vui lòng nhập tên và loại dịch vụ');
  if (!(Number.isInteger(Number(b.price)) && Number(b.price) >= 0)) throw badRequest('Giá không hợp lệ');
  if (!(Number.isInteger(Number(b.durationMinutes)) && Number(b.durationMinutes) > 0 && Number(b.durationMinutes) <= 480)) {
    throw badRequest('Thời lượng không hợp lệ');
  }
  const text = (v) => String(v || '').trim();
  if ([b.description, b.processSteps, b.preparationNotes, b.aftercareNotes].some((v) => text(v).length > 5000)) {
    throw badRequest('Mô tả, quy trình, lưu ý tối đa 5.000 ký tự mỗi mục');
  }
  if (b.targetSpecies && !SPECIES.includes(b.targetSpecies)) throw badRequest('Loài áp dụng không hợp lệ');
  return {
    ...b,
    name: b.name.trim(),
    description: text(b.description),
    processSteps: text(b.processSteps),
    preparationNotes: text(b.preparationNotes),
    aftercareNotes: text(b.aftercareNotes),
    targetSpecies: b.targetSpecies || 'ALL',
    price: Number(b.price),
    durationMinutes: Number(b.durationMinutes),
    status: b.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
  };
}

// Dịch vụ khám và loại dịch vụ.
export const CatalogService = {
  // ---- Công khai ----
  search: ({ keyword, categoryId, minPrice, maxPrice }) => ServiceModel.search({ keyword, categoryId, minPrice, maxPrice }),

  // Dịch vụ đang hoạt động; ngừng cung cấp thì coi như không tìm thấy.
  async activeDetail(id) {
    const s = await ServiceModel.findById(id);
    if (!s || s.status !== 'ACTIVE') throw notFound('Không tìm thấy dịch vụ');
    return s;
  },

  listCategories: () => ServiceModel.listCategories(),

  // ---- Admin ----
  adminSearch: ({ keyword, categoryId }) => ServiceModel.search({ keyword, categoryId, includeInactive: true }),

  create: (body) => ServiceModel.create(validateService(body)),

  async update(id, body) {
    if (!(await ServiceModel.findById(id))) throw notFound('Không tìm thấy dịch vụ');
    await ServiceModel.update(id, validateService(body));
    return ServiceModel.findById(id);
  },

  async renameCategory(id, body) {
    const name = String(body.name || '').trim();
    if (!name) throw badRequest('Vui lòng nhập tên loại dịch vụ');
    await ServiceModel.renameCategory(id, name);
    return ServiceModel.listCategories();
  },

  async createCategory(body) {
    if (!body.name?.trim()) throw badRequest('Vui lòng nhập tên loại dịch vụ');
    await ServiceModel.createCategory(body.name.trim());
    return ServiceModel.listCategories();
  },
};
