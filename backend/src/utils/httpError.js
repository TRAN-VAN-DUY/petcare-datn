export class HttpError extends Error {
  // code: mã lỗi để frontend xử lý riêng (ví dụ EXTRA_LEAVE_NEEDS_CONFIRM), trả về cùng message.
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const badRequest = (msg) => new HttpError(400, msg);
export const unauthorized = (msg = 'Chưa đăng nhập') => new HttpError(401, msg);
export const forbidden = (msg = 'Không có quyền truy cập') => new HttpError(403, msg);
export const notFound = (msg = 'Không tìm thấy dữ liệu') => new HttpError(404, msg);
export const conflict = (msg, code) => new HttpError(409, msg, code);
