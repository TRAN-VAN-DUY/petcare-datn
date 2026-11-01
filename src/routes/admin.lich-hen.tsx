import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarClock, CalendarRange, CalendarSearch, List, X } from "lucide-react";
import type { AppointmentStatus } from "@/FE/types";
import { APPT_STATUS, todayVN } from "@/FE/lib/format";
import { addDaysIso, mondayOf } from "@/FE/lib/date";
import { useAdminAppointments, usePublicDoctors } from "@/FE/hooks/queries/use-admin";
import { useDebounced } from "@/FE/hooks/use-debounced";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  usePaged,
  EmptyState,
  ErrorBlock,
  FilterChips,
  LoadingBlock,
  PageHeader,
  Panel,
  SearchBox,
  Segmented,
  fieldClass,
} from "@/FE/components/admin/admin-ui";
import {
  DayTimetable,
  MonthCalendar,
  Timetable,
  WeekPicker,
  monthRange,
} from "@/FE/components/admin/timetable";
import { UI_PREVIEW } from "@/FE/components/admin/portal-shell";
import { AppointmentDialog } from "@/FE/components/admin/appointment-dialog";
import { AppointmentListTable } from "@/FE/components/admin/lich-hen/appointment-list-table";

export const Route = createFileRoute("/admin/lich-hen")({
  component: AppointmentsPage,
});

type StatusFilter = "all" | AppointmentStatus;
type View = "week" | "list";
type Span = "day" | "week" | "month";

function AppointmentsPage() {
  const [status, setStatus] = useState<StatusFilter>("all");
  const [keyword, setKeyword] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [doctorId, setDoctorId] = useState<number | "">("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [view, setView] = useState<View>("week");
  const [monday, setMonday] = useState(() => mondayOf());
  const [span, setSpan] = useState<Span>("week");
  const [month, setMonth] = useState(() => `${todayVN().slice(0, 8)}01`);
  const [day, setDay] = useState(() => todayVN());
  // Mở một ngày theo bác sĩ (từ ô gộp ở lịch tuần hoặc ngày ở lịch tháng)
  const openDay = (date: string) => {
    setDay(date);
    setMonday(mondayOf(date));
    setSpan("day");
  };

  const debouncedKeyword = useDebounced(keyword);
  const { data: doctors } = usePublicDoctors();
  // Lọc trạng thái ở máy khách để đếm được số lịch của từng trạng thái
  // Thời khoá biểu lấy theo tuần đang xem, danh sách lấy theo khoảng ngày đã chọn
  const range =
    view === "list"
      ? { from, to }
      : span === "day"
        ? { from: day, to: day }
        : span === "week"
          ? { from: monday, to: addDaysIso(monday, 6) }
          : monthRange(month);
  const { data, isLoading, isError, refetch } = useAdminAppointments({
    keyword: debouncedKeyword,
    ...range,
    doctorId,
  });

  const list = data ?? [];
  const rows = list.filter((a) => status === "all" || a.status === status);
  const paged = usePaged(rows);
  const filtered = !!(keyword || doctorId || (view === "list" && (from || to)));

  const chips = [
    { value: "all" as StatusFilter, label: "Tất cả", count: list.length },
    ...(Object.keys(APPT_STATUS) as AppointmentStatus[]).map((value) => ({
      value: value as StatusFilter,
      label: APPT_STATUS[value] ?? value,
      count: list.filter((a) => a.status === value).length,
    })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lịch hẹn"
        actions={
          <div className="flex flex-wrap gap-2">
            {view === "week" && span === "week" && (
              <WeekPicker monday={monday} setMonday={setMonday} />
            )}
            {view === "week" && span === "day" && (
              <>
                <label htmlFor="appt-day" className="sr-only">
                  Chọn ngày
                </label>
                <input
                  id="appt-day"
                  type="date"
                  className={cn(fieldClass, "w-auto")}
                  value={day}
                  onChange={(e) => e.target.value && openDay(e.target.value)}
                />
              </>
            )}
            {view === "week" && (
              <Segmented
                label="Xem theo"
                value={span}
                onChange={setSpan}
                options={[
                  { value: "day", label: "Ngày" },
                  { value: "week", label: "Tuần" },
                  { value: "month", label: "Tháng" },
                ]}
              />
            )}
            <Segmented
              label="Cách xem"
              value={view}
              onChange={setView}
              options={[
                { value: "week", label: "Thời khoá biểu", icon: CalendarRange },
                { value: "list", label: "Danh sách", icon: List },
              ]}
            />
          </div>
        }
      />

      <Panel bodyClassName="space-y-4">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="flex-1">
            <SearchBox
              value={keyword}
              onChange={setKeyword}
              label="Tìm lịch hẹn"
              placeholder="Tìm theo tên khách hoặc tên bé"
            />
          </div>
          <label htmlFor="appt-doctor" className="sr-only">
            Bác sĩ
          </label>
          <select
            id="appt-doctor"
            className={cn(fieldClass, "lg:w-60")}
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value ? Number(e.target.value) : "")}
          >
            <option value="">Tất cả bác sĩ</option>
            {(doctors ?? []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.full_name}
              </option>
            ))}
          </select>
          {view === "list" && (
            <div className="flex items-center gap-2">
              <label htmlFor="appt-from" className="sr-only">
                Từ ngày
              </label>
              <input
                id="appt-from"
                type="date"
                className={cn(fieldClass, "lg:w-44")}
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
              <span className="text-muted-foreground" aria-hidden>
                –
              </span>
              <label htmlFor="appt-to" className="sr-only">
                Đến ngày
              </label>
              <input
                id="appt-to"
                type="date"
                className={cn(fieldClass, "lg:w-44")}
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
          )}
          {filtered && (
            <AdminButton
              variant="ghost"
              icon={X}
              onClick={() => {
                setKeyword("");
                setFrom("");
                setTo("");
                setDoctorId("");
              }}
            >
              Bỏ lọc
            </AdminButton>
          )}
        </div>
        <FilterChips
          label="Lọc theo trạng thái"
          value={status}
          onChange={setStatus}
          options={chips}
        />
      </Panel>

      {view === "week" ? (
        isError && !UI_PREVIEW ? (
          <ErrorBlock onRetry={() => void refetch()} />
        ) : span === "day" ? (
          <DayTimetable
            date={day}
            setDate={(fn) => setDay((d) => fn(d))}
            doctors={(doctors ?? []).filter((d) => !doctorId || d.id === doctorId)}
            appointments={rows}
            loading={isLoading}
            onOpen={setOpenId}
          />
        ) : span === "week" ? (
          <Timetable
            monday={monday}
            setMonday={setMonday}
            appointments={rows}
            loading={isLoading}
            showDoctor
            onOpen={setOpenId}
            onPickDay={openDay}
          />
        ) : (
          <MonthCalendar
            month={month}
            setMonth={setMonth}
            appointments={rows}
            loading={isLoading}
            onOpen={setOpenId}
            onPickDay={openDay}
          />
        )
      ) : (
        <Panel bodyClassName="p-0 md:p-0">
          {isLoading ? (
            <LoadingBlock />
          ) : isError ? (
            <ErrorBlock onRetry={() => void refetch()} />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={filtered || status !== "all" ? CalendarSearch : CalendarClock}
              title={
                filtered || status !== "all"
                  ? "Không có lịch hẹn khớp bộ lọc"
                  : "Chưa có lịch hẹn nào"
              }
            />
          ) : (
            <AppointmentListTable paged={paged} onOpen={setOpenId} />
          )}
        </Panel>
      )}

      {openId !== null && <AppointmentDialog id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}
