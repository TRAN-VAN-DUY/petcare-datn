// Lỗi khi gọi API. Đặt ở lib (không phải services) để lớp giao diện dùng được
// mà không phải import lớp truy cập dữ liệu.

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** Mã lỗi nghiệp vụ backend gửi kèm, ví dụ EXTRA_LEAVE_NEEDS_CONFIRM */
    public code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Câu báo lỗi tiếng Việt để hiện cho người dùng */
export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Có lỗi xảy ra, bạn thử lại nhé.";
}
