import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, ChevronDown, Loader2, QrCode, Star, Stethoscope } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Badge } from "@/FE/components/ui/badge";
import { CancelAppointmentButton, canCancelAppointment } from "@/FE/components/cancel-appointment";
import { http } from "@/FE/services/http-client";
import { errorMessage } from "@/FE/lib/errors";
import type {
  Appointment,
  AppointmentDetail,
  MedicalRecord,
  PaymentQr,
  PaymentStatus,
  Review,
} from "@/FE/types";
import {
  APPT_STATUS,
  PAY_METHOD,
  PAY_STATUS,
  formatApiDate,
  formatApiDateTime,
  formatApiTime,
  formatVND,
  parseApiDate,
} from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";

// Thẻ lịch hẹn mở rộng được: dịch vụ, hồ sơ khám, thanh toán online, đánh giá, hủy lịch.
// Dùng ở trang chi tiết bé cưng (/thu-cung/$petId) và trang Hồ sơ khám bệnh.

// Token "quick" 200ms và "base" 300ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const base = "duration-300 ease-[cubic-bezier(.3,0,.1,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const vnDay = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit" });
const vnMonth = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  month: "2-digit",
});

export function RecordBody({ record }: { record: MedicalRecord }) {
  return (
    <>
      <p className="text-xs font-semibold text-muted-foreground">
        {formatApiDateTime(record.created_at)}
        {record.doctor_name ? ` · ${record.doctor_name}` : ""}
      </p>
      {record.health_status && (
        <p className="mt-2">
          <span className="text-muted-foreground">Tình trạng sức khoẻ: </span>
          {record.health_status}
        </p>
      )}
      {record.weight_kg && (
        <p className="mt-2">
          <span className="text-muted-foreground">Cân nặng khi khám: </span>
          {Number(record.weight_kg)} kg
        </p>
      )}
      <p className="mt-2 whitespace-pre-line">
        <span className="text-muted-foreground">Ghi chú bác sĩ: </span>
        {record.notes || "—"}
      </p>
    </>
  );
}

