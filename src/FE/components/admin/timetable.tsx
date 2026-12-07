import type { CSSProperties } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Appointment, ApprovedLeave, DoctorWeekSchedule, WorkDay } from "@/FE/types";
import {
  APPT_STATUS,
  LEAVE_SESSION,
  LEAVE_SESSION_HOURS,
  SESSION_END,
  SESSION_START,
  todayVN,
} from "@/FE/lib/format";
import { CLINIC_WORKDAYS, WEEKDAY_LABEL, addDaysIso, mondayOf, shortDate } from "@/FE/lib/date";

/** Thứ phòng khám nghỉ (thứ 7, Chủ nhật): cột tô sọc xám */
const isClosedWeekday = (wd: number) => !CLINIC_WORKDAYS.includes(wd);
/** Nền sọc chéo cho ngày phòng khám nghỉ */
const CLOSED_DAY_BG =
  "bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--color-muted-foreground)_10%,transparent)_0_6px,transparent_6px_14px)] bg-secondary/60";
import { cn } from "@/FE/lib/utils";
import {
  IconButton,
  LoadingBlock,
  Panel,
  fieldClass,
  focusRing,
  instant,
} from "@/FE/components/admin/admin-ui";

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];
// Nút mũi tên trên dải tiêu đề xanh
const headerIcon =
  "text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground";
/** Chiều cao một ô 30 phút (px) */
const SLOT = 64;
const DEFAULT_START = 8 * 60;
const DEFAULT_END = 17 * 60;
/** Quá số làn này (lịch trùng giờ) thì thời khoá biểu tuần gộp thành một ô */
const MAX_LANES = 2;

/**
 * Các trường của lịch hẹn mà lưới giờ dùng tới. Trang admin (api-types) và trang bác sĩ, y tá
 * (backend-api) có kiểu lịch hẹn khác nhau nhưng đều có đủ các trường này.
 */
export type TimetableAppt = Pick<
  Appointment,
  "id" | "doctor_id" | "start_at" | "end_at" | "status" | "pet_name" | "doctor_name"
> & { customer_name?: string | null | undefined };

/** Giờ hiện tại theo giờ Việt Nam, dạng "YYYY-MM-DD HH:mm" để so với start_at/end_at */
const nowVN = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const v = (type: string) => parts.find((x) => x.type === type)?.value ?? "00";
  return `${v("year")}-${v("month")}-${v("day")} ${v("hour")}:${v("minute")}`;
};

/** Đã qua giờ kết thúc mà chưa hoàn thành (vẫn đặt, đã check-in hoặc đang khám) */
const isUnfinished = (a: TimetableAppt) =>
  a.status !== "COMPLETED" &&
  a.status !== "CANCELLED" &&
  (a.end_at || a.start_at).slice(0, 16) < nowVN();

/** Màu khối lịch: hủy hoặc chưa hoàn thành tô đỏ, đã hoàn thành xám, sắp tới xanh */
const apptTone = (a: TimetableAppt) =>
  a.status === "CANCELLED"
    ? "border-destructive bg-destructive/12 text-destructive line-through"
    : isUnfinished(a)
      ? "border-destructive bg-destructive/12 text-destructive"
      : a.status === "COMPLETED"
        ? "border-muted-foreground bg-secondary"
        : "border-primary bg-accent";

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const toHHMM = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

export type WeekProps = { monday: string; setMonday: (fn: (m: string) => string) => void };

type Placed = {
  a: TimetableAppt;
  s: number;
  e: number;
  lane: number;
  lanes: number;
  /** Nhóm lịch chồng giờ: id lịch đầu nhóm, giờ bắt đầu và kết thúc của cả nhóm */
  first: number;
  gs: number;
  ge: number;
};

/** Xếp các lịch hẹn trùng giờ trong một ngày thành các làn nằm cạnh nhau */
function placeDay(list: TimetableAppt[]): Placed[] {
  const items = list
    .map((a) => ({ a, s: toMin(a.start_at.slice(11, 16)), e: toMin(a.end_at.slice(11, 16)) }))
    .sort((x, y) => x.s - y.s || y.e - x.e);
  const out: Placed[] = [];
  let group: Placed[] = [];
  let groupEnd = -1;
  let laneEnds: number[] = [];
  const flush = () => {
    const lanes = laneEnds.length;
    const first = group[0]!.a.id;
    const gs = Math.min(...group.map((p) => p.s));
    for (const p of group) Object.assign(p, { lanes, first, gs, ge: groupEnd });
    out.push(...group);
    group = [];
    laneEnds = [];
  };
  for (const it of items) {
    if (group.length && it.s >= groupEnd) {
      flush();
      groupEnd = -1;
    }
    let lane = laneEnds.findIndex((end) => end <= it.s);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(it.e);
    } else laneEnds[lane] = it.e;
    group.push({ ...it, lane, lanes: 1, first: it.a.id, gs: it.s, ge: it.e });
    groupEnd = Math.max(groupEnd, it.e);
  }
  if (group.length) flush();
  return out;
}

