import { query, queryOne } from '../config/db.js';

// rating_avg, rating_count: điểm đánh giá trung bình và số lượt (chỉ tính đánh giá đang hiện).
const SELECT = `SELECT s.id, s.category_id, c.name AS category_name, s.name, s.description, s.process_steps, s.preparation_notes,
  s.aftercare_notes, s.target_species, s.price,
  s.duration_minutes, s.image_url, s.is_featured, s.status,
  (SELECT ROUND(AVG(r.rating), 1) FROM service_reviews r WHERE r.service_id = s.id AND r.status = 'VISIBLE') AS rating_avg,
  (SELECT COUNT(*) FROM service_reviews r WHERE r.service_id = s.id AND r.status = 'VISIBLE') AS rating_count
  FROM services s JOIN service_categories c ON c.id = s.category_id`;

export const ServiceModel = {
  // Lọc theo tên, danh mục, khoảng giá. includeInactive chỉ dùng cho Admin.
  search({ keyword, categoryId, minPrice, maxPrice, featured, includeInactive = false }) {
    const where = [];
    const params = [];
    if (!includeInactive) where.push("s.status = 'ACTIVE'");
    if (keyword) {
      where.push('s.name LIKE ?');
      params.push(`%${keyword}%`);
    }
    if (categoryId) {
      where.push('s.category_id = ?');
      params.push(categoryId);
    }
    if (minPrice !== undefined && minPrice !== '') {
      where.push('s.price >= ?');
      params.push(Number(minPrice));
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      where.push('s.price <= ?');
      params.push(Number(maxPrice));
    }
    if (featured) where.push('s.is_featured = 1');
    return query(`${SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY s.category_id, s.price`, params);
  },

  findById: (id) => queryOne(`${SELECT} WHERE s.id = ?`, [id]),

  findActiveByIds: (ids) => (ids.length ? query(`${SELECT} WHERE s.id IN (?) AND s.status = 'ACTIVE'`, [ids]) : []),

  async create(d) {
    const r = await query(
      `INSERT INTO services (category_id, name, description, process_steps, preparation_notes, aftercare_notes, target_species, price,
       duration_minutes, image_url, is_featured, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [d.categoryId, d.name, d.description || null, d.processSteps || null, d.preparationNotes || null, d.aftercareNotes || null,
        d.targetSpecies || 'ALL', d.price, d.durationMinutes,
        d.imageUrl || null, d.isFeatured ? 1 : 0, d.status],
    );
    return ServiceModel.findById(r.insertId);
  },

  update: (id, d) =>
    query(
      `UPDATE services SET category_id = ?, name = ?, description = ?, process_steps = ?, preparation_notes = ?, aftercare_notes = ?,
       target_species = ?, price = ?, duration_minutes = ?, image_url = ?, is_featured = ?, status = ? WHERE id = ?`,
      [d.categoryId, d.name, d.description || null, d.processSteps || null, d.preparationNotes || null, d.aftercareNotes || null,
        d.targetSpecies || 'ALL', d.price, d.durationMinutes,
        d.imageUrl || null, d.isFeatured ? 1 : 0, d.status, id],
    ),

  // Ảnh phụ (bộ sưu tập) của một hoặc nhiều dịch vụ.
  gallery: (serviceId) =>
    query('SELECT image_url FROM service_images WHERE service_id = ? ORDER BY sort_order, id', [serviceId]).then((rows) => rows.map((r) => r.image_url)),

  async galleryOf(serviceIds) {
    const map = new Map(serviceIds.map((id) => [id, []]));
    if (!serviceIds.length) return map;
    const rows = await query('SELECT service_id, image_url FROM service_images WHERE service_id IN (?) ORDER BY sort_order, id', [serviceIds]);
    rows.forEach((r) => map.get(r.service_id)?.push(r.image_url));
    return map;
  },

  // Thay toàn bộ ảnh phụ theo đúng thứ tự gửi lên.
  async setGallery(serviceId, urls) {
    await query('DELETE FROM service_images WHERE service_id = ?', [serviceId]);
    if (urls.length) {
      await query('INSERT INTO service_images (service_id, image_url, sort_order) VALUES ?', [urls.map((u, i) => [serviceId, u, i])]);
    }
  },

  listCategories: () => query('SELECT id, name FROM service_categories ORDER BY id'),
  createCategory: (name) => query('INSERT INTO service_categories (name) VALUES (?)', [name]),
  renameCategory: (id, name) => query('UPDATE service_categories SET name = ? WHERE id = ?', [name, id]),
};
