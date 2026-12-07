import { dateKeyOf } from "@/FE/lib/staff-format";
import type { AppointmentRow, AppointmentStatus } from "@/FE/types";

// Màu nhãn và hàm ngày dùng chung trong cổng y tá.

export const statusTone: Record<AppointmentStatus, string> = {
  BOOKED: "border-teal-200 bg-accent text-teal-900",
  CHECKED_IN: "border-sky-200 bg-sky-50 text-sky-900",
  IN_PROGRESS: "border-amber-200 bg-amber-50 text-amber-900",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-900",
  CANCELLED: "border-slate-300 bg-muted text-slate-700",
};

export const paymentTone: Record<string, string> = {
  UNPAID: "border-amber-200 bg-amber-50 text-amber-900",
  PAID: "border-emerald-200 bg-emerald-50 text-emerald-900",
};

export const parseDateKey = (key: string) => {
  const [year = 0, month = 1, day = 1] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
};

export const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(date.getDate() + days);
  return next;
};

export const formatDayMonth = (date: Date) =>
  `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;

export const weekdayOfDate = (date: Date) => (date.getDay() === 0 ? 7 : date.getDay());

// Tuần bắt đầu từ thứ Hai, khớp với backend.
export const mondayOf = (date: Date) => addDays(date, -(weekdayOfDate(date) - 1));

// Gom lịch hẹn đã sắp xếp theo thời gian thành nhóm theo ngày.
export const groupByDate = <T extends { start_at: string }>(items: T[]) =>
  items.reduce<Array<{ key: string; items: T[] }>>((groups, item) => {
    const key = dateKeyOf(item.start_at);
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.key === key) {
      lastGroup.items.push(item);
    } else {
      groups.push({ key, items: [item] });
    }
    return groups;
  }, []);

/** Lịch hẹn sắp theo giờ bắt đầu */
export const sortByStart = (items: AppointmentRow[]) =>
  [...items].sort((a, b) => a.start_at.localeCompare(b.start_at));

/** Lịch hẹn còn chờ thanh toán (bỏ lịch đã hủy) */
export const unpaidOf = (items: AppointmentRow[]) =>
  items.filter((item) => item.payment_status === "UNPAID" && item.status !== "CANCELLED");

const keyOf = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** Khoảng ngày chọn nhanh cho bộ lọc thời gian */
export type RangePreset = "today" | "week" | "month" | "all";

export const rangeOf = (preset: RangePreset, now = new Date()): { from: string; to: string } => {
  if (preset === "all") return { from: "", to: "" };
  if (preset === "today") return { from: keyOf(now), to: keyOf(now) };
  if (preset === "week") {
    const monday = mondayOf(now);
    return { from: keyOf(monday), to: keyOf(addDays(monday, 6)) };
  }
  return {
    from: keyOf(new Date(now.getFullYear(), now.getMonth(), 1)),
    to: keyOf(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
};

/** Khoảng from–to đang chọn khớp với lựa chọn nhanh nào (không khớp thì "custom") */
export const presetOf = (from: string, to: string): RangePreset | "custom" =>
  (["today", "week", "month", "all"] as const).find((p) => {
    const r = rangeOf(p);
    return r.from === from && r.to === to;
  }) ?? "custom";

/** Lọc theo khoảng ngày (YYYY-MM-DD), bỏ trống là không giới hạn */
export const inRange = (value: string, from: string, to: string) => {
  const key = dateKeyOf(value);
  return (!from || key >= from) && (!to || key <= to);
};

/** Bộ lọc tab lịch hẹn; trang giữ state để đổi tab không mất lọc */
export type AppointmentFilters = {
  search: string;
  from: string;
  to: string;
  status: string;
  doctor: string;
};

/** Mở tab Lịch hẹn: mặc định xem lịch hẹn tuần này */
export const defaultAppointmentFilters = (): AppointmentFilters => ({
  search: "",
  ...rangeOf("week"),
  status: "all",
  doctor: "all",
});

/** Bộ lọc tab hồ sơ bệnh án */
export type RecordFilters = { keyword: string; doctor: string; payment: string };

export const emptyRecordFilters: RecordFilters = { keyword: "", doctor: "all", payment: "all" };

/** Bác sĩ có trong danh sách lịch hẹn, xếp theo tên (cho bộ lọc bác sĩ) */
export function doctorsOf(items: AppointmentRow[]) {
  const map = new Map<number, string>();
  for (const a of items) map.set(a.doctor_id, a.doctor_name);
  return [...map.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));
}
