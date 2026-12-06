// Xử lý ngày giờ theo giờ địa phương của phòng khám, dạng chuỗi 'YYYY-MM-DD' và 'HH:mm'.
const pad = (n) => String(n).padStart(2, '0');

export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toDateTimeStr = (d) => `${toDateStr(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`;

export const parseDate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const isValidDateStr = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parseDate(s).getTime());
export const isValidTimeStr = (s) => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

export const timeToMinutes = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
export const minutesToTime = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

// 1 = thứ Hai ... 7 = Chủ nhật
export const weekdayOf = (dateStr) => {
  const js = parseDate(dateStr).getDay();
  return js === 0 ? 7 : js;
};

// Ngày làm việc của phòng khám: thứ Hai đến thứ Sáu (thứ Bảy, Chủ nhật nghỉ).
// Mọi nơi kiểm tra ngày đặt lịch / lịch làm việc đều dùng hằng số này.
export const CLINIC_WORKDAYS = [1, 2, 3, 4, 5];
export const CLINIC_CLOSED_MESSAGE = 'Phòng khám chỉ làm việc từ thứ Hai đến thứ Sáu';
export const isClinicWorkday = (dateStr) => CLINIC_WORKDAYS.includes(weekdayOf(dateStr));

// Ngày thứ Hai của tuần chứa dateStr
export const mondayOf = (dateStr) => {
  const d = parseDate(dateStr);
  d.setDate(d.getDate() - (weekdayOf(dateStr) - 1));
  return toDateStr(d);
};

export const addDays = (dateStr, n) => {
  const d = parseDate(dateStr);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
};

export const todayStr = () => toDateStr(new Date());

// Ca nghỉ theo quy định phòng khám: sáng 08:00–13:00, chiều từ 13:00 tới hết giờ làm
// (mốc cuối 24:00 để bao trọn giờ làm của mọi ngày; nơi dùng luôn giao với giờ làm của bác sĩ)
export const SESSION_RANGES = {
  MORNING: [timeToMinutes('08:00'), timeToMinutes('13:00')],
  AFTERNOON: [timeToMinutes('13:00'), 24 * 60],
};
