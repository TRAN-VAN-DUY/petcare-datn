import { PostModel } from '../models/postModel.js';
import { SiteContentModel } from '../models/siteContentModel.js';
import { toDateTimeStr } from '../utils/time.js';
import { badRequest, notFound } from '../utils/httpError.js';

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

async function ensurePost(id) {
  if (!(await PostModel.findById(id))) throw notFound('Không tìm thấy bài viết');
}

// Bài viết và nội dung các khối trên trang chủ.
export const ContentService = {
  // ---- Công khai ----
  // pinned = true: chỉ bài ghim cho thanh thông báo đầu trang
  listVisiblePosts: ({ pinned }) => PostModel.listVisible({ pinned }),

  async visiblePost(id) {
    const p = await PostModel.findVisibleById(id);
    if (!p) throw notFound('Không tìm thấy bài viết hoặc bài viết đã hết hạn');
    return p;
  },

  // ---- Admin: bài viết ----
  listAllPosts: () => PostModel.listAll(),

  async createPost(body, authorId) {
    const id = await PostModel.create(validatePost(body), authorId);
    return PostModel.findById(id);
  },

  async updatePost(id, body) {
    await ensurePost(id);
    await PostModel.update(id, validatePost(body));
    return PostModel.findById(id);
  },

  async deletePost(id) {
    await ensurePost(id);
    await PostModel.remove(id);
    return null;
  },

  // ---- Admin: nội dung trang chủ ----
  async updateSiteContent(key, body) {
    await SiteContentModel.upsert(key, body.title || null, body.body || null);
    return SiteContentModel.all();
  },
};
