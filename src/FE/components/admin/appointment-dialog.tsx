import { useState } from "react";
import { toast } from "sonner";
import { Check, LogIn, Wallet, XCircle } from "lucide-react";
import { errorMessage } from "@/FE/lib/errors";
import type { Appointment, AppointmentStatus } from "@/FE/types";
import { APPT_STATUS, PAY_METHOD, PAY_STATUS, formatApiDateTime, formatVND } from "@/FE/lib/format";
import {
  useAppointmentDetail,
  useCheckInMutation,
  useUpdateAppointmentStatusMutation,
} from "@/FE/hooks/queries/use-admin";
import { cn } from "@/FE/lib/utils";
import {
  APPOINTMENT_TONE,
  AdminButton,
  AdminDialog,
  ErrorBlock,
  Field,
  InfoRow,
  LoadingBlock,
  PAYMENT_TONE,
  StatusPill,
  fieldClass,
  focusRing,
  trClass,
  rowProps,
} from "@/FE/components/admin/admin-ui";
import { CounterPaymentDialog } from "@/FE/components/admin/counter-payment";

/* Hộp thoại chi tiết lịch hẹn: dùng ở trang Lịch hẹn và trang Thanh toán */

const EDITABLE_STATUS: AppointmentStatus[] = ["BOOKED", "CHECKED_IN", "IN_PROGRESS"];

export function AppointmentDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const { data: appt, isLoading, isError, refetch } = useAppointmentDetail(id);
  const statusMutation = useUpdateAppointmentStatusMutation();
  const checkInMutation = useCheckInMutation();
  const busy = statusMutation.isPending || checkInMutation.isPending;
  const [cancelling, setCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [paying, setPaying] = useState(false);

  // Hook ghi tự làm mới chi tiết và danh sách lịch hẹn khi thành công
  const run = async (action: () => Promise<unknown>, success: string) => {
    try {
      await action();
      toast.success(success);
      return true;
    } catch (e) {
      toast.error(errorMessage(e));
      return false;
    }
  };

  const setStatus = (status: AppointmentStatus) =>
    run(() => statusMutation.mutateAsync({ id, status }), "Đã cập nhật trạng thái");

  const cancel = async () => {
    if (!cancelReason.trim()) {
      toast.error("Bạn nhập lý do huỷ lịch.");
      return;
    }
    const ok = await run(
      () =>
        statusMutation.mutateAsync({
          id,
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

          {/* Lịch đã hủy: lý do hủy đặt ngay dưới trạng thái cho dễ thấy
              (khách hủy thì backend lưu "Khách hủy: <lý do>", hệ thống tự hủy thì ghi rõ nguyên nhân) */}
          {appt.status === "CANCELLED" && (
            <p className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
              <span className="font-semibold">Lý do hủy: </span>
              {appt.cancel_reason || "Không ghi lý do"}
            </p>
          )}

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
                    onClick={() => void run(() => checkInMutation.mutateAsync(id), "Đã check-in")}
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

          {paying && <CounterPaymentDialog appt={appt} onClose={() => setPaying(false)} />}
        </div>
      )}
    </AdminDialog>
  );
}

/**
 * Bảng lịch hẹn thu gọn đặt trong hộp thoại (chi tiết khách hàng): khung riêng, cuộn bên trong,
 * hàng tên cột ghim trên đầu. Bấm dòng để mở chi tiết lịch hẹn.
 */
export function AppointmentMiniTable({ appts }: { appts: Appointment[] }) {
  const [openId, setOpenId] = useState<number | null>(null);
  const th =
    "admin-label sticky top-0 z-10 whitespace-nowrap bg-primary px-3 py-2.5 text-left font-bold text-primary-foreground first:pl-4 last:pr-4";
  const td = "border-b border-border px-3 py-2 align-middle first:pl-4 last:pr-4";
  return (
    <>
      <div className="mt-2 max-h-80 overflow-auto overscroll-contain rounded-xl border border-border [scrollbar-width:thin]">
        <table className="w-full min-w-[560px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className={cn(th, "w-12 text-center")}>STT</th>
              <th className={th}>Mã</th>
              <th className={th}>Thời gian</th>
              <th className={th}>Bé cưng</th>
              <th className={th}>Bác sĩ</th>
              <th className={cn(th, "text-right")}>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {appts.map((a, i) => (
              <tr
                key={a.id}
                {...rowProps(() => setOpenId(a.id))}
                className={cn(trClass, "cursor-pointer")}
              >
                <td className={cn(td, "w-12 text-center tabular-nums text-muted-foreground")}>
                  {i + 1}
                </td>
                <td className={cn(td, "font-mono text-xs text-muted-foreground")}>
                  <button
                    type="button"
                    onClick={() => setOpenId(a.id)}
                    aria-label={`Xem chi tiết lịch hẹn #${a.id}`}
                    className={cn("rounded", focusRing)}
                  >
                    #{a.id}
                  </button>
                </td>
                <td className={cn(td, "whitespace-nowrap tabular-nums")}>
                  {formatApiDateTime(a.start_at)}
                </td>
                <td className={cn(td, "font-semibold")}>{a.pet_name}</td>
                <td className={cn(td, "text-muted-foreground")}>{a.doctor_name}</td>
                <td className={cn(td, "text-right")}>
                  <StatusPill tone={APPOINTMENT_TONE[a.status] ?? "neutral"}>
                    {APPT_STATUS[a.status] ?? a.status}
                  </StatusPill>
                  {/* Lịch đã hủy: hiện kèm lý do (rút gọn, rê chuột xem đủ) */}
                  {a.status === "CANCELLED" && a.cancel_reason && (
                    <p
                      title={a.cancel_reason}
                      className="ml-auto mt-1 max-w-[220px] truncate text-xs text-destructive"
                    >
                      {a.cancel_reason}
                    </p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {openId !== null && <AppointmentDialog id={openId} onClose={() => setOpenId(null)} />}
    </>
  );
}