/**
 * Thời khoá biểu theo tuần: cột giờ hai bên, mỗi cột một ngày, mũi tên đổi tuần ở hai góc.
 * Mỗi lịch hẹn là một khối đặt đúng giờ; có onOpen thì bấm vào khối để xem chi tiết.
 */
export function Timetable({
  monday,
  setMonday,
  schedule,
  leaves = [],
  appointments,
  loading,
  note,
  showDoctor,
  onOpen,
  onPickDay,
  weekdays = WEEKDAYS,
}: WeekProps & {
  /** Giờ làm theo thứ; bỏ trống thì không tô vùng ngoài giờ */
  schedule?: WorkDay[];
  leaves?: ApprovedLeave[];
  appointments: TimetableAppt[];
  loading?: boolean;
  note?: string;
  showDoctor?: boolean;
  onOpen?: (id: number) => void;
  /** Có thì gộp nhóm nhiều lịch trùng giờ thành một ô, bấm để mở lịch ngày đó theo bác sĩ */
  onPickDay?: (date: string) => void;
  /** Các thứ hiện thành cột (1 = thứ Hai … 7 = Chủ nhật); mặc định cả tuần */
  weekdays?: readonly number[];
}) {
  const today = todayVN();
  const days = weekdays.map((wd) => ({ wd, date: addDaysIso(monday, wd - 1) }));

  // Khung giờ hiển thị: bao trọn giờ làm và lịch hẹn, mặc định 08:00 – 17:00
  const starts = [DEFAULT_START, ...(schedule ?? []).map((s) => toMin(s.start_time))];
  const ends = [DEFAULT_END, ...(schedule ?? []).map((s) => toMin(s.end_time))];
  for (const a of appointments) {
    starts.push(toMin(a.start_at.slice(11, 16)));
    ends.push(toMin(a.end_at.slice(11, 16)));
  }
  const dayStart = Math.floor(Math.min(...starts) / 60) * 60;
  const dayEnd = Math.ceil(Math.max(...ends) / 60) * 60;
  const slots = Array.from({ length: (dayEnd - dayStart) / 30 }, (_, i) => dayStart + i * 30);
  const px = (min: number) => ((min - dayStart) / 30) * SLOT;
  const height = slots.length * SLOT;

  return (
    <Panel bodyClassName="p-0 md:p-0">
      {note && (
        <p className="border-b border-border px-4 py-2 text-sm text-muted-foreground md:px-6">
          {note}
        </p>
      )}
      <div className="overflow-x-auto rounded-[15px] [scrollbar-width:thin]">
        <div
          className="grid min-w-[1120px]"
          style={{ gridTemplateColumns: `72px repeat(${days.length}, minmax(0, 1fr)) 72px` }}
        >
          <div className="sticky left-0 z-20 flex items-center justify-center border-r border-primary-foreground/15 bg-primary">
            <IconButton
              icon={ArrowLeft}
              label="Tuần trước"
              className={headerIcon}
              onClick={() => setMonday((m) => addDaysIso(m, -7))}
            />
          </div>
          {days.map((d) => {
            // Mọi buổi nghỉ đã duyệt trong ngày (kể cả khi Admin duyệt quá 1 buổi mỗi tuần)
            const headLeaves = leaves.filter((l) => l.leave_date.slice(0, 10) === d.date);
            return (
              <div
                key={d.wd}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center gap-1 border-r border-primary-foreground/15 px-2 py-2 text-sm font-semibold leading-tight text-primary-foreground",
                  d.date === today
                    ? "bg-[color-mix(in_oklab,var(--color-primary)_72%,black)]"
                    : isClosedWeekday(d.wd)
                      ? "bg-[color-mix(in_oklab,var(--color-primary)_45%,var(--color-muted-foreground))]"
                      : "bg-primary",
                )}
              >
                {WEEKDAY_LABEL[d.wd]}
                <span
                  className={cn(
                    "rounded-full px-2 text-xs tabular-nums",
                    d.date === today
                      ? "bg-primary-foreground font-semibold text-primary"
                      : "font-normal text-primary-foreground/75",
                  )}
                >
                  {d.date === today ? `Hôm nay · ${shortDate(d.date)}` : shortDate(d.date)}
                </span>
                {headLeaves.length > 0 && (
                  <span className="rounded-full bg-destructive px-2 text-[11px] font-semibold text-destructive-foreground">
                    {headLeaves.length >= 2
                      ? "Nghỉ cả ngày"
                      : `Nghỉ ${(LEAVE_SESSION[headLeaves[0]!.session] ?? headLeaves[0]!.session).toLowerCase()}`}
                  </span>
                )}
              </div>
            );
          })}
          <div className="flex items-center justify-center bg-primary">
            <IconButton
              icon={ArrowRight}
              label="Tuần sau"
              className={headerIcon}
              onClick={() => setMonday((m) => addDaysIso(m, 7))}
            />
          </div>

          <TimeColumn slots={slots} className="sticky left-0 z-10 border-r" />

          {days.map((d) => {
            const work = schedule?.find((s) => s.weekday === d.wd);
            const dayLeaves = leaves.filter((l) => l.leave_date.slice(0, 10) === d.date);
            const placed = placeDay(appointments.filter((a) => a.start_at.slice(0, 10) === d.date));
            return (
              <div
                key={d.wd}
                className={cn(
                  "relative border-r border-border",
                  // Hôm nay: tô xanh nhạt và viền hai bên; thứ 7, Chủ nhật: sọc xám (phòng khám nghỉ)
                  d.date === today
                    ? "bg-primary/[0.09] shadow-[inset_2px_0_0_var(--color-primary),inset_-2px_0_0_var(--color-primary)]"
                    : isClosedWeekday(d.wd)
                      ? CLOSED_DAY_BG
                      : "bg-card",
                )}
                style={{ height }}
              >
                {slots.map((m) => (
                  <div key={m} style={{ height: SLOT }} className="border-b border-border" />
                ))}
                {isClosedWeekday(d.wd) && (
                  <span className="absolute inset-x-0 top-2 z-[1] mx-auto w-fit rounded-full bg-card/90 px-2 py-0.5 text-xs font-semibold text-muted-foreground ring-1 ring-border">
                    Phòng khám nghỉ
                  </span>
                )}

                {/* Ngoài giờ làm: tô xám */}
                {schedule &&
                  (work ? (
                    <>
                      <Shade top={0} bottom={px(toMin(work.start_time))} />
                      <Shade top={px(toMin(work.end_time))} bottom={height} />
                    </>
                  ) : isClosedWeekday(d.wd) ? null : (
                    <Shade top={0} bottom={height} label="Nghỉ" />
                  ))}

                {/* Buổi nghỉ đã duyệt: sáng 08:00 – 13:00, chiều từ 13:00 tới hết giờ làm */}
                {dayLeaves.map((l) => {
                  const from = SESSION_START[l.session] ?? 8 * 60;
                  const to =
                    SESSION_END[l.session] ??
                    (work ? toMin(work.end_time) : slots.length * 30 + slots[0]!);
                  return (
                    <div
                      key={l.session}
                      className="absolute inset-x-1 rounded-lg border border-destructive/50 bg-destructive/10 p-2 text-xs font-semibold text-destructive"
                      style={{ top: px(from) + 2, height: px(to) - px(from) - 4 }}
                    >
                      Nghỉ {(LEAVE_SESSION[l.session] ?? l.session).toLowerCase()}
                      <span className="block font-normal tabular-nums">
                        {toHHMM(from)} – {toHHMM(to)}
                      </span>
                    </div>
                  );
                })}

                {placed.map((p) => {
                  // Quá nhiều lịch trùng giờ: gộp cả nhóm thành một ô, bấm để xem theo bác sĩ
                  if (onPickDay && p.lanes > MAX_LANES) {
                    if (p.first !== p.a.id) return null;
                    const group = placed.filter((q) => q.first === p.first);
                    return (
                      <button
                        key={`g-${p.first}`}
                        type="button"
                        onClick={() => onPickDay(d.date)}
                        aria-label={`${group.length} lịch hẹn từ ${toHHMM(p.gs)} đến ${toHHMM(p.ge)}, xem theo bác sĩ`}
                        className={cn(
                          "absolute inset-x-1 flex cursor-pointer flex-col items-start overflow-hidden rounded-lg border-l-4 border-primary bg-primary/12 p-2 text-left text-xs leading-snug transition-[filter,transform] hover:brightness-95 active:scale-[0.98]",
                          instant,
                          focusRing,
                        )}
                        style={{
                          top: px(p.gs) + 2,
                          height: Math.max(px(p.ge) - px(p.gs), SLOT) - 4,
                        }}
                      >
                        <span className="font-display text-sm font-bold text-primary">
                          {group.length} lịch hẹn
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          {toHHMM(p.gs)} → {toHHMM(p.ge)}
                        </span>
                        <span className="mt-1 line-clamp-3 text-foreground">
                          {group.map((q) => q.a.pet_name).join(", ")}
                        </span>
                        <span className="mt-auto pt-1 font-semibold text-primary">
                          Xem theo bác sĩ →
                        </span>
                      </button>
                    );
                  }
                  return (
                    <ApptBlock
                      key={p.a.id}
                      a={p.a}
                      s={p.s}
                      e={p.e}
                      compact={p.lanes > 1}
                      showDoctor={showDoctor}
                      onOpen={onOpen}
                      style={{
                        top: px(p.s) + 2,
                        height: Math.max(px(p.e) - px(p.s), SLOT) - 4,
                        left: `calc(${(p.lane / p.lanes) * 100}% + 4px)`,
                        width: `calc(${100 / p.lanes}% - 8px)`,
                      }}
                    />
                  );
                })}
              </div>
            );
          })}
          <TimeColumn slots={slots} className="border-l" hidden />
        </div>
      </div>
      {loading && <LoadingBlock />}
    </Panel>
  );
}

