import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  Check,
  ChevronDown,
  Clock,
  HeartPulse,
  Search,
  SearchX,
  Stethoscope,
  UserRoundX,
  Users,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/FE/components/ui/popover";
import {
  DoctorRoster,
  Timetable,
  WeekPicker,
  type WeekProps,
} from "@/FE/components/admin/timetable";
import { UI_PREVIEW } from "@/FE/components/admin/portal-shell";
import { http } from "@/FE/services/http-client";
import { errorMessage } from "@/FE/lib/errors";
import type { Appointment, DoctorWeekSchedule } from "@/FE/types";
import { WEEKDAY_LABEL, addDaysIso, mondayOf } from "@/FE/lib/date";
import { useAdminAppointments, useAdminRefresh, useStaff, useWeekSchedules } from "@/FE/hooks/queries/use-admin";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  AdminDialog,
  EmptyState,
  ErrorBlock,
  Segmented,
  LoadingBlock,
  PageHeader,
  Panel,
  SearchBox,
  fieldClass,
  focusRing,
  quick,
} from "@/FE/components/admin/admin-ui";

export const Route = createFileRoute("/admin/lich-bac-si")({
  component: SchedulePage,
});

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

/** Bỏ dấu, chữ thường để tìm không phân biệt dấu: "phuc" khớp "Phúc" */
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();

/** Thanh lọc một hàng: ô tìm kiếm giãn hết chỗ trống, các ô chọn cùng chiều cao, nút ở cuối */
function FilterBar({ children }: { children: ReactNode }) {
  return (
    <Panel bodyClassName="grid items-center gap-2 md:grid-cols-2 md:[&>*:first-child]:col-span-2 2xl:grid-cols-[minmax(0,1fr)_18rem_auto_auto] 2xl:[&>*:first-child]:col-span-1">
      {children}
    </Panel>
  );
}

type Tab = "doctor" | "nurse";

function SchedulePage() {
  const [tab, setTab] = useState<Tab>("doctor");
  const [monday, setMonday] = useState(() => mondayOf());

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lịch làm việc"
        actions={
          <>
            <Segmented
              label="Loại lịch"
              value={tab}
              onChange={setTab}
              options={[
                { value: "doctor", label: "Bác sĩ", icon: Stethoscope },
                { value: "nurse", label: "Y tá", icon: HeartPulse },
              ]}
            />
          </>
        }
      />
      {tab === "doctor" ? (
        <DoctorTab monday={monday} setMonday={setMonday} />
      ) : (
        <NurseTab monday={monday} setMonday={setMonday} />
      )}
    </div>
  );
}

/* ======================= Bác sĩ ======================= */

const ALL = 0;