export function AppointmentCard({
  appt,
  open,
  onToggle,
}: {
  appt: Appointment;
  open: boolean;
  onToggle: () => void;
}) {
  const panelId = `appt-${appt.id}`;
  const start = parseApiDate(appt.start_at);
  const cancelled = appt.status === "CANCELLED";
  return (
    <article
      id={`appt-card-${appt.id}`}
      className={cn(
        `scroll-mt-28 rounded-3xl bg-card ring-1 transition-shadow ${quick}`,
        open ? "shadow-lg ring-primary/30" : "ring-border hover:shadow-md",
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className={`flex w-full items-center gap-4 rounded-3xl p-4 text-left sm:p-5 ${focusRing}`}
      >
        {/* Khối ngày, cùng kiểu trang Lịch hẹn */}
        <span
          className={cn(
            "grid size-14 shrink-0 place-items-center rounded-2xl text-center sm:size-16",
            cancelled ? "bg-surface-2 text-muted-foreground" : "bg-primary/10 text-primary",
          )}
          aria-hidden
        >
          <span>
            <span className="block font-display text-xl font-extrabold leading-none tabular-nums sm:text-2xl">
              {vnDay.format(start)}
            </span>
            <span className="mt-1 block text-[11.5px] font-semibold uppercase tracking-[0.12em]">
              Th{vnMonth.format(start)}
            </span>
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-display text-lg font-bold">Bé {appt.pet_name}</span>
            <span className="text-sm font-semibold tabular-nums text-muted-foreground">
              {formatApiTime(appt.start_at)} – {formatApiTime(appt.end_at)}
            </span>
          </span>
          <span className="mt-1 block text-sm text-muted-foreground">
            <span className="sr-only">{formatApiDate(appt.start_at)} · </span>
            {appt.doctor_name} · Mã TC{appt.id} · {formatVND(appt.total_amount)}
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant={cancelled ? "outline" : "secondary"}>
              {APPT_STATUS[appt.status] ?? appt.status}
            </Badge>
            {!cancelled && (
              <Badge variant={appt.payment_status === "PAID" ? "default" : "outline"}>
                {PAY_STATUS[appt.payment_status] ?? appt.payment_status}
              </Badge>
            )}
          </span>
        </span>
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
          <ChevronDown
            className={cn(`size-5 transition-transform ${base}`, open && "rotate-180")}
            aria-hidden
          />
        </span>
      </button>
      {open && (
        <div id={panelId} className="border-t border-border px-4 pb-6 pt-4 sm:px-6">
          <AppointmentDetailView id={appt.id} />
        </div>
      )}
    </article>
  );
}

export function AppointmentDetailView({ id }: { id: number }) {
  const {
    data: a,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["my-appointment", id],
    queryFn: () => http.get<AppointmentDetail>(`/me/appointments/${id}`),
  });

  if (isLoading) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
        Đang tải chi tiết…
      </p>
    );
  }
  if (isError || !a) {
    return (
      <div role="alert" className="text-sm text-muted-foreground">
        Chưa tải được chi tiết lịch hẹn.{" "}
        <Button variant="link" className="min-h-11 px-2" onClick={() => void refetch()}>
          Thử lại
        </Button>
      </div>
    );
  }

  const services = a.services ?? [];
  return (
    <div className="space-y-4">
      <ul className="space-y-2 text-sm">
        {services.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-4">
            <span
              className={cn(
                "flex items-center gap-2",
                s.is_done ? "text-foreground" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full",
                  s.is_done ? "bg-primary text-primary-foreground" : "ring-1 ring-border",
                )}
                aria-label={s.is_done ? "Đã xong" : "Chưa làm"}
              >
                {s.is_done ? <Check className="size-3" aria-hidden /> : null}
              </span>
              {s.service_name}
              <span className="text-xs text-muted-foreground">· {s.duration_minutes} phút</span>
            </span>
            <span className="tabular-nums text-muted-foreground">{formatVND(s.price)}</span>
          </li>
        ))}
        {services.length === 0 && (
          <li className="text-muted-foreground">Lịch hẹn chưa có dịch vụ.</li>
        )}
      </ul>

      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Phương thức thanh toán</dt>
          <dd className="font-semibold">{PAY_METHOD[a.payment_method] ?? a.payment_method}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Tổng tiền</dt>
          <dd className="font-display text-lg font-bold">{formatVND(a.total_amount)}</dd>
        </div>
      </dl>

      {a.note && <p className="text-sm text-muted-foreground">Ghi chú của bạn: {a.note}</p>}
      {a.status === "CANCELLED" && a.cancel_reason && (
        <p className="text-sm text-destructive">Lý do huỷ: {a.cancel_reason}</p>
      )}

      {a.record && (
        <div className="rounded-xl bg-surface-2 p-4 text-sm">
          <p className="mb-2 flex items-center gap-2 font-semibold">
            <Stethoscope className="size-4 text-primary" aria-hidden />
            Hồ sơ khám
          </p>
          <RecordBody record={a.record} />
        </div>
      )}

      {a.payment_method === "ONLINE" &&
        a.payment_status === "UNPAID" &&
        a.status !== "CANCELLED" && <PaymentBox appointmentId={a.id} amount={a.total_amount} />}

      {a.status === "COMPLETED" && <ReviewForm appt={a} />}
      {canCancelAppointment(a) && <CancelAppointmentButton appt={a} />}
    </div>
  );
}

