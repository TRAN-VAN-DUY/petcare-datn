export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const badRequest = (msg) => new HttpError(400, msg);
export const unauthorized = (msg = 'Chưa đăng nhập') => new HttpError(401, msg);
export const forbidden = (msg = 'Không có quyền truy cập') => new HttpError(403, msg);
export const notFound = (msg = 'Không tìm thấy dữ liệu') => new HttpError(404, msg);
export const conflict = (msg) => new HttpError(409, msg);
