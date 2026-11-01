import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, CalendarClock, CalendarRange, Check, CheckCheck, Save } from "lucide-react";
import { api, errorMessage } from "@/FE/lib/api";
import type {
  Appointment,
  AppointmentDetail,
  AppointmentStatus,
  ApprovedLeave,
  LeaveSession,
  LeaveStatus,
  WorkDay,
} from "@/FE/lib/api-types";
import {
  APPT_STATUS,
  LEAVE_SESSION,
  LEAVE_SESSION_HOURS,
  LEAVE_STATE,
  PAY_METHOD,
  PAY_STATUS,
  formatApiDateTime,
  formatVND,
} from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  AdminDialog,
  EmptyState,
  ErrorBlock,
  Field,
  FilterChips,
  InfoRow,
  LoadingBlock,
  Panel,
  StatusPill,
  fieldClass,
  quick,
  type Tone,
} from "@/FE/components/admin/admin-ui";
import {
  APPT_TONE,
  WeekGrid,
  WeekPicker,
  addDaysIso,
  fullDate,
  thisMonday,
} from "@/FE/components/staff/staff-shared";
import { AppointmentTable } from "@/FE/components/staff/nurse-panels";

/* ======================= Lịch làm việc + đăng ký nghỉ ======================= */

type MyLeave = {
  id: number;
  leave_date: string;
  session: LeaveSession;
  reason: string;
  status: LeaveStatus;
  reject_reason?: string | null;
};

type MySchedule = {
  weekStart: string;
  doctors?: { schedule?: WorkDay[]; approvedLeaves?: ApprovedLeave[] }[];
  schedule?: WorkDay[];
  approvedLeaves?: ApprovedLeave[];
  requests?: MyLeave[];
};

const LEAVE_TONE: Record<LeaveStatus, Tone> = {
  PENDING: "warn",
  APPROVED: "accent",
  REJECTED: "danger",
};

