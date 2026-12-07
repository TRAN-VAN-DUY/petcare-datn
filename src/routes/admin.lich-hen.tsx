import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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
  ClearFiltersButton,
  EmptyState,
  TableEmptyRow,
  ErrorBlock,
  FilterSelect,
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
  // ?id=<mã lịch hẹn>: mở thẳng hộp chi tiết lịch đó (bấm từ chuông thông báo)
  validateSearch: (search: Record<string, unknown>): { id?: number } => {
    const id = Number(search["id"]);
    return Number.isInteger(id) && id > 0 ? { id } : {};
  },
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
  const { id: openFromLink } = Route.useSearch();
  const navigate = useNavigate();
  const [openId, setOpenId] = useState<number | null>(null);
  // Mở từ chuông thông báo: hiện hộp chi tiết rồi bỏ ?id khỏi địa chỉ
  useEffect(() => {
    if (openFromLink === undefined) return;
    setOpenId(openFromLink);
    void navigate({ to: "/admin/lich-hen", search: {}, replace: true });
  }, [openFromLink, navigate]);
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
  const { data, isLoading, isError, refetch, isPlaceholderData } = useAdminAppointments({
    keyword: debouncedKeyword,
    ...range,
    doctorId,
  });

  const list = data ?? [];
  const rows = list.filter((a) => status === "all" || a.status === status);
  const paged = usePaged(rows);
  const filtered = !!(keyword || doctorId || (view === "list" && (from || to)));
  const anyFilter = filtered || status !== "all";
  /** Xoá hết bộ lọc một lần để xem tất cả */
  const clearFilters = () => {
    setKeyword("");
    setFrom("");
    setTo("");
    setDoctorId("");
    setStatus("all");
  };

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

      {/* Một hàng: ô tìm kiếm gọn, bác sĩ, trạng thái, khoảng ngày (cách xem Danh sách); hẹp thì tự xuống dòng */}
      <Panel bodyClassName="flex flex-wrap items-center gap-4">
        <SearchBox
          value={keyword}
          onChange={setKeyword}
          label="Tìm lịch hẹn"
          placeholder="Tên khách hoặc tên bé"
          className="lg:max-w-xs"
        />
        <label htmlFor="appt-doctor" className="sr-only">
          Bác sĩ
        </label>
        <select
          id="appt-doctor"
          className={cn(fieldClass, "w-full sm:w-auto sm:min-w-52 sm:flex-1")}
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
        <FilterSelect
          label="Trạng thái"
          className="min-w-[240px]"
          value={status}
          onChange={setStatus}
          options={chips}
        />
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
        <ClearFiltersButton active={anyFilter} onClear={clearFilters} />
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
          ) : rows.length === 0 && !anyFilter ? (
            <EmptyState icon={CalendarClock} title="Chưa có lịch hẹn nào" />
          ) : (
            <AppointmentListTable
              paged={paged}
              onOpen={setOpenId}
              busy={isPlaceholderData}
              empty={
                <TableEmptyRow
                  colSpan={8}
                  icon={CalendarSearch}
                  title="Không có lịch hẹn khớp bộ lọc"
                  onClear={clearFilters}
                />
              }
            />
          )}
        </Panel>
      )}

      {openId !== null && <AppointmentDialog id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}
