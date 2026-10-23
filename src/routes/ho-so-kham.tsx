import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CalendarClock,
  Check,
  ChevronDown,
  ClipboardList,
  Loader2,
  QrCode,
  Star,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Badge } from "@/FE/components/ui/badge";
import { useAuth } from "@/FE/hooks/useAuth";
import { api, errorMessage } from "@/FE/lib/api";
import type {
  Appointment,
  AppointmentDetail,
  AppointmentStatus,
  MedicalRecord,
  PaymentQr,
  PaymentStatus,
  Pet,
  Review,
} from "@/FE/lib/api-types";
import {
  APPT_STATUS,
  PAY_METHOD,
  PAY_STATUS,
  formatApiDate,
  formatApiDateTime,
  formatApiTime,
  formatVND,
} from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";

export const Route = createFileRoute("/ho-so-kham")({
  head: () => ({
    meta: [
      { title: "Hồ sơ khám bệnh — PetCare Clinic" },
      {
        name: "description",
        content: "Theo dõi lịch hẹn, tiến độ dịch vụ, ghi chú khám và trạng thái thanh toán.",
      },
      { property: "og:title", content: "Hồ sơ khám bệnh của thú cưng" },
      { property: "og:description", content: "Lịch sử khám của bé cưng luôn sẵn sàng." },
    ],
  }),
  component: RecordsPage,
});

// Token "quick" 200ms và "base" 300ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const base = "duration-300 ease-[cubic-bezier(.3,0,.1,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const STATUS_FILTERS: { value: AppointmentStatus | ""; label: string }[] = [
  { value: "", label: "Mọi trạng thái" },
  { value: "BOOKED", label: APPT_STATUS["BOOKED"]! },
  { value: "CHECKED_IN", label: APPT_STATUS["CHECKED_IN"]! },
  { value: "IN_PROGRESS", label: APPT_STATUS["IN_PROGRESS"]! },
  { value: "COMPLETED", label: APPT_STATUS["COMPLETED"]! },
  { value: "CANCELLED", label: APPT_STATUS["CANCELLED"]! },
];

const chip = (active: boolean) =>
  cn(
    `inline-flex min-h-11 shrink-0 items-center rounded-xl px-4 text-sm font-semibold transition-colors ${quick} ${focusRing}`,
    active
      ? "bg-primary text-primary-foreground"
      : "bg-card text-muted-foreground ring-1 ring-border hover:text-foreground",
  );

