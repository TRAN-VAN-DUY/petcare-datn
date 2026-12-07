import { UserRoundX } from "lucide-react";
import {
  AdminButton,
  EmptyState,
  ErrorBlock,
  LoadingBlock,
  Panel,
} from "@/FE/components/admin/admin-ui";
import { Timetable } from "@/FE/components/admin/timetable";
import { CLINIC_WORKDAYS } from "@/FE/lib/date";
import type { AppointmentRow, StaffWeekSchedule } from "@/FE/types";
import { NurseSelect, WeekSelect } from "@/FE/components/portal/staff-table";
import { ShiftRoster } from "./shift-roster";
import { NurseTabHeading } from "./tab-heading";

/** Tab Lịch làm việc bác sĩ: bảng phân ca theo buổi (sáng/chiều) hoặc thời khoá biểu một bác sĩ */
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
      <NurseTabHeading eyebrow="Lịch làm việc" title="Lịch làm việc bác sĩ" />

      {/* Thanh lọc trải hết chiều ngang: bác sĩ | tuần | về tuần này */}
      <Panel bodyClassName="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto] md:items-center">
        <NurseSelect
          id="nurse-roster-doctor"
          label="Chọn bác sĩ"
          value={rosterDoctor}
          onChange={onRosterDoctorChange}
        >
          <option value="all">Tất cả bác sĩ</option>
          {week?.doctors.map((doctor) => (
            <option key={doctor.doctorId} value={doctor.doctorId}>
              BS. {doctor.doctorName}
            </option>
          ))}
        </NurseSelect>
        <WeekSelect monday={monday} setMonday={setMonday} />
        <AdminButton variant="secondary" className="whitespace-nowrap" onClick={onThisWeek}>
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
        <ShiftRoster
          monday={monday}
          setMonday={setMonday}
          doctors={week.doctors}
          appointments={weekAppointments}
          onPick={(doctorId) => onRosterDoctorChange(String(doctorId))}
        />
      )}
    </div>
  );
}