/** Thanh toán online: tạo QR rồi hỏi trạng thái mỗi 4 giây cho tới khi có tiền vào */
function PaymentBox({ appointmentId, amount }: { appointmentId: number; amount: number }) {
  const qc = useQueryClient();
  const [qr, setQr] = useState<PaymentQr | null>(null);
  const [creating, setCreating] = useState(false);

  const { data: payment } = useQuery({
    queryKey: ["my-payment-status", appointmentId],
    enabled: !!qr,
    refetchInterval: (q) => (q.state.data?.paymentStatus === "PAID" ? false : 4000),
    queryFn: () =>
      http.get<{ paymentStatus: PaymentStatus }>(`/me/appointments/${appointmentId}/payment-status`),
  });
  const paid = payment?.paymentStatus === "PAID";

  useEffect(() => {
    if (!paid) return;
    toast.success("Đã nhận thanh toán. Cảm ơn bạn!");
    void qc.invalidateQueries({ queryKey: ["my-appointment", appointmentId] });
    void qc.invalidateQueries({ queryKey: ["my-appointments"] });
  }, [paid, qc, appointmentId]);

  const createQr = async () => {
    setCreating(true);
    try {
      setQr(await http.post<PaymentQr>(`/me/appointments/${appointmentId}/payment-qr`));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setCreating(false);
    }
  };

  if (!qr) {
    return (
      <Button className="min-h-11" disabled={creating} onClick={() => void createQr()}>
        {creating ? (
          <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden />
        ) : (
          <QrCode aria-hidden />
        )}
        Thanh toán online {formatVND(amount)}
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap items-start gap-6 rounded-xl bg-surface-2 p-4">
      <img
        src={qr.qrImageUrl}
        alt={`Mã QR chuyển khoản ${formatVND(qr.amount)} cho lịch hẹn TC${appointmentId}`}
        width={200}
        height={200}
        className="size-48 rounded-xl bg-white p-2"
      />
      <div className="min-w-0 flex-1 space-y-2 text-sm">
        <p className="font-semibold">Quét mã bằng ứng dụng ngân hàng</p>
        {qr.bank && (
          <dl className="space-y-1">
            <div>
              <dt className="inline text-muted-foreground">Ngân hàng: </dt>
              <dd className="inline">{qr.bank.name}</dd>
            </div>
            <div>
              <dt className="inline text-muted-foreground">Số tài khoản: </dt>
              <dd className="inline font-mono">{qr.bank.accountNumber}</dd>
            </div>
            <div>
              <dt className="inline text-muted-foreground">Chủ tài khoản: </dt>
              <dd className="inline">{qr.bank.accountName}</dd>
            </div>
            <div>
              <dt className="inline text-muted-foreground">Nội dung: </dt>
              <dd className="inline font-mono font-semibold">{qr.bank.content}</dd>
            </div>
          </dl>
        )}
        <p className="font-display text-lg font-bold">{formatVND(qr.amount)}</p>
        <p
          role="status"
          aria-live="polite"
          className={paid ? "font-semibold text-primary" : "text-muted-foreground"}
        >
          {paid
            ? "Đã nhận thanh toán."
            : "Đang chờ tiền vào, trang tự cập nhật khi thanh toán xong."}
        </p>
        {qr.checkoutUrl && !paid && (
          <a
            href={qr.checkoutUrl}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex min-h-11 items-center rounded-xl px-2 font-semibold text-primary underline ${focusRing}`}
          >
            Mở trang thanh toán
          </a>
        )}
      </div>
    </div>
  );
}

/** Đánh giá từng dịch vụ của lịch hẹn đã hoàn thành; gửi lại là sửa */
function ReviewForm({ appt }: { appt: AppointmentDetail }) {
  const qc = useQueryClient();
  const existing = new Map((appt.reviews ?? []).map((r) => [r.service_id, r]));
  const [values, setValues] = useState(() =>
    (appt.services ?? []).map((s) => ({
      serviceId: s.service_id,
      name: s.service_name,
      rating: existing.get(s.service_id)?.rating ?? 0,
      comment: existing.get(s.service_id)?.comment ?? "",
    })),
  );
  const [saving, setSaving] = useState(false);
  const hasReviews = existing.size > 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const reviews = values
      .filter((v) => v.rating > 0)
      .map((v) => ({
        serviceId: v.serviceId,
        rating: v.rating,
        comment: v.comment.trim() || undefined,
      }));
    if (reviews.length === 0) {
      toast.error("Bạn chọn số sao cho ít nhất một dịch vụ nhé.");
      return;
    }
    setSaving(true);
    try {
      await http.put<Review[]>(`/me/appointments/${appt.id}/reviews`, { reviews });
      toast.success("Cảm ơn bạn đã đánh giá");
      void qc.invalidateQueries({ queryKey: ["my-appointment", appt.id] });
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (values.length === 0) return null;

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4 rounded-xl bg-surface-2 p-4">
      <p className="font-semibold">
        {hasReviews ? "Đánh giá của bạn" : "Bạn thấy dịch vụ thế nào?"}
      </p>
      {values.map((v, i) => (
        <fieldset key={v.serviceId} className="space-y-2">
          <legend className="text-sm font-semibold">{v.name}</legend>
          <div role="radiogroup" aria-label={`Số sao cho ${v.name}`} className="flex">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={v.rating === n}
                aria-label={`${n} sao`}
                onClick={() => setValues(values.map((x, j) => (j === i ? { ...x, rating: n } : x)))}
                className={`grid size-11 place-items-center rounded-xl transition-colors hover:bg-primary/10 ${quick} ${focusRing}`}
              >
                <Star
                  className={cn(
                    "size-6",
                    n <= v.rating ? "fill-warning text-warning" : "text-muted-foreground",
                  )}
                  aria-hidden
                />
              </button>
            ))}
          </div>
          <label htmlFor={`review-${appt.id}-${v.serviceId}`} className="sr-only">
            Nhận xét cho {v.name}
          </label>
          <textarea
            id={`review-${appt.id}-${v.serviceId}`}
            rows={2}
            placeholder="Nhận xét thêm (không bắt buộc)"
            value={v.comment}
            onChange={(e) =>
              setValues(values.map((x, j) => (j === i ? { ...x, comment: e.target.value } : x)))
            }
            className={`w-full rounded-xl border border-input bg-card px-4 py-2 text-sm ${focusRing}`}
          />
        </fieldset>
      ))}
      <Button type="submit" className="min-h-11" disabled={saving}>
        {saving && <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden />}
        {hasReviews ? "Cập nhật đánh giá" : "Gửi đánh giá"}
      </Button>
    </form>
  );
}
