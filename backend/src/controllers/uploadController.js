import multer from 'multer';
import { UploadService, MAX_IMAGE_BYTES } from '../services/uploadService.js';
import { badRequest } from '../utils/httpError.js';
import { ok } from '../utils/response.js';

// Giữ file trong bộ nhớ (tối đa 2 MB) rồi chuyển cho UploadService
const single = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } }).single('file');

export const UploadController = {
  // Bọc multer để lỗi quá dung lượng trả thông báo tiếng Việt
  parse(req, res, next) {
    single(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        return next(badRequest(err.code === 'LIMIT_FILE_SIZE' ? 'Ảnh vượt quá 2 MB' : 'Tệp tải lên không hợp lệ'));
      }
      return next(err);
    });
  },

  // POST /api/uploads/image?folder=pets|services|avatars|posts  (form-data: file)
  async image(req, res) {
    const url = await UploadService.saveImage(req.file, req.query.folder);
    ok(res, { url }, 'Đã tải ảnh lên');
  },
};
