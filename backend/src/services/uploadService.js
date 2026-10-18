import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { badRequest } from '../utils/httpError.js';

// Lưu ảnh tải lên:
// - cloudinary: dùng khi deploy (Render bản miễn phí xóa ổ đĩa mỗi lần deploy/khởi động lại). Cấu hình bằng CLOUDINARY_URL.
// - local: lưu vào backend/uploads khi chạy trên máy, phục vụ tại /uploads.
// UPLOAD_PROVIDER để trống: có CLOUDINARY_URL thì dùng cloudinary, không thì local.
export const UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const UPLOAD_FOLDERS = ['pets', 'services', 'avatars', 'posts'];

const PROVIDER = env.upload.provider || (env.upload.cloudinaryUrl ? 'cloudinary' : 'local');

// Nhận diện định dạng bằng chữ ký file (không tin phần mở rộng hay mimetype do trình duyệt gửi).
function detectImageType(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

async function saveCloudinary(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `thu-cung/${folder}`,
        resource_type: 'image',
        // Giới hạn kích thước và để Cloudinary tự chọn định dạng, chất lượng khi hiển thị
        transformation: [{ width: 1200, height: 1200, crop: 'limit' }],
      },
      (err, result) => (err ? reject(err) : resolve(result.secure_url)),
    );
    stream.end(buffer);
  });
}

async function saveLocal(buffer, folder, ext) {
  const dir = path.join(UPLOAD_DIR, folder);
  await fs.mkdir(dir, { recursive: true });
  const name = `${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(path.join(dir, name), buffer);
  return `/uploads/${folder}/${name}`;
}

export const UploadService = {
  provider: () => PROVIDER,

  // file: { buffer, size } từ multer. Trả về URL ảnh.
  async saveImage(file, folder) {
    if (!file) throw badRequest('Vui lòng chọn ảnh');
    if (!UPLOAD_FOLDERS.includes(folder)) throw badRequest('Loại ảnh không hợp lệ');
    if (file.size > MAX_IMAGE_BYTES) throw badRequest('Ảnh vượt quá 2 MB');
    const ext = detectImageType(file.buffer);
    if (!ext) throw badRequest('Chỉ chấp nhận ảnh JPG, PNG hoặc WebP');
    if (PROVIDER === 'cloudinary') {
      try {
        return await saveCloudinary(file.buffer, folder);
      } catch (err) {
        console.error('[upload] Cloudinary lỗi:', err.message);
        throw badRequest('Không tải được ảnh lên, vui lòng thử lại');
      }
    }
    return saveLocal(file.buffer, folder, ext);
  },
};