/** Một lịch hẹn trên lưới giờ; có onOpen thì bấm để xem chi tiết */
function ApptBlock({
  a,
  s,
  e,
  compact,
  showDoctor,
  onOpen,
  style,
}: {
  a: TimetableAppt;
  s: number;
  e: number;
  /** Khối hẹp (trùng giờ): chỉ hiện tên bé và giờ */
  compact?: boolean | undefined;
  showDoctor?: boolean | undefined;
  onOpen?: ((id: number) => void) | undefined;
  style: CSSProperties;
}) {
  const body = compact ? (
    <span className="w-full text-left">
      <span className="block truncate font-semibold">{a.pet_name}</span>
      <span className="block tabular-nums">{toHHMM(s)}</span>
    </span>
  ) : (
    <ul className="w-full space-y-0.5 text-left">
      <li className="truncate font-semibold">• Bé {a.pet_name}</li>
      {a.customer_name && <li className="truncate">• {a.customer_name}</li>}
      {showDoctor && <li className="truncate">• {a.doctor_name}</li>}
      <li className="truncate tabular-nums">
        • {toHHMM(s)} → {toHHMM(e)}
      </li>
      {!showDoctor && (
        <li>
          • {APPT_STATUS[a.status] ?? a.status}
          {isUnfinished(a) && " · Chưa hoàn thành"}
        </li>
      )}
    </ul>
  );
  const cls = cn(
    "absolute flex flex-col items-start justify-start overflow-hidden rounded-lg border-l-4 text-xs leading-snug",
    compact ? "px-1 py-2" : "p-2",
    apptTone(a),
  );
  return onOpen ? (
    <button
      type="button"
      onClick={() => onOpen(a.id)}
      aria-label={`Lịch hẹn #${a.id}: bé ${a.pet_name}, ${toHHMM(s)} – ${toHHMM(e)}`}
      className={cn(
        cls,
        "cursor-pointer transition-[filter,transform] hover:brightness-95 active:scale-[0.98]",
        instant,
        focusRing,
      )}
      style={style}
    >
      {body}
    </button>
  ) : (
    <div
      className={cls}
      style={style}
      title={`Bé ${a.pet_name} · ${a.customer_name ?? ""} · ${toHHMM(s)} – ${toHHMM(e)}`}
    >
      {body}
    </div>
  );
}

