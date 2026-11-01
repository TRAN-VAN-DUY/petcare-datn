// Định dạng thông tin thú cưng và ngày tháng hiển thị theo kiểu Việt Nam (dd/mm/yyyy).

export const GENDER_LABEL: Record<string, string> = {
  MALE: "Đực",
  FEMALE: "Cái",
};

// "YYYY-MM-DD" -> "dd/mm/yyyy"; chuỗi rỗng hoặc sai định dạng trả về "Chưa cập nhật".
export const formatDateDMY = (isoDate: string | null | undefined) => {
  if (!isoDate) return "Chưa cập nhật";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : "Chưa cập nhật";
};

// "dd/mm/yyyy" -> "YYYY-MM-DD" nếu hợp lệ, không thì null.
export const parseDateDMY = (text: string): string | null => {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  const valid =
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return valid ? `${match[3]}-${match[2]}-${match[1]}` : null;
};

export const petWeightLabel = (weight: number | null | undefined) =>
  weight ? `${weight} kg` : "Chưa cập nhật";

export const petNeuteredLabel = (value: number | null | undefined) =>
  value === null || value === undefined
    ? "Chưa cập nhật"
    : value
      ? "Đã triệt sản"
      : "Chưa triệt sản";