function RecordsPage() {
  const { user, loading } = useAuth();
  const isCustomer = user?.role === "CUSTOMER";
  const [petId, setPetId] = useState<number | null>(null);
  const [status, setStatus] = useState<AppointmentStatus | "">("");
  const [openId, setOpenId] = useState<number | null>(null);

  const { data: pets = [] } = useQuery({
    queryKey: ["my-pets", user?.id],
    enabled: isCustomer,
    queryFn: () => api.get<Pet[]>("/me/pets"),
  });

  const {
    data: appts = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["my-appointments", user?.id, petId, status],
    enabled: isCustomer,
    queryFn: () => api.get<Appointment[]>("/me/appointments", { petId, status }),
  });

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để xem hồ sơ</h1>
        <Button asChild className="mt-6 min-h-11">
          <Link to="/dang-nhap" search={{ returnTo: "/ho-so-kham" }}>
            Đăng nhập
          </Link>
        </Button>
      </div>
    );
  }

  if (user && !isCustomer) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Mục này dành cho tài khoản khách</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tài khoản nhân viên xem hồ sơ bệnh án trong khu làm việc.
        </p>
      </div>
    );
  }

  const selectedPet = pets.find((p) => p.id === petId) ?? null;

  return (
    <div className="page-aura mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <h1 className="animate-rise text-4xl font-bold">Hồ sơ khám bệnh</h1>
      <p className="mt-4 max-w-[65ch] text-muted-foreground">
        Xem lại lịch hẹn, dịch vụ đã làm, cân nặng và ghi chú của bác sĩ trong từng lần khám.
      </p>

      {/* Lọc theo bé cưng và trạng thái */}
      <div className="mt-8 space-y-4">
        {pets.length > 0 && (
          <div
            role="radiogroup"
            aria-label="Chọn bé cưng"
            className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]"
          >
            <button
              type="button"
              role="radio"
              aria-checked={petId === null}
              className={chip(petId === null)}
              onClick={() => setPetId(null)}
            >
              Tất cả bé
            </button>
            {pets.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={petId === p.id}
                className={chip(petId === p.id)}
                onClick={() => setPetId(p.id)}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="appt-status" className="text-sm font-semibold">
            Trạng thái
          </label>
          <select
            id="appt-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as AppointmentStatus | "")}
            className={`min-h-11 rounded-xl border border-input bg-card px-4 text-sm ${focusRing}`}
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedPet && <PetRecords pet={selectedPet} />}

      <h2 className="mt-10 font-display text-2xl font-bold">Lịch hẹn</h2>
      <div className="mt-4 space-y-4">
        {isLoading || loading ? (
          <div className="space-y-4" aria-busy="true">
            {[0, 1].map((k) => (
              <div
                key={k}
                className="h-32 animate-pulse rounded-2xl bg-surface-2 motion-reduce:animate-none"
              />
            ))}
          </div>
        ) : isError ? (
          <div role="alert" className="rounded-2xl p-8 text-center glass-card">
            <p className="text-sm text-muted-foreground">Chưa tải được lịch hẹn của bạn.</p>
            <Button variant="secondary" className="mt-4 min-h-11" onClick={() => void refetch()}>
              Thử lại
            </Button>
          </div>
        ) : appts.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl p-8 text-center glass-card">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
              <CalendarClock className="size-6" aria-hidden />
            </span>
            <p className="mt-4 font-semibold">
              {petId || status ? "Không có lịch hẹn nào khớp bộ lọc" : "Bạn chưa có lịch hẹn nào"}
            </p>
            <Link
              to="/dich-vu"
              className={`mt-4 inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold text-primary hover:bg-primary/10 ${focusRing}`}
            >
              Chọn dịch vụ để đặt lịch
            </Link>
          </div>
        ) : (
          appts.map((a) => (
            <AppointmentCard
              key={a.id}
              appt={a}
              open={openId === a.id}
              onToggle={() => setOpenId(openId === a.id ? null : a.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}

/** Hồ sơ khám của một bé: GET /me/pets/{id} trả bé, lịch hẹn và hồ sơ khám */
function PetRecords({ pet }: { pet: Pet }) {
  const { data, isLoading } = useQuery({
    queryKey: ["my-pet-detail", pet.id],
    queryFn: () =>
      api.get<{ pet: Pet; appointments: Appointment[]; records: MedicalRecord[] }>(
        `/me/pets/${pet.id}`,
      ),
  });
  const records = data?.records ?? [];

  return (
    <section className="mt-8 rounded-2xl p-6 glass-card" aria-labelledby="pet-records-title">
      <h2 id="pet-records-title" className="flex items-center gap-2 font-display text-xl font-bold">
        <ClipboardList className="size-5 text-primary" aria-hidden />
        Hồ sơ khám của bé {pet.name}
      </h2>
      {isLoading ? (
        <div className="mt-4 h-16 animate-pulse rounded-xl bg-surface-2 motion-reduce:animate-none" />
      ) : records.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Bé chưa có hồ sơ khám nào. Sau mỗi lần khám, ghi chú của bác sĩ sẽ hiện ở đây.
        </p>
      ) : (
        <ol className="mt-4 space-y-2">
          {records.map((r) => (
            <li key={r.id} className="rounded-xl bg-surface-2 p-4 text-sm">
              <RecordBody record={r} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function RecordBody({ record }: { record: MedicalRecord }) {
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

function AppointmentCard({
  appt,
  open,
  onToggle,
}: {
  appt: Appointment;
  open: boolean;
  onToggle: () => void;
}) {
  const panelId = `appt-${appt.id}`;
  return (
    <article className="rounded-2xl glass-card">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className={`flex w-full flex-wrap items-start justify-between gap-4 rounded-2xl p-6 text-left ${focusRing}`}
      >
        <div className="min-w-0">
          <h3 className="text-lg font-semibold">
            Bé {appt.pet_name} · {formatApiDate(appt.start_at)}, {formatApiTime(appt.start_at)} –{" "}
            {formatApiTime(appt.end_at)}
          </h3>
          <p className="text-sm text-muted-foreground">
            {appt.doctor_name} · Mã TC{appt.id} · {formatVND(appt.total_amount)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{APPT_STATUS[appt.status] ?? appt.status}</Badge>
          <Badge variant={appt.payment_status === "PAID" ? "default" : "outline"}>
            {PAY_STATUS[appt.payment_status] ?? appt.payment_status}
          </Badge>
          <ChevronDown
            className={cn(
              `size-5 text-muted-foreground transition-transform ${base}`,
              open && "rotate-180",
            )}
            aria-hidden
          />
        </div>
      </button>
      {open && (
        <div id={panelId} className="border-t border-border px-6 pb-6 pt-4">
          <AppointmentDetailView id={appt.id} />
        </div>
      )}
    </article>
  );
}

function AppointmentDetailView({ id }: { id: number }) {
  const {
    data: a,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["my-appointment", id],
    queryFn: () => api.get<AppointmentDetail>(`/me/appointments/${id}`),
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
      {/* TODO: API chưa có endpoint để khách tự huỷ lịch hẹn; khách liên hệ phòng khám để huỷ. */}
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
      api.get<{ paymentStatus: PaymentStatus }>(`/me/appointments/${appointmentId}/payment-status`),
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
      setQr(await api.post<PaymentQr>(`/me/appointments/${appointmentId}/payment-qr`));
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
      await api.put<Review[]>(`/me/appointments/${appt.id}/reviews`, { reviews });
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
