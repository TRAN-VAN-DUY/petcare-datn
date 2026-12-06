import { ArrowLeft, ArrowRight, CalendarOff } from "lucide-react";
import { addDaysIso, CLINIC_WORKDAYS, WEEKDAY_LABEL } from "@/FE/lib/date";
import { focusRing, instant } from "@/FE/components/admin/admin-ui";
import { cn } from "@/FE/lib/utils";
import type { ApprovedLeave, WorkDay } from "@/FE/types";
import type { WeekProps } from "@/FE/components/admin/timetable";

// Bảng phân ca theo buổi: mỗi bác sĩ hai hàng Sáng / Chiều, buổi nghỉ phép tô đỏ.

const NOON = 12 * 60;
const AFTERNOON_START = 13 * 60;
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toHHMM = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

type Session = "MORNING" | "AFTERNOON";
const SESSION_LABEL: Record<Session, string> = { MORNING: "Sáng", AFTERNOON: "Chiều" };

export type RosterDoctor = {
  doctorId: number;
  doctorName: string;
  schedule: WorkDay[];
  approvedLeaves: ApprovedLeave[];
};
export type RosterAppt = { doctor_id: number; start_at: string; status: string };

/** Giờ làm của một buổi trong ngày (null nếu buổi đó không làm) */
function sessionHours(day: WorkDay | undefined, session: Session) {
  if (!day) return null;
  const start = toMin(day.start_time);
  const end = toMin(day.end_time);
  if (session === "MORNING") return start < NOON ? [start, Math.min(end, NOON)] : null;
  return end > AFTERNOON_START ? [Math.max(start, AFTERNOON_START), end] : null;
}

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function ShiftRoster({
  monday,
  setMonday,
  doctors,
  appointments,
  onPick,
}: WeekProps & {
  doctors: RosterDoctor[];
  appointments: RosterAppt[];
  onPick: (doctorId: number) => void;
}) {
  const days = CLINIC_WORKDAYS.map((wd) => ({ wd, iso: addDaysIso(monday, wd - 1) }));
  const today = todayIso();
  const active = appointments.filter((a) => a.status !== "CANCELLED");
  const countOf = (doctorId: number, iso: string, session: Session) =>
    active.filter(
      (a) =>
        a.doctor_id === doctorId &&
        a.start_at.slice(0, 10) === iso &&
        toMin(a.start_at.slice(11, 16)) < NOON === (session === "MORNING"),
    ).length;

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(13_26_23/0.04),0_8px_24px_-16px_rgb(13_26_23/0.12)]">
      {/* Chú thích */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-4 py-2 text-xs text-muted-foreground md:px-6">
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-sm bg-card ring-1 ring-border" aria-hidden /> Có làm
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            className="size-3 rounded-sm bg-destructive/15 ring-1 ring-destructive/40"
            aria-hidden
          />{" "}
          Nghỉ phép
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-sm bg-surface-2 ring-1 ring-border" aria-hidden /> Không
          có ca
        </span>
        <span>Bấm vào một ô để xem thời khoá biểu của bác sĩ đó.</span>
      </div>

      <div className="max-h-[min(720px,calc(100dvh-260px))] overflow-auto overscroll-contain [scrollbar-width:thin]">
        <table className="w-full min-w-[900px] border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr>
              <th className="admin-label sticky left-0 top-0 z-20 w-56 bg-primary px-2 py-2 text-primary-foreground">
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    aria-label="Tuần trước"
                    onClick={() => setMonday((m) => addDaysIso(m, -7))}
                    className={cn(
                      "grid size-11 place-items-center rounded-xl hover:bg-white/15",
                      instant,
                      focusRing,
                    )}
                  >
                    <ArrowLeft className="size-4" aria-hidden />
                  </button>
                  <span>Bác sĩ</span>
                  <button
                    type="button"
                    aria-label="Tuần sau"
                    onClick={() => setMonday((m) => addDaysIso(m, 7))}
                    className={cn(
                      "grid size-11 place-items-center rounded-xl hover:bg-white/15",
                      instant,
                      focusRing,
                    )}
                  >
                    <ArrowRight className="size-4" aria-hidden />
                  </button>
                </div>
              </th>
              <th className="admin-label sticky top-0 z-10 w-16 bg-primary px-2 py-2 text-center text-primary-foreground">
                Buổi
              </th>
              {days.map(({ wd, iso }) => (
                <th
                  key={iso}
                  className={cn(
                    "sticky top-0 z-10 px-2 py-2 text-center text-primary-foreground",
                    iso === today
                      ? "bg-[color-mix(in_oklab,var(--color-primary)_75%,black)]"
                      : "bg-primary",
                  )}
                >
                  <span className="block font-bold">{WEEKDAY_LABEL[wd]}</span>
                  <span className="block text-xs tabular-nums opacity-85">
                    {iso === today ? "Hôm nay · " : ""}
                    {iso.slice(8, 10)}/{iso.slice(5, 7)}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {doctors.length === 0 && (
              <tr>
                <td
                  colSpan={days.length + 2}
                  className="px-4 py-12 text-center text-muted-foreground"
                >
                  Không có bác sĩ nào khớp bộ lọc.
                </td>
              </tr>
            )}
            {doctors.map((doc, di) =>
              (["MORNING", "AFTERNOON"] as Session[]).map((session) => (
                <tr
                  key={`${doc.doctorId}-${session}`}
                  className={di % 2 ? "bg-surface-2/40" : undefined}
                >
                  {session === "MORNING" && (
                    <th
                      rowSpan={2}
                      scope="rowgroup"
                      className={cn(
                        "sticky left-0 z-[5] border-b-2 border-border px-4 py-2 text-left align-middle font-semibold",
                        di % 2
                          ? "bg-[color-mix(in_oklab,var(--color-surface-2)_40%,var(--color-card))]"
                          : "bg-card",
                      )}
                    >
                      BS. {doc.doctorName}
                      <span className="block text-xs font-normal text-muted-foreground">
                        {
                          active.filter(
                            (a) =>
                              a.doctor_id === doc.doctorId &&
                              days.some((d) => d.iso === a.start_at.slice(0, 10)),
                          ).length
                        }{" "}
                        lịch hẹn tuần này
                      </span>
                    </th>
                  )}
                  <td
                    className={cn(
                      "px-2 py-2 text-center text-xs font-semibold text-muted-foreground",
                      session === "AFTERNOON"
                        ? "border-b-2 border-border"
                        : "border-b border-dashed border-border",
                    )}
                  >
                    {SESSION_LABEL[session]}
                  </td>
                  {days.map(({ wd, iso }) => {
                    const onLeave = doc.approvedLeaves.some(
                      (l) => l.leave_date.slice(0, 10) === iso && l.session === session,
                    );
                    const hours = sessionHours(
                      doc.schedule.find((s) => s.weekday === wd),
                      session,
                    );
                    const count = countOf(doc.doctorId, iso, session);
                    const label = `BS. ${doc.doctorName}, ${SESSION_LABEL[session]} ${WEEKDAY_LABEL[wd]} ${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
                    return (
                      <td
                        key={iso}
                        className={cn(
                          "p-1",
                          session === "AFTERNOON"
                            ? "border-b-2 border-border"
                            : "border-b border-dashed border-border",
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => onPick(doc.doctorId)}
                          aria-label={`${label}: ${onLeave ? "nghỉ phép" : hours ? `làm ${toHHMM(hours[0]!)}–${toHHMM(hours[1]!)}, ${count} lịch hẹn` : "không có ca"}`}
                          className={cn(
                            "flex min-h-14 w-full cursor-pointer flex-col items-start justify-center rounded-lg px-2 py-1 text-left transition-colors",
                            instant,
                            focusRing,
                            onLeave
                              ? "bg-destructive/12 text-destructive ring-1 ring-destructive/35 hover:bg-destructive/18"
                              : hours
                                ? "bg-card ring-1 ring-border hover:bg-accent hover:ring-primary/40"
                                : "bg-surface-2/70 text-muted-foreground hover:bg-surface-2",
                          )}
                        >
                          {onLeave ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold">
                              <CalendarOff className="size-3.5" aria-hidden />
                              Nghỉ phép
                            </span>
                          ) : hours ? (
                            <>
                              <span className="text-xs font-semibold tabular-nums">
                                {toHHMM(hours[0]!)} – {toHHMM(hours[1]!)}
                              </span>
                              <span
                                className={cn(
                                  "text-[11px]",
                                  count ? "font-semibold text-primary" : "text-muted-foreground",
                                )}
                              >
                                {count ? `${count} lịch hẹn` : "Còn trống"}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs">Không có ca</span>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
