// Ngày dạng "YYYY-MM-DD" theo giờ Việt Nam, thứ trong tuần (1 = Thứ Hai … 7 = Chủ nhật).
import { todayVN } from "@/FE/lib/format";

// Lịch làm việc mặc định theo đặc tả: Thứ 2 – Thứ 7, 08:00 – 16:00, Chủ nhật nghỉ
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
