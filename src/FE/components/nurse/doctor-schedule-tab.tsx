import { UserRoundX } from "lucide-react";
import {
  AdminButton,
  EmptyState,
  ErrorBlock,
  LoadingBlock,
  Panel,
  fieldClass,
} from "@/FE/components/admin/admin-ui";
import { DoctorRoster, Timetable, WeekPicker } from "@/FE/components/admin/timetable";
import { cn } from "@/FE/lib/utils";
import { CLINIC_WORKDAYS } from "@/FE/lib/date";
import type { AppointmentRow, StaffWeekSchedule } from "@/FE/types";
import { NurseTabHeading } from "./tab-heading";

/** Tab Lịch làm việc bác sĩ: bảng phân ca cả phòng khám hoặc thời khoá biểu một bác sĩ */
export function NurseDoctorScheduleTab({
  week,
  loading,
  error,
  weekAppointments,
  monday,
  setMonday,
  onThisWeek,
  rosterDoctor,
  onRosterDoctorChange,
}: {
  week: StaffWeekSchedule | undefined;
  loading: boolean;
  error: boolean;
  weekAppointments: AppointmentRow[];
  /** Thứ Hai của tuần đang xem, YYYY-MM-DD */
  monday: string;
  setMonday: (next: (monday: string) => string) => void;
  onThisWeek: () => void;
  /** "all" = cả phòng khám, còn lại là id bác sĩ đang xem thời khoá biểu */
  rosterDoctor: string;
  onRosterDoctorChange: (doctor: string) => void;
}) {
  const rosterPick = week?.doctors.find((doctor) => String(doctor.doctorId) === rosterDoctor);

  return (
    <div className="space-y-6">
      <NurseTabHeading eyebrow="Lịch làm việc" title="Lịch hẹn theo bác sĩ" />

      {/* Thanh lọc cùng kiểu trang admin: chọn bác sĩ, chọn tuần */}
      <Panel bodyClassName="flex flex-col gap-2 lg:flex-row lg:items-center">
        <label htmlFor="nurse-roster-doctor" className="sr-only">
          Chọn bác sĩ
        </label>
        <select
          id="nurse-roster-doctor"
          value={rosterDoctor}
          onChange={(event) => onRosterDoctorChange(event.target.value)}
          className={cn(fieldClass, "lg:w-64")}
        >
          <option value="all">Tất cả bác sĩ</option>
          {week?.doctors.map((doctor) => (
            <option key={doctor.doctorId} value={doctor.doctorId}>
              BS. {doctor.doctorName}
            </option>
          ))}
        </select>
        <WeekPicker monday={monday} setMonday={setMonday} className="min-w-0 flex-1 lg:flex-none" />
        <AdminButton
          variant="secondary"
          className="shrink-0 whitespace-nowrap"
          onClick={onThisWeek}
        >
          Tuần này
        </AdminButton>
      </Panel>

      {loading ? (
        <Panel>
          <LoadingBlock label="Đang tải lịch làm việc…" />
        </Panel>
      ) : error ? (
        <Panel>
          <ErrorBlock />
        </Panel>
      ) : !week || week.doctors.length === 0 ? (
        <Panel>
          <EmptyState icon={UserRoundX} title="Chưa có bác sĩ nào trong hệ thống" />
        </Panel>
      ) : rosterPick ? (
        <Timetable
          monday={monday}
          setMonday={setMonday}
          schedule={rosterPick.schedule}
          leaves={rosterPick.approvedLeaves}
          appointments={weekAppointments.filter(
            (item) => item.doctor_id === rosterPick.doctorId && item.status !== "CANCELLED",
          )}
          note={`BS. ${rosterPick.doctorName}`}
          weekdays={CLINIC_WORKDAYS}
        />
      ) : (
        <DoctorRoster
          monday={monday}
          setMonday={setMonday}
          doctors={week.doctors}
          appointments={weekAppointments}
          onPick={(doctorId) => onRosterDoctorChange(String(doctorId))}
          weekdays={CLINIC_WORKDAYS}
        />
      )}
    </div>
  );
}
