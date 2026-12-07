import { todayVN } from "@/FE/lib/format";

// Hàm tính giờ, ngày dùng chung cho các khối của trang Đặt lịch

// Cho đặt trước tối đa 30 ngày. Ngày làm việc: CLINIC_WORKDAYS trong @/FE/lib/date (Thứ 2 – Thứ 6).
const BOOKING_DAYS = 30;

const pad = (n: number) => String(n).padStart(2, "0");
export const toMinutes = (time: string) => {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h * 60 + m;
};
export const hhmm = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

// "2026-10-15" <-> Date (nửa đêm theo giờ máy, dùng cho lịch chọn ngày)
export const isoToDate = (iso: string) => {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const dateToIso = (day: Date) =>
  `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
export const lastBookableDay = () => {
  const day = isoToDate(todayVN());
  day.setDate(day.getDate() + BOOKING_DAYS - 1);
  return day;
};
// "Thứ Năm, 15/10/2026"
export const longDate = (iso: string) => {
  const text = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(isoToDate(iso));
  return text.charAt(0).toUpperCase() + text.slice(1);
};
// Giờ hiện tại theo giờ Hà Nội, tính bằng phút trong ngày
export const nowMinutesVN = () => {
  const [h = "0", m = "0"] = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(new Date())
    .split(":");
  return Number(h) * 60 + Number(m);
};

export const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} phút`;
  return rest ? `${hours} giờ ${rest} phút` : `${hours} giờ`;
};
