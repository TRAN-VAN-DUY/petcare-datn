// Nhãn và định dạng ngày giờ dùng ở cổng bác sĩ, y tá.
import type { AppointmentStatus, LeaveSession, PaymentStatus } from "@/FE/types";

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  BOOKED: "Đã đặt",
  CHECKED_IN: "Đã check-in",
  IN_PROGRESS: "Đang khám",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã hủy",
};

// Hai trạng thái hiện trên hồ sơ: check-in (đã/chưa) và khám (đã đặt, đang khám, hoàn tất)
export const CHECK_IN_LABEL = (status: AppointmentStatus) =>
  status === "CHECKED_IN" || status === "IN_PROGRESS" || status === "COMPLETED"
    ? "Đã check-in"
    : "Chưa check-in";

export const EXAM_STATUS_LABEL: Record<AppointmentStatus, string> = {
  BOOKED: "Đã đặt",
  CHECKED_IN: "Đang khám",
  IN_PROGRESS: "Đang khám",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã hủy",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  UNPAID: "Chưa thanh toán",
  PAID: "Đã thanh toán",
};

export const LEAVE_SESSION_LABEL: Record<LeaveSession, string> = {
  MORNING: "Buổi sáng",
  AFTERNOON: "Buổi chiều",
};

export const parseDateTime = (value: string) => new Date(value.replace(" ", "T"));

export const toDateKey = (date: Date) => {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

export const dateKeyOf = (value: string) => value.slice(0, 10);

export const timeOf = (value: string) => value.slice(11, 16);

export const formatDateTimeVi = (value: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parseDateTime(value));
