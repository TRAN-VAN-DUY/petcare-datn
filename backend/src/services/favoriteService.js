import { FavoriteModel } from '../models/favoriteModel.js';
import { ServiceModel } from '../models/serviceModel.js';
import { notFound } from '../utils/httpError.js';

// Danh sách dịch vụ khách đã chọn (yêu thích).
export const FavoriteService = {
  list: (userId) => FavoriteModel.listByUser(userId),

  // Chỉ thêm được dịch vụ đang hoạt động; thêm trùng thì bỏ qua.
  async add(userId, serviceId) {
    const s = await ServiceModel.findById(serviceId);
    if (!s || s.status !== 'ACTIVE') throw notFound('Không tìm thấy dịch vụ');
    await FavoriteModel.add(userId, s.id);
    return null;
  },

  async remove(userId, serviceId) {
    await FavoriteModel.remove(userId, serviceId);
    return null;
  },
};
