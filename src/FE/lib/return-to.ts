// Đường dẫn quay lại sau khi xong việc ở trang khác (ví dụ đang đặt lịch thì sang sửa thông tin, thêm thú cưng).

/** Chỉ nhận đường dẫn trong trang ("/..."); chặn "//tên-miền-khác" và "/\..." để không bị đẩy sang trang lạ */
export function safeReturnTo(value: unknown): string | undefined {
  return typeof value === "string" && /^\/(?![/\\])/.test(value) ? value : undefined;
}

/** returnTo trỏ về form đặt lịch */
export const isBookingReturn = (returnTo: string | undefined): returnTo is string =>
  !!returnTo && returnTo.startsWith("/dat-lich");
