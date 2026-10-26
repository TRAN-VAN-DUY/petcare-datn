import { HttpError } from '../utils/httpError.js';

const DB_DOWN_CODES = ['ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN', 'PROTOCOL_CONNECTION_LOST', 'ECONNRESET'];

export function notFoundHandler(req, res) {
  res.status(404).json({ status: false, message: 'API không tồn tại' });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ status: false, message: err.message, ...(err.code ? { code: err.code } : {}) });
  }
  // Không kết nối được MySQL (máy chủ database tắt, mạng lỗi…)
  if (DB_DOWN_CODES.includes(err?.code)) {
    console.error('[db]', err.code, err.message);
    return res.status(503).json({ status: false, message: 'Cơ sở dữ liệu tạm thời không truy cập được, vui lòng thử lại sau ít phút' });
  }
  if (err?.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ status: false, message: 'Dữ liệu đã tồn tại' });
  }
  console.error(err);
  res.status(500).json({ status: false, message: 'Lỗi hệ thống, vui lòng thử lại sau' });
}
