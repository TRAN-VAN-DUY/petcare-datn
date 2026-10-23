import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Clock, UserRoundX } from "lucide-react";
import { api, errorMessage } from "@/FE/lib/api";
import type { DoctorWeekSchedule } from "@/FE/lib/api-types";
import { LEAVE_SESSION, todayVN } from "@/FE/lib/format";
import {
  WEEKDAY_LABEL,
  addDaysIso,
  mondayOf,
  shortDate,
  useAdminRefresh,
  useWeekSchedules,
} from "@/FE/lib/admin-api";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  AdminDialog,
  EmptyState,
  ErrorBlock,
  IconButton,
  LoadingBlock,
  PageHeader,
  Panel,
  fieldClass,
  focusRing,
  quick,
} from "@/FE/components/admin/admin-ui";

export const Route = createFileRoute("/admin/lich-bac-si")({
  component: DoctorSchedulePage,
});

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

function DoctorSchedulePage() {
  const [monday, setMonday] = useState(() => mondayOf());
  const [editing, setEditing] = useState<DoctorWeekSchedule | null>(null);
  const { data, isLoading, isError, refetch } = useWeekSchedules(monday);
  const today = todayVN();
  const doctors = data?.doctors ?? [];
  const days = WEEKDAYS.map((wd) => ({ wd, date: addDaysIso(monday, wd - 1) }));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Vận hành"
        title="Lịch bác sĩ"
        description="Giờ làm mặc định Thứ 2 – Thứ 7, 08:00 – 16:00, Chủ nhật nghỉ. Buổi nghỉ đã duyệt được đánh dấu màu vàng và bị loại khi khách đặt lịch."
      />

      <Panel
        title={`Tuần ${shortDate(monday)} – ${shortDate(addDaysIso(monday, 6))}/${monday.slice(0, 4)}`}
        action={
          <div className="flex items-center gap-2">
            <IconButton
              icon={ChevronLeft}
              label="Tuần trước"
              onClick={() => setMonday((m) => addDaysIso(m, -7))}
            />
            <AdminButton variant="secondary" onClick={() => setMonday(mondayOf())}>
              Tuần này
            </AdminButton>
            <IconButton
              icon={ChevronRight}
              label="Tuần sau"
              onClick={() => setMonday((m) => addDaysIso(m, 7))}
            />
          </div>
        }
        bodyClassName="p-0 md:p-0"
      >
        {isLoading ? (
          <LoadingBlock />
        ) : isError ? (
          <ErrorBlock onRetry={() => void refetch()} />
        ) : doctors.length === 0 ? (
          <EmptyState
            icon={UserRoundX}
            title="Chưa có bác sĩ nào"
            description="Tạo tài khoản bác sĩ ở mục Bác sĩ và y tá để xếp lịch."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className="admin-label sticky left-0 z-10 w-48 border-b border-r border-border bg-card px-4 py-2 text-left text-muted-foreground">
                    Bác sĩ
                  </th>
                  {days.map((d) => (
                    <th
                      key={d.wd}
                      className={cn(
                        "border-b border-border px-2 py-2 text-left font-semibold",
                        d.date === today && "bg-accent text-primary",
                      )}
                    >
                      <span className="admin-label block">{WEEKDAY_LABEL[d.wd]}</span>
                      <span className="tabular-nums">{shortDate(d.date)}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {doctors.map((doc) => (
                  <tr key={doc.doctorId}>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-b border-r border-border bg-card px-4 py-2 text-left align-top font-semibold"
                    >
                      {doc.doctorName}
                      <button
                        type="button"
                        onClick={() => setEditing(doc)}
                        className={cn(
                          "mt-2 flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-primary transition-colors hover:bg-accent",
                          quick,
                          focusRing,
                        )}
                      >
                        <Clock className="size-4" aria-hidden />
                        Sửa giờ làm
                      </button>
                    </th>
                    {days.map((d) => {
                      const work = doc.schedule.find((s) => s.weekday === d.wd);
                      const leaves = doc.approvedLeaves.filter(
                        (l) => l.leave_date.slice(0, 10) === d.date,
                      );
                      return (
                        <td
                          key={d.wd}
                          className={cn(
                            "h-24 border-b border-border p-2 align-top",
                            !work && "bg-secondary/60",
                          )}
                        >
                          <div className="space-y-2">
                            {work ? (
                              <p className="rounded-lg bg-accent px-2 py-1 text-xs font-semibold tabular-nums text-primary">
                                {work.start_time.slice(0, 5)} – {work.end_time.slice(0, 5)}
                              </p>
                            ) : (
                              <p className="px-2 py-1 text-xs text-muted-foreground">Nghỉ</p>
                            )}
                            {leaves.map((l) => (
                              <p
                                key={l.session}
                                className="rounded-lg bg-warning/10 px-2 py-1 text-xs font-semibold text-warning"
                              >
                                Nghỉ {(LEAVE_SESSION[l.session] ?? l.session).toLowerCase()}
                              </p>
                            ))}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span className="size-4 rounded bg-accent" aria-hidden /> Giờ làm việc
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-4 rounded bg-warning/10" aria-hidden /> Nghỉ đã duyệt
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-4 rounded bg-secondary" aria-hidden /> Không làm việc
        </span>
      </div>

      {editing && <WorkHoursDialog doctor={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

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
      await api.put(`/admin/doctors/${doctor.doctorId}/schedule`, {
        days: days
          .filter((d) => d.on)
          .map(({ weekday, startTime, endTime }) => ({ weekday, startTime, endTime })),
      });
      toast.success("Đã lưu lịch làm việc");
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
      title={`Giờ làm việc · ${doctor.doctorName}`}
      description="Áp dụng cho mọi tuần. Lịch hẹn đã đặt không bị thay đổi."
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>
            Huỷ
          </AdminButton>
          <AdminButton loading={saving} onClick={() => void save()}>
            Lưu lịch làm việc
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
