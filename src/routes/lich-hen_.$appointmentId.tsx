import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, type CSSProperties } from "react";
import {
  CalendarDays,
  Check,
  Clock,
  CreditCard,
  Mars,
  PawPrint,
  Stethoscope,
  Venus,
  X,
} from "lucide-react";
import { Badge } from "@/FE/components/ui/badge";
import { Button } from "@/FE/components/ui/button";
import { AppointmentDetailView } from "@/FE/components/customer/appointment-history";
import { DetailNav } from "@/FE/components/detail-nav";
import {
  RebookAppointmentButton,
  canBookForOtherPet,
  canRebookAppointment,
} from "@/FE/components/customer/rebook-appointment";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { useMyAppointment } from "@/FE/hooks/queries/use-customer";
import { ApiError } from "@/FE/lib/errors";
import {
  APPT_STATUS,
  PAY_METHOD,
  PAY_STATUS,
  formatApiDate,
  formatApiTime,
  parseApiDate,
} from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import type { AppointmentDetail, AppointmentStatus } from "@/FE/types";

// Không lồng trong /lich-hen (dấu _ ở tên file) nên trang danh sách không cần <Outlet />
export const Route = createFileRoute("/lich-hen_/$appointmentId")({
  head: () => ({
    meta: [{ title: "Chi tiết lịch hẹn — PetCare Clinic" }],
  }),
  component: AppointmentPage,
});

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const eyebrow = "text-[11.5px] font-semibold uppercase tracking-[0.12em]";
const delay = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as CSSProperties;
const vnWeekday = new Intl.DateTimeFormat("vi-VN", {
  weekday: "long",
  timeZone: "Asia/Ho_Chi_Minh",
});

const STEPS: { status: AppointmentStatus; label: string }[] = [
  { status: "BOOKED", label: "Đã đặt" },
  { status: "CHECKED_IN", label: "Đã check-in" },
  { status: "IN_PROGRESS", label: "Đang khám" },
  { status: "COMPLETED", label: "Hoàn thành" },
];

/** Các bước của lịch hẹn: Đã đặt → Đã check-in → Đang khám → Hoàn thành (lịch đã hủy hiện riêng) */
function StatusSteps({ appt }: { appt: AppointmentDetail }) {
  if (appt.status === "CANCELLED") {
    return (
      <div className="flex items-start gap-3 rounded-2xl bg-destructive/10 p-4 text-sm">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-destructive text-destructive-foreground">
          <X className="size-4" aria-hidden="true" />
        </span>
        {/* Lý do hủy hiện ở phần dịch vụ bên dưới (AppointmentDetailView) */}
        <p className="self-center font-semibold text-destructive">Lịch hẹn đã hủy</p>
      </div>
    );
  }
  const current = STEPS.findIndex((s) => s.status === appt.status);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Tiến trình lịch hẹn">
      {STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li
            key={step.status}
            aria-current={i === current ? "step" : undefined}
            className="flex flex-col items-center gap-2 text-center"
          >
            <div className="flex w-full items-center">
              <span
                className={cn(
                  "h-0.5 flex-1",
                  i === 0 ? "invisible" : done ? "bg-primary" : "bg-border",
                )}
              />
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold",
                  done
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface-2 text-muted-foreground ring-1 ring-border",
                  i === current && "ring-4 ring-primary/20",
                )}
              >
                {done ? <Check className="size-4" aria-hidden="true" /> : i + 1}
              </span>
              <span
                className={cn(
                  "h-0.5 flex-1",
                  i === STEPS.length - 1 ? "invisible" : i < current ? "bg-primary" : "bg-border",
                )}
              />
            </div>
            <span
              className={cn(
                "text-xs sm:text-sm",
                done ? "font-semibold text-foreground" : "text-muted-foreground",
              )}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function AppointmentPage() {
  const { appointmentId } = Route.useParams();
  const id = Number(appointmentId);
  const { user, loading } = useAuth();
  const isCustomer = canUseCustomerPages(user);
  const { data: a, isLoading, isError, error, refetch } = useMyAppointment(id, isCustomer);

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để xem lịch hẹn</h1>
        <Button asChild className="mt-6 min-h-11">
          <Link to="/dang-nhap" search={{ returnTo: `/lich-hen/${appointmentId}` }}>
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
          Tài khoản nhân viên xem lịch hẹn trong khu làm việc.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-14 pt-8 sm:px-6 md:pb-[72px] md:pt-10 lg:pb-24">
      {/* Quay về trang trước (thường là Lịch hẹn của tôi); đường dẫn: Trang chủ > Lịch hẹn của tôi > TC... */}
      <DetailNav
        fallback="/lich-hen"
        crumbs={[
          { label: "Lịch hẹn của tôi", to: "/lich-hen" },
          { label: `Lịch hẹn TC${appointmentId}` },
        ]}
      />

      {loading || isLoading ? (
        <div className="mt-6 space-y-4" aria-busy="true" role="status">
          <span className="sr-only">Đang tải lịch hẹn…</span>
          <div className="h-40 animate-pulse rounded-3xl bg-surface-2 motion-reduce:animate-none" />
          <div className="h-64 animate-pulse rounded-3xl bg-surface-2 motion-reduce:animate-none" />
        </div>
      ) : isError || !a ? (
        <div
          role="alert"
          className="mt-6 flex flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-14 text-center"
        >
          <p className="font-display text-xl font-bold">
            {error instanceof ApiError && (error.status === 404 || error.status === 403)
              ? "Không tìm thấy lịch hẹn"
              : "Chưa tải được lịch hẹn"}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {error instanceof ApiError && (error.status === 404 || error.status === 403)
              ? "Lịch hẹn không tồn tại hoặc không thuộc tài khoản của bạn."
              : "Bạn kiểm tra kết nối rồi thử lại nhé."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => void refetch()}>
              Thử lại
            </Button>
            <Button asChild className="min-h-11">
              <Link to="/lich-hen">Về lịch hẹn của tôi</Link>
            </Button>
          </div>
        </div>
      ) : (
        <AppointmentContent appt={a} />
      )}
    </div>
  );
}

