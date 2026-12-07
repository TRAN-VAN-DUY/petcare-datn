// Ngày dạng "YYYY-MM-DD" theo giờ Việt Nam, thứ trong tuần (1 = Thứ Hai … 7 = Chủ nhật).
import { todayVN } from "@/FE/lib/format";

// Ngày làm việc của phòng khám: Thứ 2 – Thứ 6, 08:00 – 17:00; Thứ 7 và Chủ nhật nghỉ.
// Nguồn duy nhất phía giao diện, khớp CLINIC_WORKDAYS ở backend/src/utils/time.js.
export const CLINIC_WORKDAYS: readonly number[] = [1, 2, 3, 4, 5];
export const CLINIC_HOURS_TEXT = "Thứ 2 – Thứ 6, 08:00 – 17:00 · Thứ 7, Chủ nhật nghỉ";
export const CLINIC_CLOSED_NOTE = "Phòng khám nghỉ thứ Bảy, Chủ nhật.";
/** Thứ nghỉ theo cách đánh số của Date.getDay() (0 = Chủ nhật), dùng cho lịch chọn ngày */
export const CLINIC_CLOSED_JS_DAYS = [0, 1, 2, 3, 4, 5, 6].filter(
  (js) => !CLINIC_WORKDAYS.includes(js || 7),
);
/** Ngày iso có phải ngày phòng khám làm việc không */
export const isClinicWorkday = (iso: string) => CLINIC_WORKDAYS.includes(weekdayOf(iso));

export const WEEKDAY_LABEL: Record<number, string> = {
  1: "Thứ 2",
  2: "Thứ 3",
  3: "Thứ 4",
  4: "Thứ 5",
  5: "Thứ 6",
  6: "Thứ 7",
  7: "Chủ nhật",
};

const pad = (n: number) => String(n).padStart(2, "0");

function fromIso(iso: string) {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function toIso(date: Date) {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function addDaysIso(iso: string, days: number) {
  const d = fromIso(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toIso(d);
}

/** Thứ Hai của tuần chứa ngày iso */
export function mondayOf(iso: string = todayVN()) {
  const weekday = fromIso(iso).getUTCDay() || 7;
  return addDaysIso(iso, 1 - weekday);
}

/** 1 = Thứ Hai … 7 = Chủ nhật */
export function weekdayOf(iso: string) {
  return fromIso(iso).getUTCDay() || 7;
}

export function shortDate(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

/** Lọc phía trình duyệt: chuỗi tìm có nằm trong một trong các trường không */
export function matches(text: string, ...fields: (string | null | undefined)[]) {
  const q = text.trim().toLowerCase();
  if (!q) return true;
  return fields.some((f) => f?.toLowerCase().includes(q));
}
