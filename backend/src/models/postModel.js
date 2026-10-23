import { query, queryOne } from '../config/db.js';

// summary: mô tả ngắn trên thẻ bài viết; để trống thì lấy đoạn đầu nội dung.
const SELECT = `SELECT a.id, a.title, a.summary, a.content, a.image_url, a.is_pinned, a.status, a.publish_at, a.expire_at,
  a.created_by, u.full_name AS author_name, a.created_at, a.updated_at
  FROM posts a LEFT JOIN users u ON u.id = a.created_by`;

// Đang hiện cho khách: đã đăng, đến giờ hiện và chưa hết hạn.
const VISIBLE = "a.status = 'PUBLISHED' AND a.publish_at <= NOW() AND (a.expire_at IS NULL OR a.expire_at > NOW())";

const fields = (d) => [d.title, d.summary || null, d.content, d.imageUrl || null, d.isPinned ? 1 : 0, d.status, d.publishAt, d.expireAt || null];

export const PostModel = {
  // Ghim lên trước, rồi mới nhất trước. pinned = true: chỉ lấy bài ghim (thanh thông báo đầu trang).
  listVisible: ({ pinned = false, limit = 50 } = {}) =>
    query(`${SELECT} WHERE ${VISIBLE} ${pinned ? 'AND a.is_pinned = 1' : ''} ORDER BY a.is_pinned DESC, a.publish_at DESC LIMIT ?`, [
      Number(limit),
    ]),

  findVisibleById: (id) => queryOne(`${SELECT} WHERE a.id = ? AND ${VISIBLE}`, [id]),

  // Admin: tất cả, kể cả bản nháp, chưa tới giờ và đã hết hạn.
  listAll: () => query(`${SELECT} ORDER BY a.publish_at DESC, a.id DESC`),

  findById: (id) => queryOne(`${SELECT} WHERE a.id = ?`, [id]),

  async create(d, userId) {
    const r = await query(
      `INSERT INTO posts (title, summary, content, image_url, is_pinned, status, publish_at, expire_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...fields(d), userId],
    );
    return r.insertId;
  },

  update: (id, d) =>
    query(
      `UPDATE posts SET title = ?, summary = ?, content = ?, image_url = ?, is_pinned = ?, status = ?, publish_at = ?, expire_at = ?
       WHERE id = ?`,
      [...fields(d), id],
    ),

  remove: (id) => query('DELETE FROM posts WHERE id = ?', [id]),
};