export function MySchedulePanel() {
  const qc = useQueryClient();
  const [weekStart, setWeekStart] = useState(thisMonday);
  const query = useQuery({
    queryKey: ["doctor", "schedule", weekStart],
    queryFn: () => api.get<MySchedule>("/doctor/schedule", { weekStart }),
  });
  const data = query.data;
  const me = data?.doctors?.[0];

  // Chỉ đăng ký nghỉ từ tuần sau trở đi
  const nextMonday = addDaysIso(thisMonday(), 7);
  const [form, setForm] = useState({
    leaveDate: nextMonday,
    session: "MORNING" as LeaveSession,
    reason: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.leaveDate || form.leaveDate < nextMonday)
      return setError(`Bạn chỉ đăng ký nghỉ từ tuần sau (từ ${fullDate(nextMonday)}).`);
    const dow = new Date(`${form.leaveDate}T00:00:00Z`).getUTCDay();
    if (dow === 0) return setError("Chủ nhật phòng khám nghỉ sẵn, bạn chọn ngày khác.");
    if (!form.reason.trim()) return setError("Bạn ghi lý do nghỉ.");
    setError("");
    setSaving(true);
    try {
      const res = await api.post<{ hasAppointments?: boolean } | null>("/doctor/leaves", {
        ...form,
        reason: form.reason.trim(),
      });
      if (res?.hasAppointments) {
        toast.warning("Đã gửi yêu cầu. Buổi này đã có lịch hẹn của khách, Admin sẽ cân nhắc.");
      } else {
        toast.success("Đã gửi yêu cầu nghỉ, chờ Admin duyệt.");
      }
      setForm({ ...form, reason: "" });
      void qc.invalidateQueries({ queryKey: ["doctor", "schedule"] });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const requests = data?.requests ?? [];

  return (
    <div className="space-y-6">
      <Panel title="Lịch làm việc của tôi" bodyClassName="space-y-4 p-0 md:p-0">
        <div className="px-4 pt-4 md:px-6">
          <WeekPicker value={weekStart} onChange={setWeekStart} />
        </div>
        {query.isLoading ? (
          <LoadingBlock />
        ) : query.isError || !data ? (
          <ErrorBlock onRetry={() => void query.refetch()} />
        ) : (
          <WeekGrid
            weekStart={data.weekStart}
            rows={[
              {
                key: "me",
                schedule: me?.schedule ?? data.schedule ?? [],
                approvedLeaves: me?.approvedLeaves ?? data.approvedLeaves ?? [],
              },
            ]}
          />
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title="Đăng ký nghỉ">
          <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Ngày nghỉ" htmlFor="leave-date">
                <input
                  id="leave-date"
                  type="date"
                  min={nextMonday}
                  value={form.leaveDate}
                  onChange={(e) => setForm({ ...form, leaveDate: e.target.value })}
                  className={fieldClass}
                />
              </Field>
              <Field label="Buổi" htmlFor="leave-session">
                <select
                  id="leave-session"
                  value={form.session}
                  onChange={(e) => setForm({ ...form, session: e.target.value as LeaveSession })}
                  className={fieldClass}
                >
                  <option value="MORNING">{LEAVE_SESSION_HOURS["MORNING"]}</option>
                  <option value="AFTERNOON">{LEAVE_SESSION_HOURS["AFTERNOON"]}</option>
                </select>
              </Field>
            </div>
            <Field label="Lý do" htmlFor="leave-reason">
              <textarea
                id="leave-reason"
                rows={3}
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                className={cn(fieldClass, "py-2")}
              />
            </Field>
            {error && (
              <p role="alert" className="text-sm font-semibold text-destructive">
                {error}
              </p>
            )}
            <AdminButton type="submit" loading={saving}>
              Gửi yêu cầu nghỉ
            </AdminButton>
          </form>
        </Panel>

        <Panel title="Yêu cầu nghỉ của tôi" bodyClassName="p-0 md:p-0">
          {requests.length === 0 ? (
            <EmptyState icon={CalendarRange} title="Bạn chưa gửi yêu cầu nghỉ nào" />
          ) : (
            <ul className="divide-y divide-border">
              {requests.slice(0, 8).map((r) => (
                <li key={r.id} className="px-4 py-4 md:px-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">
                      {fullDate(r.leave_date.slice(0, 10))} ·{" "}
                      {LEAVE_SESSION[r.session] ?? r.session}
                    </p>
                    <StatusPill tone={LEAVE_TONE[r.status] ?? "neutral"}>
                      {LEAVE_STATE[r.status] ?? r.status}
                    </StatusPill>
                  </div>
                  {r.reason && <p className="mt-2 text-sm text-muted-foreground">{r.reason}</p>}
                  {r.reject_reason && (
                    <p className="mt-2 text-sm text-destructive">
                      Lý do từ chối: {r.reject_reason}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

/* ======================= Lịch hẹn được giao ======================= */

type StatusFilter = AppointmentStatus | "";

export function MyAppointmentsPanel() {
  const [status, setStatus] = useState<StatusFilter>("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);

  const query = useQuery({
    queryKey: ["doctor", "appointments", { status, from, to }],
    queryFn: () => api.get<Appointment[]>("/doctor/appointments", { status, from, to }),
  });
  const rows = query.data ?? [];

  return (
    <div className="space-y-6">
      <Panel bodyClassName="space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          <Field label="Từ ngày" htmlFor="doc-from">
            <input
              id="doc-from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className={cn(fieldClass, "w-44")}
            />
          </Field>
          <Field label="Đến ngày" htmlFor="doc-to">
            <input
              id="doc-to"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className={cn(fieldClass, "w-44")}
            />
          </Field>
        </div>
        <FilterChips
          label="Trạng thái lịch hẹn"
          value={status}
          onChange={setStatus}
          options={[
            { value: "" as StatusFilter, label: "Tất cả" },
            ...(Object.keys(APPT_STATUS) as AppointmentStatus[]).map((k) => ({
              value: k as StatusFilter,
              label: APPT_STATUS[k] ?? k,
            })),
          ]}
        />
      </Panel>
      <Panel bodyClassName="p-0 md:p-0">
        {query.isLoading ? (
          <LoadingBlock />
        ) : query.isError ? (
          <ErrorBlock onRetry={() => void query.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState icon={CalendarClock} title="Chưa có lịch hẹn nào được giao" />
        ) : (
          <AppointmentTable rows={rows} onOpen={setOpenId} showCustomer />
        )}
      </Panel>
      {openId !== null && (
        <ExamDialog
          id={openId}
          onClose={() => setOpenId(null)}
          onChanged={() => void query.refetch()}
        />
      )}
    </div>
  );
}

const useDoctorAppointment = (id: number) =>
  useQuery({
    queryKey: ["doctor", "appointment", id],
    queryFn: () => api.get<AppointmentDetail>(`/doctor/appointments/${id}`),
  });

function ExamDialog({
  id,
  onClose,
  onChanged,
}: {
  id: number;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { data: a } = useDoctorAppointment(id);
  return (
    <AdminDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={a ? `Khám cho bé ${a.pet_name}` : `Lịch hẹn #${id}`}
      description={a ? `${formatApiDateTime(a.start_at)} · ${a.total_duration} phút` : undefined}
      wide
    >
      <ExamForm id={id} onChanged={onChanged} />
    </AdminDialog>
  );
}

/** Khám: tích từng dịch vụ đã xong, ghi chú khám nằm dưới danh sách dịch vụ và trước nút hoàn thành */
export function ExamForm({ id, onChanged }: { id: number; onChanged?: () => void }) {
  const qc = useQueryClient();
  const detail = useDoctorAppointment(id);
  const a = detail.data;
  const [form, setForm] = useState({ notes: "", healthStatus: "", weightKg: "" });
  const [done, setDone] = useState<number[]>([]);
  const [saving, setSaving] = useState<"" | "save" | "complete">("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!a) return;
    setForm({
      notes: a.record?.notes ?? "",
      healthStatus: a.record?.health_status ?? "",
      weightKg: a.record?.weight_kg ?? "",
    });
    setDone(a.services.filter((s) => s.is_done).map((s) => s.id));
  }, [a]);

  const locked = !a || a.status === "COMPLETED" || a.status === "CANCELLED";
  const allDone = !!a && a.services.length > 0 && done.length === a.services.length;

  const toggle = (sid: number) =>
    setDone((prev) => (prev.includes(sid) ? prev.filter((x) => x !== sid) : [...prev, sid]));

  const save = async (complete: boolean) => {
    if (!form.notes.trim()) return setError("Bạn ghi chú kết quả khám trước khi lưu.");
    if (complete && !allDone)
      return setError("Bạn tích xong mọi dịch vụ rồi mới hoàn thành lịch hẹn.");
    const weight = form.weightKg.trim() ? Number(form.weightKg) : undefined;
    if (weight !== undefined && (!Number.isFinite(weight) || weight <= 0))
      return setError("Cân nặng phải là số lớn hơn 0.");
    setError("");
    setSaving(complete ? "complete" : "save");
    try {
      const updated = await api.put<AppointmentDetail>(`/doctor/appointments/${id}/record`, {
        notes: form.notes.trim(),
        ...(form.healthStatus.trim() ? { healthStatus: form.healthStatus.trim() } : {}),
        ...(weight !== undefined ? { weightKg: weight } : {}),
        doneServiceIds: done,
        complete,
      });
      if (updated) qc.setQueryData(["doctor", "appointment", id], { ...a, ...updated });
      void qc.invalidateQueries({ queryKey: ["doctor", "appointments"] });
      onChanged?.();
      toast.success(
        complete ? "Lịch hẹn đã hoàn thành, khách sẽ nhận email." : "Đã lưu hồ sơ khám",
      );
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving("");
    }
  };

  return (
    <>
      {detail.isLoading ? (
        <LoadingBlock />
      ) : detail.isError || !a ? (
        <ErrorBlock onRetry={() => void detail.refetch()} />
      ) : (
        <div className="space-y-6">
          <dl>
            <InfoRow label="Trạng thái">
              <StatusPill tone={APPT_TONE[a.status] ?? "neutral"}>
                {APPT_STATUS[a.status] ?? a.status}
              </StatusPill>
            </InfoRow>
            <InfoRow label="Bé cưng">
              {a.pet_name} · {a.pet_species}
            </InfoRow>
            <InfoRow label="Chủ nuôi">
              {a.customer_name ?? "—"}
              {a.customer_phone ? ` · ${a.customer_phone}` : ""}
            </InfoRow>
            <InfoRow label="Thanh toán">
              {PAY_METHOD[a.payment_method] ?? a.payment_method} ·{" "}
              {PAY_STATUS[a.payment_status] ?? a.payment_status}
            </InfoRow>
            <InfoRow label="Tổng tiền">{formatVND(a.total_amount)}</InfoRow>
          </dl>
          {a.note && (
            <p className="rounded-xl bg-secondary p-4 text-sm">
              <span className="font-semibold">Ghi chú của khách: </span>
              {a.note}
            </p>
          )}

          <fieldset>
            <legend className="admin-label text-muted-foreground">Dịch vụ đã thực hiện xong</legend>
            <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
              {a.services.map((s) => {
                const checked = done.includes(s.id);
                return (
                  <li key={s.id}>
                    <label
                      className={cn(
                        "flex min-h-11 items-center gap-4 px-4 py-2 transition-colors",
                        quick,
                        locked ? "cursor-default" : "cursor-pointer hover:bg-accent/50",
                      )}
                    >
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        checked={checked}
                        disabled={locked}
                        onChange={() => toggle(s.id)}
                      />
                      <span
                        aria-hidden
                        className={cn(
                          "grid size-6 shrink-0 place-items-center rounded-md border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2",
                          quick,
                          checked
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-card",
                        )}
                      >
                        {checked && <Check className="size-4" />}
                      </span>
                      <span
                        className={cn(
                          "flex-1 text-sm",
                          checked && "text-muted-foreground line-through",
                        )}
                      >
                        {s.service_name}
                      </span>
                      <span className="text-sm tabular-nums text-muted-foreground">
                        {s.duration_minutes} phút
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>

          <Field label="Ghi chú khám chữa bệnh" htmlFor="exam-notes">
            <textarea
              id="exam-notes"
              rows={5}
              disabled={locked}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={cn(fieldClass, "py-2 leading-[1.65]")}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tình trạng sức khoẻ" htmlFor="exam-health">
              <input
                id="exam-health"
                disabled={locked}
                value={form.healthStatus}
                onChange={(e) => setForm({ ...form, healthStatus: e.target.value })}
                className={fieldClass}
              />
            </Field>
            <Field label="Cân nặng lần khám (kg)" htmlFor="exam-weight">
              <input
                id="exam-weight"
                type="number"
                inputMode="decimal"
                step="0.1"
                min={0}
                disabled={locked}
                value={form.weightKg}
                onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                className={fieldClass}
              />
            </Field>
          </div>

          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 text-sm font-semibold text-destructive"
            >
              <AlertTriangle className="mt-1 size-4 shrink-0" aria-hidden />
              {error}
            </p>
          )}

          {locked ? (
            <p className="text-sm text-muted-foreground">
              {a.status === "COMPLETED" ? "Lịch hẹn đã hoàn thành." : "Lịch hẹn đã huỷ."}
            </p>
          ) : (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <AdminButton
                variant="secondary"
                icon={Save}
                loading={saving === "save"}
                disabled={!!saving}
                onClick={() => void save(false)}
              >
                Lưu hồ sơ
              </AdminButton>
              <AdminButton
                icon={CheckCheck}
                loading={saving === "complete"}
                disabled={!!saving || !allDone}
                onClick={() => void save(true)}
              >
                Hoàn thành lịch hẹn
              </AdminButton>
            </div>
          )}
          {!locked && !allDone && (
            <p className="text-right text-xs text-muted-foreground">
              Tích xong mọi dịch vụ để bật nút Hoàn thành.
            </p>
          )}
        </div>
      )}
    </>
  );
}
