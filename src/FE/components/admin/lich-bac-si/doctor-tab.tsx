import { useState } from "react";
import { Clock, SearchX, UserRoundX } from "lucide-react";
import {
  DoctorRoster,
  Timetable,
  WeekPicker,
  type WeekProps,
} from "@/FE/components/admin/timetable";
import { UI_PREVIEW } from "@/FE/components/admin/portal-shell";
import type { Appointment } from "@/FE/types";
import { addDaysIso } from "@/FE/lib/date";
import { useAdminAppointments, useWeekSchedules } from "@/FE/hooks/queries/use-admin";
import {
  AdminButton,
  EmptyState,
  ErrorBlock,
  LoadingBlock,
  Panel,
  SearchBox,
} from "@/FE/components/admin/admin-ui";
import { fold } from "./fold";
import { PersonPicker } from "./person-picker";
import { FilterBar, PreviewGrid } from "./schedule-shared";
import { WorkHoursDialog } from "./work-hours-dialog";

/* Tab lịch làm việc của bác sĩ: bảng phân ca tất cả bác sĩ hoặc thời khoá biểu một người */

const ALL = 0;

export function DoctorTab({ monday, setMonday }: WeekProps) {
  const { data, isLoading, isError, refetch } = useWeekSchedules(monday);
  const doctors = data?.doctors ?? [];
  // ALL = xem bảng phân ca của tất cả bác sĩ (mặc định)
  const [pickedId, setPickedId] = useState<number>(ALL);
  const [editing, setEditing] = useState(false);
  const [keyword, setKeyword] = useState("");
  const showAll = pickedId === ALL;
  const doctor = doctors.find((d) => d.doctorId === pickedId) ?? doctors[0];

  const appts = useAdminAppointments({
    ...(!showAll && doctor ? { doctorId: doctor.doctorId } : {}),
    from: monday,
    to: addDaysIso(monday, 6),
  });

  // Tìm theo tên bác sĩ, tên khách hoặc tên bé: bác sĩ khớp tên thì giữ cả lịch,
  // không thì chỉ giữ những lịch hẹn khớp khách hoặc bé
  const kw = fold(keyword.trim());
  const doctorHit = (name: string) => !kw || fold(name).includes(kw);
  const apptHit = (a: Appointment) =>
    doctorHit(a.doctor_name) || fold(`${a.pet_name} ${a.customer_name ?? ""}`).includes(kw);
  const shownAppts = (appts.data ?? []).filter(apptHit);
  const shownDoctors = doctors.filter(
    (d) => doctorHit(d.doctorName) || shownAppts.some((a) => a.doctor_id === d.doctorId),
  );

  const filterBar = (
    <FilterBar>
      <SearchBox
        value={keyword}
        onChange={setKeyword}
        label="Tìm trong lịch làm việc"
        placeholder="Tìm bác sĩ, khách hàng hoặc bé cưng"
      />
      <PersonPicker
        label="Chọn bác sĩ"
        people={[
          { id: ALL, name: "Tất cả bác sĩ" },
          ...doctors.map((d) => ({ id: d.doctorId, name: d.doctorName })),
        ]}
        value={showAll || !doctor ? ALL : doctor.doctorId}
        onChange={setPickedId}
      />
      <WeekPicker monday={monday} setMonday={setMonday} className="sm:w-full" />
      {!showAll && doctor && (
        <AdminButton variant="secondary" icon={Clock} onClick={() => setEditing(true)}>
          Sửa giờ làm
        </AdminButton>
      )}
    </FilterBar>
  );

  if (isLoading) return <LoadingBlock />;
  // Xem thử khi chưa đăng nhập: hiện khung lịch trống để xem bố cục
  if (isError && UI_PREVIEW)
    return (
      <>
        {filterBar}
        <PreviewGrid monday={monday} setMonday={setMonday} />
      </>
    );
  if (isError) return <ErrorBlock onRetry={() => void refetch()} />;
  if (!doctor) return <EmptyState icon={UserRoundX} title="Chưa có bác sĩ nào" />;

  return (
    <>
      {filterBar}
      {showAll ? (
        shownDoctors.length === 0 ? (
          <Panel>
            <EmptyState
              icon={SearchX}
              title={`Không tìm thấy bác sĩ, khách hay bé nào khớp "${keyword.trim()}"`}
            />
          </Panel>
        ) : (
          <DoctorRoster
            monday={monday}
            setMonday={setMonday}
            doctors={shownDoctors}
            appointments={shownAppts}
            loading={appts.isLoading}
            onPick={setPickedId}
          />
        )
      ) : (
        <Timetable
          monday={monday}
          setMonday={setMonday}
          schedule={doctor.schedule}
          leaves={doctor.approvedLeaves}
          appointments={shownAppts.filter((a) => a.status !== "CANCELLED")}
          loading={appts.isLoading}
        />
      )}
      {editing && !showAll && <WorkHoursDialog doctor={doctor} onClose={() => setEditing(false)} />}
    </>
  );
}
