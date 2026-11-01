export function formatVND(value: number): string {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);
}

export function formatDateTime(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatDate(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export const APPOINTMENT_STATUS: Record<string, string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  in_progress: "Đang thực hiện",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};

export const PAYMENT_STATUS: Record<string, string> = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
};

export const SPECIES: Record<string, string> = {
  dog: "Chó",
  cat: "Mèo",
  bird: "Chim",
  rodent: "Thú gặm nhấm",
  other: "Khác",
};

/* ---------- Dữ liệu từ REST API ---------- */

/**
 * API trả ngày giờ Việt Nam dạng "YYYY-MM-DD HH:mm:ss" (không múi giờ) hoặc "YYYY-MM-DD".
 * Gắn +07:00 để trình duyệt ở múi giờ nào cũng hiểu đúng thời điểm.
 */
export function parseApiDate(value: string): Date {
  const s = value.trim();
  if (/[zZ]|[+-]\d\d:\d\d$/.test(s)) return new Date(s);
  const [date, time = "00:00:00"] = s.split(/[ T]/);
  return new Date(`${date}T${time.length === 5 ? `${time}:00` : time}+07:00`);
}

const vnDateTime = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const vnDate = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const vnTime = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
});

export const formatApiDateTime = (value: string) => vnDateTime.format(parseApiDate(value));
export const formatApiDate = (value: string) => vnDate.format(parseApiDate(value));
export const formatApiTime = (value: string) => vnTime.format(parseApiDate(value));

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD */
export function todayVN(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

export const APPT_STATUS: Record<string, string> = {
  BOOKED: "Đã đặt",
  CHECKED_IN: "Đã check-in",
  IN_PROGRESS: "Đang thực hiện",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã huỷ",
};

export const PAY_STATUS: Record<string, string> = {
  UNPAID: "Chưa thanh toán",
  PAID: "Đã thanh toán",
};

export const PAY_METHOD: Record<string, string> = {
  ONLINE: "Thanh toán online",
  COUNTER: "Thanh toán tại quầy",
};

export const PET_GENDER: Record<string, string> = { MALE: "Đực", FEMALE: "Cái" };

export const ROLE_NAME: Record<string, string> = {
  CUSTOMER: "Khách hàng",
  DOCTOR: "Bác sĩ",
  NURSE: "Y tá",
  ADMIN: "Quản trị viên",
};

export const LEAVE_SESSION: Record<string, string> = {
  MORNING: "Buổi sáng",
  AFTERNOON: "Buổi chiều",
};

/** Giờ của từng ca (phút trong ngày) theo quy định: sáng 08:00 – 13:00, chiều từ 13:00 tới hết giờ làm */
export const SESSION_START: Record<string, number> = { MORNING: 8 * 60, AFTERNOON: 13 * 60 };
export const SESSION_END: Record<string, number | null> = { MORNING: 13 * 60, AFTERNOON: null };

/** Nhãn ca kèm giờ, ví dụ "Buổi sáng (08:00 – 13:00)" */
export const LEAVE_SESSION_HOURS: Record<string, string> = {
  MORNING: "Buổi sáng (08:00 – 13:00)",
  AFTERNOON: "Buổi chiều (từ 13:00)",
};

export const LEAVE_STATE: Record<string, string> = {
  PENDING: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Từ chối",
};