function AppointmentContent({ appt: a }: { appt: AppointmentDetail }) {
  const start = parseApiDate(a.start_at);
  const cancelled = a.status === "CANCELLED";

  // Mở từ thông báo "Đánh giá dịch vụ" (#danh-gia): dữ liệu tải xong mới có form nên cuộn tay
  useEffect(() => {
    if (window.location.hash !== "#danh-gia") return;
    const frame = requestAnimationFrame(() =>
      document.getElementById("danh-gia")?.scrollIntoView({ block: "start" }),
    );
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <>
      {/* Đầu trang: mã lịch, trạng thái, ngày giờ, tiến trình */}
      <header className="mt-6 rounded-[32px] bg-card p-6 shadow-[0_24px_48px_-36px_rgb(0_0_0/0.5)] ring-1 ring-border md:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <p className={`text-primary ${eyebrow}`}>Lịch hẹn TC{a.id}</p>
          <Badge variant={cancelled ? "outline" : "secondary"}>
            {APPT_STATUS[a.status] ?? a.status}
          </Badge>
          {!cancelled && (
            <Badge variant={a.payment_status === "PAID" ? "default" : "outline"}>
              {PAY_STATUS[a.payment_status] ?? a.payment_status}
            </Badge>
          )}
        </div>
        <h1 className="mt-4 text-balance font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
          <span className="capitalize">{vnWeekday.format(start)}</span>, {formatApiDate(a.start_at)}
        </h1>
        <p className="mt-2 flex items-center gap-2 font-display text-xl font-bold text-primary">
          <Clock className="size-5" aria-hidden="true" />
          {formatApiTime(a.start_at)} – {formatApiTime(a.end_at)}
          <span className="font-sans text-sm font-normal text-muted-foreground">
            · {a.total_duration} phút
          </span>
        </p>
        <div className="mt-8">
          <StatusSteps appt={a} />
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
        {/* Cột trái: bé cưng và thông tin lịch */}
        <div className="space-y-6">
          <section
            data-reveal
            aria-labelledby="be-cung"
            className="rounded-3xl bg-card p-6 ring-1 ring-border"
          >
            <h2 id="be-cung" className={`text-muted-foreground ${eyebrow}`}>
              Bé cưng
            </h2>
            <div className="mt-4 flex items-center gap-4">
              {a.pet_avatar_url ? (
                <img
                  src={a.pet_avatar_url}
                  alt={`Ảnh bé ${a.pet_name}`}
                  width={160}
                  height={160}
                  loading="lazy"
                  className="size-16 shrink-0 rounded-2xl object-cover"
                />
              ) : (
                <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <PawPrint className="size-7" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-display text-xl font-bold">
                  {a.pet_name}
                  {a.pet_gender === "MALE" && (
                    <Mars className="size-4 text-primary" aria-label="Đực" />
                  )}
                  {a.pet_gender === "FEMALE" && (
                    <Venus className="size-4 text-destructive" aria-label="Cái" />
                  )}
                </p>
                <p className="text-sm text-muted-foreground">
                  {[
                    a.pet_species,
                    a.pet_breed,
                    a.pet_weight_kg ? `${Number(a.pet_weight_kg)} kg` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </div>
            <Link
              to="/thu-cung/$petId"
              params={{ petId: String(a.pet_id) }}
              className={`mt-4 inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-primary hover:underline ${focusRing}`}
            >
              Xem hồ sơ của bé
            </Link>
          </section>

          <section
            data-reveal
            style={delay(80)}
            aria-labelledby="thong-tin-lich"
            className="rounded-3xl bg-card p-6 ring-1 ring-border"
          >
            <h2 id="thong-tin-lich" className={`text-muted-foreground ${eyebrow}`}>
              Thông tin lịch hẹn
            </h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div className="flex gap-3">
                <Stethoscope className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <dt className="text-muted-foreground">Bác sĩ</dt>
                  <dd className="font-semibold">{a.doctor_name}</dd>
                </div>
              </div>
              <div className="flex gap-3">
                <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <dt className="text-muted-foreground">Thời gian</dt>
                  <dd className="font-semibold">
                    {formatApiTime(a.start_at)} – {formatApiTime(a.end_at)},{" "}
                    {formatApiDate(a.start_at)}
                  </dd>
                </div>
              </div>
              <div className="flex gap-3">
                <CreditCard className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <dt className="text-muted-foreground">Thanh toán</dt>
                  <dd className="font-semibold">
                    {PAY_METHOD[a.payment_method] ?? a.payment_method} ·{" "}
                    {PAY_STATUS[a.payment_status] ?? a.payment_status}
                  </dd>
                </div>
              </div>
            </dl>
          </section>
        </div>

        {/* Cột phải: dịch vụ, tổng tiền, hồ sơ khám, thanh toán, đánh giá, hủy lịch */}
        <section
          data-reveal
          style={delay(160)}
          aria-labelledby="dich-vu"
          className="rounded-3xl bg-card p-6 ring-1 ring-border md:p-8"
        >
          <h2
            id="dich-vu"
            className="font-display text-xl font-bold tracking-[-0.02em] md:text-2xl"
          >
            Dịch vụ trong lịch hẹn
          </h2>
          <div className="mt-5">
            <AppointmentDetailView id={a.id} />
          </div>
          {/* Lịch đã khám hoặc đã hủy: đặt lại với cùng dịch vụ, bé cưng; ngay dưới danh sách dịch vụ để dễ thấy */}
          {canRebookAppointment(a) && (
            <div className="mt-6 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-[65ch] text-sm text-muted-foreground">
                Muốn đặt lại cho bé cưng? Chúng tôi điền sẵn các dịch vụ trên, bạn chỉ cần chọn
                ngày, giờ và bác sĩ.
              </p>
              <RebookAppointmentButton appt={a} variant="default" className="shrink-0" />
            </div>
          )}
          {canBookForOtherPet(a) && (
            <div className="mt-6 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-[65ch] text-sm text-muted-foreground">
                Bé cưng khác cũng cần các dịch vụ này? Chúng tôi điền sẵn dịch vụ, bạn chọn bé, ngày
                giờ và bác sĩ.
              </p>
              <RebookAppointmentButton appt={a} otherPet className="shrink-0" />
            </div>
          )}
        </section>
      </div>
    </>
  );
}
