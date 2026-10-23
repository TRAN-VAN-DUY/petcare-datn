import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { CalendarClock, CalendarSearch, Check, LogIn, Wallet, XCircle } from "lucide-react";
import { api, errorMessage } from "@/FE/lib/api";
import type { AppointmentStatus } from "@/FE/lib/api-types";
import { APPT_STATUS, PAY_METHOD, PAY_STATUS, formatApiDateTime, formatVND } from "@/FE/lib/format";
import {
  useAdminAppointments,
  useAdminRefresh,
  useAppointmentDetail,
  useDebounced,
  usePublicDoctors,
} from "@/FE/lib/admin-api";
import { cn } from "@/FE/lib/utils";
import {
  APPOINTMENT_TONE,
  AdminButton,
  AdminDialog,
  DataTable,
  EmptyState,
  ErrorBlock,
  Field,
  FilterChips,
  InfoRow,
  LoadingBlock,
  PAYMENT_TONE,
  PageHeader,
  Panel,
  SearchBox,
  StatusPill,
  fieldClass,
  tdClass,
  thClass,
  trClass,
} from "@/FE/components/admin/admin-ui";
import { CounterPaymentDialog } from "@/FE/components/admin/counter-payment";

export const Route = createFileRoute("/admin/lich-hen")({
  component: AppointmentsPage,
});

type StatusFilter = "all" | AppointmentStatus;

