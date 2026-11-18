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
  if (b.gallery !== undefined && !Array.isArray(b.gallery)) throw badRequest('Ảnh phụ phải là danh sách đường dẫn');
  const gallery = (b.gallery || []).map(text).filter(Boolean);
  if (gallery.length > 8) throw badRequest('Tối đa 8 ảnh phụ cho mỗi dịch vụ');
  if (gallery.some((u) => !/^https?:\/\//.test(u) || u.length > 500)) throw badRequest('Đường dẫn ảnh phụ không hợp lệ');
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
    // Không gửi gallery thì giữ nguyên ảnh phụ (client cũ không biết trường này).
    gallery: b.gallery === undefined ? undefined : gallery,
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
    const gallery = await ServiceModel.gallery(s.id);
    // images: ảnh chính đứng đầu, sau đó là ảnh phụ (bộ sưu tập ở trang chi tiết).
    return { ...s, gallery, images: [s.image_url, ...gallery].filter(Boolean) };
  },

  // Dịch vụ thường được đặt kèm, tính từ các lịch hẹn thật (tối đa 6)
  async oftenBookedWith(id, rawLimit) {
    const s = await ServiceModel.findById(id);
    if (!s || s.status !== 'ACTIVE') throw notFound('Không tìm thấy dịch vụ');
    const limit = Math.min(Math.max(Number(rawLimit) || 3, 1), 6);
    return ServiceModel.oftenBookedWith(s.id, limit);
  },

  listCategories: () => ServiceModel.listCategories(),

  // ---- Admin ----
  async adminSearch({ keyword, categoryId }) {
    const list = await ServiceModel.search({ keyword, categoryId, includeInactive: true });
    const gallery = await ServiceModel.galleryOf(list.map((s) => s.id));
    return list.map((s) => ({ ...s, gallery: gallery.get(s.id) || [] }));
  },

  async create(body) {
    const d = validateService(body);
    const s = await ServiceModel.create(d);
    if (d.gallery) await ServiceModel.setGallery(s.id, d.gallery);
    return { ...s, gallery: await ServiceModel.gallery(s.id) };
  },

  async update(id, body) {
    if (!(await ServiceModel.findById(id))) throw notFound('Không tìm thấy dịch vụ');
    const d = validateService(body);
    await ServiceModel.update(id, d);
    if (d.gallery) await ServiceModel.setGallery(Number(id), d.gallery);
    return { ...(await ServiceModel.findById(id)), gallery: await ServiceModel.gallery(id) };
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