function DoctorTab({ monday, setMonday }: WeekProps) {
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

/* ======================= Y tá ======================= */

function NurseTab({ monday, setMonday }: WeekProps) {
  const { data, isLoading, isError, refetch } = useStaff();
  const nurses = (data ?? []).filter((u) => u.role === "NURSE");
  const [pickedId, setPickedId] = useState<number | null>(null);
  const [keyword, setKeyword] = useState("");
  const kw = fold(keyword.trim());
  const people = nurses
    .map((n) => ({ id: n.id, name: n.full_name || n.email }))
    .filter((p) => !kw || fold(p.name).includes(kw));
  const nurse = nurses.find((n) => n.id === pickedId) ?? nurses[0];

  const filterBar = (
    <FilterBar>
      <SearchBox
        value={keyword}
        onChange={setKeyword}
        label="Tìm y tá"
        placeholder="Tìm y tá theo tên"
      />
      <PersonPicker
        label="Chọn y tá"
        people={
          people.length ? people : nurses.map((n) => ({ id: n.id, name: n.full_name || n.email }))
        }
        value={nurse?.id ?? -1}
        onChange={setPickedId}
      />
      <WeekPicker monday={monday} setMonday={setMonday} className="sm:w-full" />
    </FilterBar>
  );

  if (isLoading) return <LoadingBlock />;
  if (isError && UI_PREVIEW)
    return (
      <>
        {filterBar}
        <PreviewGrid monday={monday} setMonday={setMonday} />
      </>
    );
  if (isError) return <ErrorBlock onRetry={() => void refetch()} />;
  if (!nurse) return <EmptyState icon={UserRoundX} title="Chưa có y tá nào" />;

  return (
    <>
      {filterBar}
      {/* TODO: backend chưa lưu lịch làm việc của y tá (chỉ có /staff/doctor-schedules).
          Khi có API thì truyền giờ làm và ca trực vào Timetable. */}
      <Timetable
        monday={monday}
        setMonday={setMonday}
        appointments={[]}
        note="Chưa có lịch làm việc của y tá."
      />
    </>
  );
}

function PreviewGrid(props: WeekProps) {
  return (
    <Timetable
      {...props}
      schedule={[1, 2, 3, 4, 5, 6].map((weekday) => ({
        weekday,
        start_time: "08:00",
        end_time: "16:00",
      }))}
      leaves={[]}
      appointments={[]}
    />
  );
}

/* ======================= Chọn người ======================= */

function PersonPicker({
  label,
  people,
  value,
  onChange,
}: {
  label: string;
  people: { id: number; name: string }[];
  value: number;
  onChange: (id: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const selected = people.find((p) => p.id === value);
  const matches = people.filter((p) => fold(p.name).includes(fold(query.trim())));
  const pick = (id: number) => {
    onChange(id);
    setOpen(false);
  };

  return (
    // Ô chọn có tìm kiếm: gọn khi có nhiều người
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setQuery("");
        setCursor(
          Math.max(
            0,
            people.findIndex((p) => p.id === value),
          ),
        );
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${selected?.name ?? ""}`}
          className={cn(
            fieldClass,
            "flex w-full cursor-pointer items-center gap-2 text-left font-semibold",
          )}
        >
          <Users className="size-4 shrink-0 text-primary" aria-hidden />
          <span className="min-w-0 flex-1 truncate">{selected?.name}</span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              quick,
              open && "rotate-180",
            )}
            aria-hidden
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(20rem,calc(100vw-2rem))] p-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setCursor((c) => Math.min(c + 1, matches.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCursor((c) => Math.max(c - 1, 0));
              } else if (e.key === "Enter" && matches[cursor]) {
                e.preventDefault();
                pick(matches[cursor].id);
              }
            }}
            placeholder="Gõ tên để tìm…"
            aria-label={`Tìm trong danh sách ${label.toLowerCase()}`}
            aria-controls="person-options"
            className={cn(fieldClass, "pl-9 text-sm")}
          />
        </div>
        <ul
          id="person-options"
          role="listbox"
          aria-label={label}
          className="mt-2 max-h-72 space-y-0.5 overflow-y-auto [scrollbar-width:thin]"
        >
          {matches.length === 0 ? (
            <li className="px-3 py-4 text-center text-sm text-muted-foreground">
              Không tìm thấy ai khớp "{query.trim()}"
            </li>
          ) : (
            matches.map((p, i) => {
              const active = p.id === value;
              return (
                <li key={p.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onClick={() => pick(p.id)}
                    onMouseEnter={() => setCursor(i)}
                    className={cn(
                      "flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm transition-colors",
                      quick,
                      focusRing,
                      i === cursor ? "bg-secondary" : "",
                      active ? "font-semibold text-primary" : "text-foreground",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                    {active && <Check className="size-4 shrink-0" aria-hidden />}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/* ======================= Sửa giờ làm ======================= */

type DayForm = { weekday: number; on: boolean; startTime: string; endTime: string };

function WorkHoursDialog({ doctor, onClose }: { doctor: DoctorWeekSchedule; onClose: () => void }) {
  const refresh = useAdminRefresh();
  const [days, setDays] = useState<DayForm[]>(() =>
    WEEKDAYS.map((weekday) => {
      const s = doctor.schedule.find((d) => d.weekday === weekday);
      return {
        weekday,
        on: !!s,
        startTime: s?.start_time.slice(0, 5) ?? "08:00",
        endTime: s?.end_time.slice(0, 5) ?? "16:00",
      };
    }),
  );
  const [saving, setSaving] = useState(false);

  const update = (i: number, patch: Partial<DayForm>) =>
    setDays((all) => all.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  const save = async () => {
    const bad = days.find((d) => d.on && d.startTime >= d.endTime);
    if (bad) {
      toast.error(`${WEEKDAY_LABEL[bad.weekday]}: giờ kết thúc phải sau giờ bắt đầu.`);
      return;
    }
    setSaving(true);
    try {
      await http.put(`/admin/doctors/${doctor.doctorId}/schedule`, {
        days: days
          .filter((d) => d.on)
          .map(({ weekday, startTime, endTime }) => ({ weekday, startTime, endTime })),
      });
      toast.success("Đã lưu giờ làm");
      refresh("schedules");
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={`Giờ làm · ${doctor.doctorName}`}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>
            Huỷ
          </AdminButton>
          <AdminButton loading={saving} onClick={() => void save()}>
            Lưu
          </AdminButton>
        </>
      }
    >
      <ul className="divide-y divide-border">
        {days.map((d, i) => (
          <li key={d.weekday} className="flex flex-wrap items-center gap-2 py-2">
            <label
              className={cn(
                "flex min-h-11 w-32 cursor-pointer items-center gap-2 rounded-xl px-2 hover:bg-secondary",
                quick,
              )}
            >
              <input
                type="checkbox"
                className={cn("size-5 accent-[var(--primary)]", focusRing)}
                checked={d.on}
                onChange={(e) => update(i, { on: e.target.checked })}
              />
              <span className="text-sm font-semibold">{WEEKDAY_LABEL[d.weekday]}</span>
            </label>
            <label className="sr-only" htmlFor={`wd-start-${d.weekday}`}>
              Giờ bắt đầu {WEEKDAY_LABEL[d.weekday]}
            </label>
            <input
              id={`wd-start-${d.weekday}`}
              type="time"
              step={1800}
              disabled={!d.on}
              value={d.startTime}
              onChange={(e) => update(i, { startTime: e.target.value })}
              className={cn(fieldClass, "w-32")}
            />
            <span className="text-muted-foreground" aria-hidden>
              –
            </span>
            <label className="sr-only" htmlFor={`wd-end-${d.weekday}`}>
              Giờ kết thúc {WEEKDAY_LABEL[d.weekday]}
            </label>
            <input
              id={`wd-end-${d.weekday}`}
              type="time"
              step={1800}
              disabled={!d.on}
              value={d.endTime}
              onChange={(e) => update(i, { endTime: e.target.value })}
              className={cn(fieldClass, "w-32")}
            />
          </li>
        ))}
      </ul>
    </AdminDialog>
  );
}