function AppointmentsPage() {
  const [status, setStatus] = useState<StatusFilter>("all");
  const [keyword, setKeyword] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [doctorId, setDoctorId] = useState<number | "">("");
  const [openId, setOpenId] = useState<number | null>(null);

  const debouncedKeyword = useDebounced(keyword);
  const { data: doctors } = usePublicDoctors();
  // Lọc trạng thái ở máy khách để đếm được số lịch của từng trạng thái
  const { data, isLoading, isError, refetch } = useAdminAppointments({
    keyword: debouncedKeyword,
    from,
    to,
    doctorId,
  });

  const list = data ?? [];
  const rows = list.filter((a) => status === "all" || a.status === status);
  const filtered = !!(keyword || from || to || doctorId);

  const chips = [
    { value: "all" as StatusFilter, label: "Tất cả", count: list.length },
    ...(Object.keys(APPT_STATUS) as AppointmentStatus[]).map((value) => ({
      value: value as StatusFilter,
      label: APPT_STATUS[value] ?? value,
      count: list.filter((a) => a.status === value).length,
    })),
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Vận hành"
        title="Lịch hẹn"
        description="Tra cứu, check-in, cập nhật trạng thái hoặc huỷ lịch hẹn. Huỷ lịch sẽ giải phóng khung giờ của bác sĩ."
      />

      <Panel bodyClassName="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <span className="block text-sm font-semibold">Tìm kiếm</span>
            <SearchBox
              value={keyword}
              onChange={setKeyword}
              label="Tìm lịch hẹn"
              placeholder="Tên khách, tên bé"
            />
          </div>
          <Field label="Bác sĩ" htmlFor="appt-doctor">
            <select
              id="appt-doctor"
              className={fieldClass}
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
          </Field>
          <Field label="Từ ngày" htmlFor="appt-from">
            <input
              id="appt-from"
              type="date"
              className={fieldClass}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </Field>
          <Field label="Đến ngày" htmlFor="appt-to">
            <input
              id="appt-to"
              type="date"
              className={fieldClass}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </Field>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <FilterChips
            label="Lọc theo trạng thái"
            value={status}
            onChange={setStatus}
            options={chips}
          />
          {filtered && (
            <AdminButton
              variant="ghost"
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
      </Panel>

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
            description={
              filtered || status !== "all"
                ? "Bạn thử bỏ bớt điều kiện lọc hoặc đổi từ khoá."
                : "Khi khách đặt lịch trên website, lịch hẹn sẽ hiện ở đây."
            }
          />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={900}>
              <thead>
                <tr>
                  <th className={thClass}>Mã · thời gian</th>
                  <th className={thClass}>Bé cưng · chủ nuôi</th>
                  <th className={thClass}>Bác sĩ</th>
                  <th className={thClass}>Trạng thái</th>
                  <th className={thClass}>Thanh toán</th>
                  <th className={cn(thClass, "text-right")}>Tổng tiền</th>
                  <th className={thClass}>
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id} className={trClass}>
                    <td className={cn(tdClass, "whitespace-nowrap tabular-nums")}>
                      <span className="font-mono text-xs text-muted-foreground">#{a.id}</span>
                      <span className="block">{formatApiDateTime(a.start_at)}</span>
                      <span className="block text-xs text-muted-foreground">
                        {a.total_duration} phút
                      </span>
                    </td>
                    <td className={tdClass}>
                      <span className="font-semibold">{a.pet_name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {a.customer_name}
                        {a.customer_phone ? ` · ${a.customer_phone}` : ""}
                      </span>
                    </td>
                    <td className={tdClass}>{a.doctor_name}</td>
                    <td className={tdClass}>
                      <StatusPill tone={APPOINTMENT_TONE[a.status] ?? "neutral"}>
                        {APPT_STATUS[a.status] ?? a.status}
                      </StatusPill>
                    </td>
                    <td className={tdClass}>
                      <StatusPill tone={PAYMENT_TONE[a.payment_status] ?? "neutral"}>
                        {PAY_STATUS[a.payment_status] ?? a.payment_status}
                      </StatusPill>
                    </td>
                    <td className={cn(tdClass, "text-right font-semibold tabular-nums")}>
                      {formatVND(a.total_amount)}
                    </td>
                    <td className={cn(tdClass, "text-right")}>
                      <AdminButton variant="secondary" onClick={() => setOpenId(a.id)}>
                        Chi tiết
                      </AdminButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </div>
        )}
      </Panel>

      {openId !== null && <AppointmentDialog id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}

const EDITABLE_STATUS: AppointmentStatus[] = ["BOOKED", "CHECKED_IN", "IN_PROGRESS"];

function AppointmentDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const refresh = useAdminRefresh();
  const { data: appt, isLoading, isError, refetch } = useAppointmentDetail(id);
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [paying, setPaying] = useState(false);

  const done = () => {
    void refetch();
    refresh("appointments");
  };

  const run = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    try {
      await action();
      toast.success(success);
      done();
      return true;
    } catch (e) {
      toast.error(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const setStatus = (status: AppointmentStatus) =>
    run(() => api.put(`/admin/appointments/${id}/status`, { status }), "Đã cập nhật trạng thái");

  const cancel = async () => {
    if (!cancelReason.trim()) {
      toast.error("Bạn nhập lý do huỷ lịch.");
      return;
    }
    const ok = await run(
      () =>
        api.put(`/admin/appointments/${id}/status`, {
          status: "CANCELLED",
          cancelReason: cancelReason.trim(),
        }),
      "Đã huỷ lịch hẹn",
    );
    if (ok) setCancelling(false);
  };

  const closed = appt?.status === "COMPLETED" || appt?.status === "CANCELLED";

  return (
    <AdminDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={appt ? `Lịch hẹn #${appt.id} · bé ${appt.pet_name}` : "Chi tiết lịch hẹn"}
      description={
        appt ? `${formatApiDateTime(appt.start_at)} · ${appt.total_duration} phút` : undefined
      }
      wide
    >
      {isLoading ? (
        <LoadingBlock />
      ) : isError || !appt ? (
        <ErrorBlock onRetry={() => void refetch()} />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <StatusPill tone={APPOINTMENT_TONE[appt.status] ?? "neutral"}>
              {APPT_STATUS[appt.status] ?? appt.status}
            </StatusPill>
            <StatusPill tone={PAYMENT_TONE[appt.payment_status] ?? "neutral"}>
              {PAY_STATUS[appt.payment_status] ?? appt.payment_status}
            </StatusPill>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <dl>
              <InfoRow label="Chủ nuôi">{appt.customer_name ?? "—"}</InfoRow>
              <InfoRow label="Email">{appt.customer_email ?? "—"}</InfoRow>
              <InfoRow label="Điện thoại">{appt.customer_phone ?? "—"}</InfoRow>
              <InfoRow label="Bé cưng">
                {appt.pet_name} · {appt.pet_species}
              </InfoRow>
            </dl>
            <dl>
              <InfoRow label="Bác sĩ">{appt.doctor_name}</InfoRow>
              <InfoRow label="Kết thúc">{formatApiDateTime(appt.end_at)}</InfoRow>
              <InfoRow label="Thanh toán">
                {PAY_METHOD[appt.payment_method] ?? appt.payment_method}
              </InfoRow>
              <InfoRow label="Tổng tiền">{formatVND(appt.total_amount)}</InfoRow>
            </dl>
          </div>

          {appt.note && (
            <p className="rounded-xl bg-secondary p-4 text-sm">
              <span className="font-semibold">Ghi chú của khách: </span>
              {appt.note}
            </p>
          )}
          {appt.cancel_reason && (
            <p className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
              <span className="font-semibold">Lý do huỷ: </span>
              {appt.cancel_reason}
            </p>
          )}

          <div>
            <p className="admin-label text-muted-foreground">
              Dịch vụ (bác sĩ đánh dấu khi làm xong)
            </p>
            {appt.services.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                Lịch hẹn này chưa có dịch vụ nào.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
                {appt.services.map((s) => (
                  <li key={s.id} className="flex min-h-11 items-center gap-4 px-4 py-2">
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-md border-2",
                        s.is_done
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input",
                      )}
                    >
                      {!!s.is_done && <Check className="size-4" />}
                    </span>
                    <span
                      className={cn(
                        "flex-1 text-sm",
                        !!s.is_done && "text-muted-foreground line-through",
                      )}
                    >
                      {s.service_name}
                      <span className="sr-only">{s.is_done ? " (đã xong)" : " (chưa xong)"}</span>
                    </span>
                    <span className="text-sm tabular-nums text-muted-foreground">
                      {s.duration_minutes} phút
                    </span>
                    <span className="text-sm font-semibold tabular-nums">{formatVND(s.price)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {appt.record && (
            <div>
              <p className="admin-label text-muted-foreground">Hồ sơ khám</p>
              <div className="mt-2 rounded-xl border border-border p-4 text-sm">
                {appt.record.health_status && (
                  <p>
                    <span className="font-semibold">Tình trạng: </span>
                    {appt.record.health_status}
                  </p>
                )}
                {appt.record.weight_kg && (
                  <p className="mt-2">
                    <span className="font-semibold">Cân nặng: </span>
                    {appt.record.weight_kg} kg
                  </p>
                )}
                <p className="mt-2 whitespace-pre-line">{appt.record.notes}</p>
              </div>
            </div>
          )}

          {!closed && (
            <div className="space-y-4 border-t border-border pt-6">
              <div className="flex flex-wrap items-end gap-4">
                <Field
                  label="Đổi trạng thái"
                  htmlFor="appt-status"
                  className="min-w-[200px] flex-1"
                >
                  <select
                    id="appt-status"
                    className={fieldClass}
                    value={appt.status}
                    disabled={busy}
                    onChange={(e) => void setStatus(e.target.value as AppointmentStatus)}
                  >
                    {EDITABLE_STATUS.map((s) => (
                      <option key={s} value={s}>
                        {APPT_STATUS[s]}
                      </option>
                    ))}
                  </select>
                </Field>
                {appt.status === "BOOKED" && (
                  <AdminButton
                    icon={LogIn}
                    loading={busy}
                    onClick={() =>
                      void run(() => api.post(`/staff/appointments/${id}/check-in`), "Đã check-in")
                    }
                  >
                    Check-in
                  </AdminButton>
                )}
                <AdminButton
                  variant="danger"
                  icon={XCircle}
                  onClick={() => setCancelling((v) => !v)}
                >
                  Huỷ lịch
                </AdminButton>
              </div>

              {cancelling && (
                <div className="space-y-4 rounded-xl border border-destructive/30 p-4">
                  <Field label="Lý do huỷ (bắt buộc)" htmlFor="appt-cancel">
                    <textarea
                      id="appt-cancel"
                      rows={2}
                      className={cn(fieldClass, "py-2")}
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      autoFocus
                    />
                  </Field>
                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <AdminButton variant="secondary" onClick={() => setCancelling(false)}>
                      Giữ lịch
                    </AdminButton>
                    <AdminButton
                      loading={busy}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={() => void cancel()}
                    >
                      Xác nhận huỷ
                    </AdminButton>
                  </div>
                </div>
              )}
            </div>
          )}

          {appt.payment_status === "UNPAID" && appt.status !== "CANCELLED" && (
            <AdminButton
              variant="secondary"
              icon={Wallet}
              className="w-full"
              onClick={() => setPaying(true)}
            >
              Thu tiền tại quầy
            </AdminButton>
          )}

          {paying && (
            <CounterPaymentDialog appt={appt} onClose={() => setPaying(false)} onPaid={done} />
          )}
        </div>
      )}
    </AdminDialog>
  );
}
