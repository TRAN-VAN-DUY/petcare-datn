import { PlaneTakeoff, Printer } from "lucide-react";
import { useState } from "react";
import { AdminButton, Panel } from "@/FE/components/admin/admin-ui";
import { Timetable, WeekPicker } from "@/FE/components/admin/timetable";
import { AppointmentPopup } from "@/FE/components/doctor/appointment-popup";
import {
  addDays,
  createDateKey,
  getWeekStart,
  type QueueItem,
} from "@/FE/components/doctor/doctor-portal-model";
import { type AppointmentRow, type DoctorOwnWeek } from "@/FE/types";
import { mondayOf } from "@/FE/lib/date";

// Tab Lịch làm việc: chọn tuần, thời khoá biểu dùng chung với admin, popup chi tiết lịch hẹn.
export function DoctorScheduleTab({
  selectedDate,
  onSelectDate,
  week,
  appointmentRows,
  appointmentsLoading,
  queue,
  onOpenLeave,
}: {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  week: DoctorOwnWeek | undefined;
  appointmentRows: AppointmentRow[];
  appointmentsLoading: boolean;
  queue: QueueItem[];
  onOpenLeave: () => void;
}) {
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentRow | null>(null);

  const weekStart = getWeekStart(selectedDate);
  // Thứ Hai của tuần đang xem (YYYY-MM-DD) cho WeekPicker và Timetable dùng chung với admin
  const scheduleMonday = mondayOf(selectedDate);
  const setScheduleMonday = (next: (monday: string) => string) =>
    onSelectDate(next(scheduleMonday));
  const weekDates = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const weekKeys = weekDates.map((date) => createDateKey(date));
  const weekHasAppointments = queue.some((item) =>
    weekKeys.includes(item.scheduledAt.slice(0, 10)),
  );

  return (
    <div className="space-y-6">
      <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
        <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">Lịch làm việc</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          Thời khóa biểu
        </h2>
      </div>

      {/* Thanh lọc và thời khoá biểu dùng chung với trang admin */}
      <Panel bodyClassName="flex flex-wrap items-center gap-2">
        <WeekPicker
          monday={scheduleMonday}
          setMonday={setScheduleMonday}
          className="min-w-0 flex-1 sm:flex-none"
        />
        <AdminButton
          variant="secondary"
          className="shrink-0 whitespace-nowrap"
          onClick={() => onSelectDate(createDateKey(new Date()))}
        >
          Tuần này
        </AdminButton>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <AdminButton variant="secondary" icon={Printer} onClick={() => window.print()}>
            In
          </AdminButton>
          <AdminButton icon={PlaneTakeoff} onClick={onOpenLeave}>
            Đăng kí lịch nghỉ
          </AdminButton>
        </div>
      </Panel>

      <Timetable
        monday={scheduleMonday}
        setMonday={setScheduleMonday}
        {...(week ? { schedule: week.schedule, leaves: week.approvedLeaves } : {})}
        appointments={appointmentRows.filter((row) => row.status !== "CANCELLED")}
        loading={!week || appointmentsLoading}
        onOpen={(id) =>
          setSelectedAppointment(appointmentRows.find((row) => row.id === id) ?? null)
        }
      />

      {!weekHasAppointments && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
          Tuần này chưa có lịch hẹn nào.
        </p>
      )}

      <AppointmentPopup
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
      />
    </div>
  );
}
