import { useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/FE/lib/errors";
import type { DoctorWeekSchedule } from "@/FE/types";
import { CLINIC_CLOSED_NOTE, CLINIC_WORKDAYS, WEEKDAY_LABEL } from "@/FE/lib/date";
import { useUpdateDoctorScheduleMutation } from "@/FE/hooks/queries/use-admin";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  AdminDialog,
  fieldClass,
  focusRing,
  quick,
} from "@/FE/components/admin/admin-ui";

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

// closed: thứ phòng khám nghỉ (thứ Bảy, Chủ nhật), không cho bật giờ làm
type DayForm = {
  weekday: number;
  on: boolean;
  closed: boolean;
  startTime: string;
  endTime: string;
};

/** Hộp thoại sửa giờ làm theo thứ trong tuần của một bác sĩ */
export function WorkHoursDialog({
  doctor,
  onClose,
}: {
  doctor: DoctorWeekSchedule;
  onClose: () => void;
}) {
  const schedule = useUpdateDoctorScheduleMutation();
  const saving = schedule.isPending;
  const [days, setDays] = useState<DayForm[]>(() =>
    WEEKDAYS.map((weekday) => {
      const s = doctor.schedule.find((d) => d.weekday === weekday);
      const closed = !CLINIC_WORKDAYS.includes(weekday);
      return {
        weekday,
        on: !!s && !closed,
        closed,
        startTime: s?.start_time.slice(0, 5) ?? "08:00",
        endTime: s?.end_time.slice(0, 5) ?? "17:00",
      };
    }),
  );

  const update = (i: number, patch: Partial<DayForm>) =>
    setDays((all) => all.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  const save = async () => {
    const bad = days.find((d) => d.on && d.startTime >= d.endTime);
    if (bad) {
      toast.error(`${WEEKDAY_LABEL[bad.weekday]}: giờ kết thúc phải sau giờ bắt đầu.`);
      return;
    }
    try {
      await schedule.mutateAsync({
        doctorId: doctor.doctorId,
        days: days
          .filter((d) => d.on)
          .map(({ weekday, startTime, endTime }) => ({ weekday, startTime, endTime })),
      });
      toast.success("Đã lưu giờ làm");
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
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
      <p className="mb-2 text-sm text-muted-foreground">{CLINIC_CLOSED_NOTE}</p>
      <ul className="divide-y divide-border">
        {days.map((d, i) => (
          <li key={d.weekday} className="flex flex-wrap items-center gap-2 py-2">
            <label
              className={cn(
                "flex min-h-11 w-32 items-center gap-2 rounded-xl px-2",
                d.closed ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-secondary",
                quick,
              )}
            >
              <input
                type="checkbox"
                className={cn("size-5 accent-[var(--primary)]", focusRing)}
                checked={d.on}
                disabled={d.closed}
                onChange={(e) => update(i, { on: e.target.checked })}
              />
              <span className="text-sm font-semibold">{WEEKDAY_LABEL[d.weekday]}</span>
            </label>
            {d.closed ? (
              <span className="text-sm text-muted-foreground">Nghỉ</span>
            ) : (
              <>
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
              </>
            )}
          </li>
        ))}
      </ul>
    </AdminDialog>
  );
}
