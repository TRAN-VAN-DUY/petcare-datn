import { ServiceModel } from '../models/serviceModel.js';
import { UserModel } from '../models/userModel.js';
import { SiteContentModel } from '../models/siteContentModel.js';
import { PostModel } from '../models/postModel.js';

export const HomeService = {
  // Trang chủ: dịch vụ nổi bật, đội ngũ bác sĩ, bài viết mới, nội dung giới thiệu (theo content_key).
  async home() {
    const [featured, doctors, contents, posts] = await Promise.all([
      ServiceModel.search({ featured: true }),
      UserModel.listDoctors(),
      SiteContentModel.all(),
      PostModel.listVisible({ limit: 4 }),
    ]);
    return { featured, doctors, posts, contents: Object.fromEntries(contents.map((c) => [c.content_key, c])) };
  },
};