/** Khung giờ hiển thị cho một ngày: bao trọn các lịch hẹn, mặc định 08:00 – 17:00 */
function dayFrame(appointments: TimetableAppt[]) {
  const starts = [DEFAULT_START];
  const ends = [DEFAULT_END];
  for (const a of appointments) {
    starts.push(toMin(a.start_at.slice(11, 16)));
    ends.push(toMin(a.end_at.slice(11, 16)));
  }
  const dayStart = Math.floor(Math.min(...starts) / 60) * 60;
  const dayEnd = Math.ceil(Math.max(...ends) / 60) * 60;
  const slots = Array.from({ length: (dayEnd - dayStart) / 30 }, (_, i) => dayStart + i * 30);
  return {
    slots,
    height: slots.length * SLOT,
    px: (min: number) => ((min - dayStart) / 30) * SLOT,
  };
}

const weekdayOfIso = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay() || 7;

/**
 * Lịch một ngày theo bác sĩ: mỗi bác sĩ một cột, nên nhiều lịch cùng giờ của các bác sĩ khác nhau
 * vẫn nằm gọn cạnh nhau (một bác sĩ không có hai lịch trùng giờ).
 */
export function DayTimetable({
  date,
  setDate,
  doctors,
  appointments,
  loading,
  onOpen,
}: {
  date: string;
  setDate: (fn: (d: string) => string) => void;
  /** Bác sĩ hiện thành cột; bác sĩ có lịch trong ngày mà không có trong danh sách vẫn được thêm vào */
  doctors: { id: number; full_name: string }[];
  appointments: TimetableAppt[];
  loading?: boolean;
  onOpen: (id: number) => void;
}) {
  const today = todayVN();
  const list = appointments.filter((a) => a.start_at.slice(0, 10) === date);
  const columns = [...doctors];
  for (const a of list) {
    if (!columns.some((d) => d.id === a.doctor_id))
      columns.push({ id: a.doctor_id, full_name: a.doctor_name });
  }
  const { slots, height, px } = dayFrame(list);
  const n = Math.max(columns.length, 1);

  return (
    <Panel bodyClassName="p-0 md:p-0">
      <div className="overflow-x-auto rounded-[15px] [scrollbar-width:thin]">
        <div
          className="grid"
          style={{
            gridTemplateColumns: `72px repeat(${n}, minmax(168px, 1fr)) 72px`,
            minWidth: 144 + n * 168,
          }}
        >
          <div className="sticky left-0 z-20 flex items-center justify-center border-r border-primary-foreground/15 bg-primary">
            <IconButton
              icon={ArrowLeft}
              label="Ngày trước"
              className={headerIcon}
              onClick={() => setDate((d) => addDaysIso(d, -1))}
            />
          </div>
          {columns.length === 0 && (
            <div className="flex min-h-16 items-center justify-center bg-primary text-sm font-semibold text-primary-foreground">
              Chưa có bác sĩ nào
            </div>
          )}
          {columns.map((doc) => {
            const count = list.filter((a) => a.doctor_id === doc.id).length;
            return (
              <div
                key={doc.id}
                className="flex min-h-16 flex-col items-center justify-center gap-1 border-r border-primary-foreground/15 bg-primary px-2 py-2 text-center text-sm font-semibold leading-tight text-primary-foreground"
              >
                <span className="line-clamp-1">{doc.full_name}</span>
                <span className="text-xs font-normal text-primary-foreground/75">
                  {count ? `${count} lịch hẹn` : "Trống"}
                </span>
              </div>
            );
          })}
          <div className="flex items-center justify-center bg-primary">
            <IconButton
              icon={ArrowRight}
              label="Ngày sau"
              className={headerIcon}
              onClick={() => setDate((d) => addDaysIso(d, 1))}
            />
          </div>

          <p
            className="col-span-full border-b border-border bg-surface-2 px-4 py-2 text-center text-sm font-semibold"
            aria-live="polite"
          >
            {WEEKDAY_LABEL[weekdayOfIso(date)]}, {vnDate(date)}
            {date === today && <span className="ml-2 text-primary">· Hôm nay</span>}
          </p>

          <TimeColumn slots={slots} className="sticky left-0 z-10 border-r" />
          {(columns.length ? columns : [{ id: -1, full_name: "" }]).map((doc) => (
            <div
              key={doc.id}
              className="relative border-r border-border bg-card"
              style={{ height }}
            >
              {slots.map((m) => (
                <div key={m} style={{ height: SLOT }} className="border-b border-border" />
              ))}
              {placeDay(list.filter((a) => a.doctor_id === doc.id)).map((p) => (
                <ApptBlock
                  key={p.a.id}
                  a={p.a}
                  s={p.s}
                  e={p.e}
                  compact={p.lanes > 1}
                  onOpen={onOpen}
                  style={{
                    top: px(p.s) + 2,
                    height: Math.max(px(p.e) - px(p.s), SLOT) - 4,
                    left: `calc(${(p.lane / p.lanes) * 100}% + 4px)`,
                    width: `calc(${100 / p.lanes}% - 8px)`,
                  }}
                />
              ))}
            </div>
          ))}
          <TimeColumn slots={slots} className="border-l" hidden />
        </div>
      </div>
      {loading && <LoadingBlock />}
    </Panel>
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;
const isoTime = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const vnDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/** Số thứ tự tuần trong năm theo ISO 8601 (tuần bắt đầu Thứ Hai, tuần 1 chứa ngày 4/1) */
export function weekNumber(monday: string) {
  const year = addDaysIso(monday, 3).slice(0, 4);
  const firstMonday = mondayOf(`${year}-01-04`);
  return Math.round((isoTime(monday) - isoTime(firstMonday)) / (7 * DAY_MS)) + 1;
}

/** Ô chọn tuần dạng "Tuần 44 [từ ngày 26/10/2026 đến ngày 01/11/2026]", nửa năm trước và sau tuần này */
export function WeekPicker({ monday, setMonday, className }: WeekProps & { className?: string }) {
  const current = mondayOf();
  const weeks = Array.from({ length: 53 }, (_, i) => addDaysIso(current, (i - 26) * 7));
  if (!weeks.includes(monday)) weeks.push(monday);
  weeks.sort();
  return (
    <>
      <label htmlFor="week-picker" className="sr-only">
        Chọn tuần
      </label>
      <select
        id="week-picker"
        value={monday}
        onChange={(e) => setMonday(() => e.target.value)}
        className={cn(fieldClass, "tabular-nums sm:w-auto", className)}
      >
        {weeks.map((m) => (
          <option key={m} value={m}>
            Tuần {weekNumber(m)} [từ ngày {vnDate(m)} đến ngày {vnDate(addDaysIso(m, 6))}]
            {m === current ? " · Tuần này" : ""}
          </option>
        ))}
      </select>
    </>
  );
}

function TimeColumn({
  slots,
  className,
  hidden,
}: {
  slots: number[];
  className?: string;
  hidden?: boolean;
}) {
  return (
    <div className={cn("border-border bg-surface-2", className)} aria-hidden={hidden}>
      {slots.map((m) => (
        <div
          key={m}
          style={{ height: SLOT }}
          className={cn(
            "flex items-start justify-center border-b border-border pt-1.5 text-xs tabular-nums",
            m % 60 === 0 ? "font-bold text-primary" : "text-muted-foreground",
          )}
        >
          {toHHMM(m)}
        </div>
      ))}
    </div>
  );
}

function Shade({ top, bottom, label }: { top: number; bottom: number; label?: string }) {
  if (bottom <= top) return null;
  return (
    <div
      className="absolute inset-x-0 flex items-start justify-center bg-secondary/70 pt-2 text-xs text-muted-foreground"
      style={{ top, height: bottom - top }}
    >
      {label}
    </div>
  );
}

/* ======================= Bảng phân ca tuần của tất cả bác sĩ ======================= */

const apptMinutes = (a: TimetableAppt) =>
  toMin(a.end_at.slice(11, 16)) - toMin(a.start_at.slice(11, 16));

/**
 * Tổng quan lịch cả tuần: mỗi hàng một bác sĩ, mỗi cột một ngày. Ô ghi giờ làm, buổi nghỉ đã duyệt,
 * số lịch hẹn và thanh mức kín lịch (phút đã đặt / phút làm). Bấm ô để mở thời khoá biểu của bác sĩ đó.
 */
// Hai buổi làm việc trong ngày, cùng mốc với đăng ký nghỉ (backend SESSION_RANGES: sáng tới 13:00, chiều từ 13:00)
const DAY_SESSIONS = [
  { key: "MORNING", label: "Sáng", from: SESSION_START["MORNING"]!, to: SESSION_END["MORNING"]! },
  { key: "AFTERNOON", label: "Chiều", from: SESSION_START["AFTERNOON"]!, to: 17 * 60 },
] as const;

export function DoctorRoster({
  monday,
  setMonday,
  doctors,
  appointments,
  loading,
  onPick,
  weekdays = WEEKDAYS,
}: WeekProps & {
  doctors: DoctorWeekSchedule[];
  appointments: TimetableAppt[];
  loading?: boolean;
  onPick: (doctorId: number) => void;
  /** Các thứ hiện thành cột (1 = thứ Hai … 7 = Chủ nhật); mặc định cả tuần */
  weekdays?: readonly number[];
}) {
  const today = todayVN();
  const days = weekdays.map((wd) => ({ wd, date: addDaysIso(monday, wd - 1) }));
  const active = appointments.filter((a) => a.status !== "CANCELLED");
  const at = (doctorId: number, date: string) =>
    active.filter((a) => a.doctor_id === doctorId && a.start_at.slice(0, 10) === date);

  return (
    <Panel bodyClassName="p-0 md:p-0">
      {/* Chú thích màu đặt trên đầu bảng */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border px-4 py-3 text-xs text-muted-foreground md:px-6">
        <span>Thanh dưới ô: mức kín lịch so với giờ làm</span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-primary" /> Dưới 50%
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-warning" /> 50–80%
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-destructive" /> Từ 80%
        </span>
        <span>Bấm vào ô để xem thời khoá biểu của bác sĩ đó.</span>
      </div>
      {/* Bảng cuộn riêng (ngang và dọc), hàng ngày trong tuần ghim trên đầu, cột bác sĩ ghim bên trái */}
      <div className="max-h-[min(640px,calc(100dvh-300px))] overflow-auto overscroll-contain rounded-b-[15px] [scrollbar-width:thin]">
        <div
          className="grid min-w-[1120px]"
          style={{ gridTemplateColumns: `232px repeat(${days.length}, minmax(0, 1fr))` }}
        >
          <div className="sticky left-0 top-0 z-30 flex items-center justify-between gap-1 border-r border-primary-foreground/15 bg-primary px-2">
            <IconButton
              icon={ArrowLeft}
              label="Tuần trước"
              className={headerIcon}
              onClick={() => setMonday((m) => addDaysIso(m, -7))}
            />
            <span className="admin-label text-primary-foreground">Bác sĩ</span>
            <IconButton
              icon={ArrowRight}
              label="Tuần sau"
              className={headerIcon}
              onClick={() => setMonday((m) => addDaysIso(m, 7))}
            />
          </div>
          {days.map((d) => (
            <div
              key={d.wd}
              className={cn(
                "sticky top-0 z-20 flex min-h-16 flex-col items-center justify-center gap-1 border-r border-primary-foreground/15 px-2 py-2 text-sm font-semibold leading-tight text-primary-foreground last:border-r-0",
                d.date === today
                  ? "bg-[color-mix(in_oklab,var(--color-primary)_72%,black)]"
                  : "bg-primary",
              )}
            >
              {WEEKDAY_LABEL[d.wd]}
              <span
                className={cn(
                  "rounded-full px-2 text-xs tabular-nums",
                  d.date === today
                    ? "bg-primary-foreground font-semibold text-primary"
                    : "font-normal text-primary-foreground/75",
                )}
              >
                {d.date === today ? `Hôm nay · ${shortDate(d.date)}` : shortDate(d.date)}
              </span>
            </div>
          ))}

          {doctors.map((doc) => {
            const weekCount = days.reduce((n, d) => n + at(doc.doctorId, d.date).length, 0);
            return (
              <div key={doc.doctorId} className="contents">
                <button
                  type="button"
                  onClick={() => onPick(doc.doctorId)}
                  className={cn(
                    "sticky left-0 z-10 flex cursor-pointer flex-col justify-center gap-0.5 border-b border-r border-border bg-surface-2 px-4 py-3 text-left transition-colors hover:bg-accent",
                    instant,
                    focusRing,
                  )}
                >
                  <span className="line-clamp-2 text-sm font-semibold">{doc.doctorName}</span>
                  <span className="text-xs text-muted-foreground">
                    {weekCount ? `${weekCount} lịch hẹn tuần này` : "Chưa có lịch hẹn"}
                  </span>
                </button>
                {days.map((d) => {
                  const work = doc.schedule.find((s) => s.weekday === d.wd);
                  const leaves = doc.approvedLeaves
                    .filter((l) => l.leave_date.slice(0, 10) === d.date)
                    .map((l) => l.session);
                  const list = at(doc.doctorId, d.date);
                  const workMin = work ? toMin(work.end_time) - toMin(work.start_time) : 0;
                  const load = workMin
                    ? Math.min(
                        100,
                        Math.round((list.reduce((n, a) => n + apptMinutes(a), 0) / workMin) * 100),
                      )
                    : 0;
                  const fullLeave = leaves.length >= 2;
                  const off = !work || fullLeave;
                  return (
                    <button
                      key={d.wd}
                      type="button"
                      onClick={() => onPick(doc.doctorId)}
                      aria-label={`${doc.doctorName}, ${WEEKDAY_LABEL[d.wd]} ${shortDate(d.date)}: ${
                        off
                          ? "nghỉ"
                          : `${work!.start_time.slice(0, 5)} đến ${work!.end_time.slice(0, 5)}, ${list.length} lịch hẹn`
                      }`}
                      className={cn(
                        "flex min-h-24 cursor-pointer flex-col items-start gap-1.5 border-b border-r border-border p-3 text-left text-xs transition-colors last:border-r-0 hover:bg-accent/60",
                        instant,
                        focusRing,
                        off
                          ? "bg-secondary/70"
                          : d.date === today
                            ? "bg-primary/[0.04]"
                            : "bg-card",
                      )}
                    >
                      {/* Hai buổi: sáng 08:00 – 13:00, chiều 13:00 – 17:00 (cùng mốc với đăng ký nghỉ theo buổi) */}
                      {DAY_SESSIONS.map(({ key, label, from, to }) => {
                        const ws = work ? Math.max(toMin(work.start_time), from) : 0;
                        const we = work ? Math.min(toMin(work.end_time), to) : 0;
                        const works = work && we > ws;
                        const onLeave = leaves.includes(key);
                        const count = list.filter((a) => {
                          const m = toMin(a.start_at.slice(11, 16));
                          return m >= from && m < to;
                        }).length;
                        return (
                          <span
                            key={key}
                            className={cn(
                              "flex w-full flex-col rounded-lg border px-2 py-1.5",
                              onLeave
                                ? "border-destructive/50 bg-destructive/10 text-destructive"
                                : works
                                  ? "border-border bg-card"
                                  : "border-transparent bg-secondary/70 text-muted-foreground",
                            )}
                          >
                            <span className="admin-label opacity-80">{label}</span>
                            {onLeave ? (
                              <span className="font-semibold">
                                Nghỉ
                                {works && (
                                  <span className="ml-1 font-normal tabular-nums line-through">
                                    {toHHMM(ws)} – {toHHMM(we)}
                                  </span>
                                )}
                              </span>
                            ) : works ? (
                              <span className="font-semibold tabular-nums">
                                {toHHMM(ws)} – {toHHMM(we)}
                                {count > 0 && (
                                  <span className="ml-1 font-normal text-primary">
                                    · {count} lịch
                                  </span>
                                )}
                              </span>
                            ) : (
                              <span className="font-semibold">Không làm</span>
                            )}
                          </span>
                        );
                      })}
                      {list.length > 0 && (
                        <>
                          <span className="font-semibold text-primary">
                            Cả ngày: {list.length} lịch hẹn
                          </span>
                          {workMin > 0 && (
                            <span
                              className="mt-auto h-1.5 w-full overflow-hidden rounded-full bg-secondary"
                              title={`Kín ${load}% giờ làm`}
                            >
                              <span
                                className={cn(
                                  "block h-full rounded-full",
                                  load >= 80
                                    ? "bg-destructive"
                                    : load >= 50
                                      ? "bg-warning"
                                      : "bg-primary",
                                )}
                                style={{ width: `${Math.max(load, 6)}%` }}
                              />
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}

          {/* Hàng tổng: số lịch hẹn mỗi ngày của cả phòng khám */}
          <div className="sticky left-0 z-10 flex items-center border-r border-border bg-surface-2 px-4 py-3 text-sm font-bold">
            Cả phòng khám
          </div>
          {days.map((d) => {
            const n = active.filter((a) => a.start_at.slice(0, 10) === d.date).length;
            return (
              <div
                key={d.wd}
                className="flex items-center border-r border-border bg-surface-2 px-3 py-3 text-sm font-bold tabular-nums last:border-r-0"
              >
                {n ? `${n} lịch hẹn` : "—"}
              </div>
            );
          })}
        </div>
      </div>
      {loading && <LoadingBlock />}
    </Panel>
  );
}

/* ======================= Lịch tháng ======================= */

/** "2026-10-01" → khoảng ngày của lưới tháng (từ Thứ 2 đầu tiên tới Chủ nhật cuối cùng) */
export function monthRange(monthStart: string) {
  const [y = 1970, m = 1] = monthStart.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const from = mondayOf(monthStart);
  const to = addDaysIso(mondayOf(`${monthStart.slice(0, 8)}${String(last).padStart(2, "0")}`), 6);
  return { from, to };
}

/** Cộng/trừ tháng, trả về ngày mùng 1 dạng YYYY-MM-01 */
export function addMonths(monthStart: string, n: number) {
  const [y = 1970, m = 1] = monthStart.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

const MAX_PER_DAY = 3;

/**
 * Lịch tháng: mỗi ô một ngày, liệt kê lịch hẹn theo giờ. Bấm lịch hẹn để xem chi tiết;
 * bấm ngày hoặc "+N lịch hẹn" để mở tuần đó ở dạng thời khoá biểu.
 */
export function MonthCalendar({
  month,
  setMonth,
  appointments,
  loading,
  onOpen,
  onPickDay,
}: {
  /** Ngày mùng 1 của tháng, YYYY-MM-01 */
  month: string;
  setMonth: (fn: (m: string) => string) => void;
  appointments: TimetableAppt[];
  loading?: boolean;
  onOpen: (id: number) => void;
  onPickDay: (date: string) => void;
}) {
  const today = todayVN();
  const { from, to } = monthRange(month);
  const days: string[] = [];
  for (let d = from; d <= to; d = addDaysIso(d, 1)) days.push(d);
  const byDay = new Map<string, TimetableAppt[]>();
  for (const a of [...appointments].sort((x, y) => x.start_at.localeCompare(y.start_at))) {
    const key = a.start_at.slice(0, 10);
    byDay.set(key, [...(byDay.get(key) ?? []), a]);
  }

  return (
    <Panel bodyClassName="p-0 md:p-0">
      <div className="flex items-center justify-between gap-2 border-b border-border px-2 py-2">
        <IconButton
          icon={ArrowLeft}
          label="Tháng trước"
          onClick={() => setMonth((m) => addMonths(m, -1))}
        />
        <p className="font-display text-lg font-bold tracking-[-0.02em]">
          Tháng {Number(month.slice(5, 7))}/{month.slice(0, 4)}
        </p>
        <IconButton
          icon={ArrowRight}
          label="Tháng sau"
          onClick={() => setMonth((m) => addMonths(m, 1))}
        />
      </div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[840px] grid-cols-7">
          {WEEKDAYS.map((wd) => (
            <div
              key={wd}
              className="border-b border-r border-border bg-secondary/60 px-2 py-2 text-center text-xs font-semibold text-muted-foreground last:border-r-0"
            >
              {WEEKDAY_LABEL[wd]}
            </div>
          ))}
          {days.map((date, i) => {
            const list = byDay.get(date) ?? [];
            const inMonth = date.slice(0, 7) === month.slice(0, 7);
            const extra = list.length - MAX_PER_DAY;
            return (
              <div
                key={date}
                className={cn(
                  "min-h-32 border-b border-border p-2",
                  (i + 1) % 7 !== 0 && "border-r",
                  date === today ? "bg-accent/40" : inMonth ? "bg-card" : "bg-secondary/40",
                )}
              >
                <button
                  type="button"
                  onClick={() => onPickDay(date)}
                  aria-label={`Xem tuần có ngày ${shortDate(date)}`}
                  className={cn(
                    "-m-1 grid size-11 cursor-pointer place-items-center rounded-lg text-sm font-semibold tabular-nums transition-colors hover:bg-secondary",
                    instant,
                    focusRing,
                    date === today
                      ? "text-primary"
                      : inMonth
                        ? "text-foreground"
                        : "text-muted-foreground",
                  )}
                >
                  {Number(date.slice(8, 10))}
                </button>
                <ul className="mt-1 space-y-1">
                  {list.slice(0, MAX_PER_DAY).map((a) => (
                    <li key={a.id}>
                      <button
                        type="button"
                        onClick={() => onOpen(a.id)}
                        className={cn(
                          "flex min-h-11 w-full cursor-pointer items-center gap-1 truncate rounded-md border-l-[3px] px-2 text-left text-xs transition-[filter] hover:brightness-95",
                          instant,
                          focusRing,
                          apptTone(a),
                        )}
                      >
                        <span className="font-semibold tabular-nums">
                          {a.start_at.slice(11, 16)}
                        </span>
                        <span className="truncate">
                          {a.pet_name} · {a.doctor_name}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                {extra > 0 && (
                  <button
                    type="button"
                    onClick={() => onPickDay(date)}
                    className={cn(
                      "mt-1 min-h-11 cursor-pointer rounded-md px-2 text-xs font-semibold text-primary hover:bg-accent",
                      instant,
                      focusRing,
                    )}
                  >
                    +{extra} lịch hẹn
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {loading && <LoadingBlock />}
    </Panel>
  );
}
