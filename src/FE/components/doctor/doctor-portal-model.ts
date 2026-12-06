import { rangeOf } from "@/FE/components/nurse/nurse-format";
// Kiểu và hàm thuần dùng chung cho các khối của cổng bác sĩ (không gọi API, không hiển thị).
import type { AppointmentRow, AppointmentStatus, DoctorOwnWeek } from "@/FE/types";

export type TabKey = "home" | "schedule" | "appointments" | "pets";

export const TAB_KEYS: TabKey[] = ["home", "schedule", "appointments", "pets"];

/** Hai mục con của Lịch hẹn khám bệnh: sắp tới (chưa hoàn thành) và đã hoàn thành */
export type AppointmentView = "upcoming" | "completed";

export const APPOINTMENT_VIEWS: AppointmentView[] = ["upcoming", "completed"];

export type QueueItem = {
  id: string;
  petName: string;
  ownerName: string;
  scheduledAt: string;
  status: "confirmed" | "waiting" | "in-consultation" | "done";
  service: string;
  priority: string;
};

export type UpcomingAppointment = {
  id: string;
  scheduled_at: string;
  status: AppointmentStatus;
  pets: { name: string; species: string } | null;
  profiles: { full_name: string } | null;
};

export type LeaveFormState = {
  date: string;
  shift: "sang" | "chieu" | "ca-ngay";
  reason: string;
};

/** Bộ lọc tab Lịch hẹn: tên, từ ngày, đến ngày */
export type AppointmentFilter = { search: string; from: string; to: string };

/** Bộ lọc tab Hồ sơ thú cưng: tên, khoảng ngày khám */
export type PetRecordFilter = { search: string; from: string; to: string };

/** Bộ lọc mặc định tab Lịch hẹn: lịch hẹn tuần này */
export const defaultDoctorAppointmentFilter = (): AppointmentFilter => ({
  search: "",
  ...rangeOf("week"),
});

export const weekdayLabels = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ Nhật"];

export const shiftLabels: Record<LeaveFormState["shift"], string> = {
  sang: "Sáng",
  chieu: "Chiều",
  "ca-ngay": "Cả ngày",
};

const queueStatusMap: Record<AppointmentStatus, QueueItem["status"]> = {
  BOOKED: "confirmed",
  CHECKED_IN: "waiting",
  IN_PROGRESS: "in-consultation",
  COMPLETED: "done",
  CANCELLED: "done",
};

const toQueueItem = (row: AppointmentRow): QueueItem => ({
  id: String(row.id),
  petName: row.pet_name,
  ownerName: row.customer_name,
  scheduledAt: row.start_at,
  status: queueStatusMap[row.status],
  service: row.pet_species,
  priority: "",
});

const toUpcoming = (row: AppointmentRow): UpcomingAppointment => ({
  id: String(row.id),
  scheduled_at: row.start_at,
  status: row.status,
  pets: { name: row.pet_name, species: row.pet_species },
  profiles: { full_name: row.customer_name },
});

/* ---------- Ngày tháng theo giờ máy ---------- */

export const createDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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

export const getWeekStart = (key: string) => {
  const date = parseDateKey(key);
  return addDays(date, -((date.getDay() + 6) % 7));
};

export const formatDayMonth = (date: Date) =>
  `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;

/* ---------- Số liệu tổng quan ---------- */

/** Từ lịch hẹn và lịch tuần, dựng hàng đợi, số liệu tổng và danh sách yêu cầu nghỉ */
export function buildDoctorOverview(rows: AppointmentRow[], week: DoctorOwnWeek | undefined) {
  const sortedRows = [...rows]
    .filter((row) => row.status !== "CANCELLED")
    .sort((a, b) => a.start_at.localeCompare(b.start_at));
  const queue: QueueItem[] = sortedRows.map(toQueueItem);
  const upcomingAppointments: UpcomingAppointment[] = sortedRows.map(toUpcoming);
  const completedRecords = upcomingAppointments.filter((item) => item.status === "COMPLETED");

  const summary = {
    total: queue.length,
    waiting: queue.filter((item) => item.status !== "done").length,
    done: queue.filter((item) => item.status === "done").length,
  };

  // Số lịch hẹn theo từng ngày (YYYY-MM-DD)
  const workDayMap: Record<string, number> = {};
  queue.forEach((item) => {
    const key = item.scheduledAt.slice(0, 10);
    workDayMap[key] = (workDayMap[key] ?? 0) + 1;
  });

  const leaveRequests: LeaveFormState[] = (week?.requests ?? []).map((request) => ({
    date: request.leave_date,
    shift: request.session === "MORNING" ? "sang" : "chieu",
    reason: request.reason,
  }));

  const todayKey = createDateKey(new Date());
  const todayCount = queue.filter((item) => item.scheduledAt.slice(0, 10) === todayKey).length;

  return {
    queue,
    upcomingAppointments,
    completedRecords,
    summary,
    workDayMap,
    leaveRequests,
    todayKey,
    todayCount,
  };
}

export type DoctorOverview = ReturnType<typeof buildDoctorOverview>;
