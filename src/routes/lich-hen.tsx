import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarCheck,
  CalendarPlus,
  ClipboardList,
  Clock,
  PawPrint,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Badge } from "@/FE/components/ui/badge";
import { CancelAppointmentButton, canCancelAppointment } from "@/FE/components/cancel-appointment";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { http } from "@/FE/services/http-client";
import type { Appointment } from "@/FE/types";
import {
  APPT_STATUS,
  PAY_METHOD,
  PAY_STATUS,
  formatApiTime,
  formatVND,
  parseApiDate,
} from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";

export const Route = createFileRoute("/lich-hen")({
  head: () => ({
    meta: [
      { title: "Lịch hẹn của tôi — PetCare Clinic" },
      { name: "description", content: "Xem các lịch hẹn sắp tới, đã khám và tự hủy lịch khi cần." },
      { property: "og:title", content: "Lịch hẹn của tôi" },
      { property: "og:description", content: "Theo dõi lịch hẹn của bé cưng tại PetCare Clinic." },
    ],
  }),
  component: MyAppointmentsPage,
});

// Token "quick" 200ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

type Tab = "upcoming" | "done" | "cancelled";

const TABS: { id: Tab; label: string; empty: string }[] = [
  { id: "upcoming", label: "Sắp tới", empty: "Bạn chưa có lịch hẹn nào sắp tới" },
  { id: "done", label: "Đã khám", empty: "Bé cưng chưa có lần khám nào hoàn thành" },
  { id: "cancelled", label: "Đã hủy", empty: "Không có lịch hẹn nào bị hủy" },
];

const tabOf = (a: Appointment): Tab =>
  a.status === "CANCELLED" ? "cancelled" : a.status === "COMPLETED" ? "done" : "upcoming";

const vnDay = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit" });
const vnMonth = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  month: "2-digit",
});
const vnWeekday = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  weekday: "long",
});

function MyAppointmentsPage() {
  const { user, loading } = useAuth();
  const isCustomer = canUseCustomerPages(user);
  const [tab, setTab] = useState<Tab>("upcoming");

  const {
    data: appts = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["my-appointments", user?.id, null, ""],
    enabled: isCustomer,
    queryFn: () => http.get<Appointment[]>("/me/appointments"),
  });

  const groups = useMemo(() => {
    const g: Record<Tab, Appointment[]> = { upcoming: [], done: [], cancelled: [] };
    for (const a of appts) g[tabOf(a)].push(a);
    const time = (a: Appointment) => parseApiDate(a.start_at).getTime();
    // Sắp tới: gần nhất lên đầu; đã khám, đã hủy: mới nhất lên đầu
    g.upcoming.sort((x, y) => time(x) - time(y));
    g.done.sort((x, y) => time(y) - time(x));
    g.cancelled.sort((x, y) => time(y) - time(x));
    return g;
  }, [appts]);

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để xem lịch hẹn</h1>
        <Button asChild className="mt-6 min-h-11">
          <Link to="/dang-nhap" search={{ returnTo: "/lich-hen" }}>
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

  const list = groups[tab];
  const current = TABS.find((t) => t.id === tab)!;

  return (
    <div className="pb-16">
      {/* Đầu trang: tiêu đề, số lịch sắp tới, nút đặt lịch */}
      <section className="bg-[radial-gradient(55%_90%_at_0%_0%,color-mix(in_oklab,var(--color-primary)_14%,transparent),transparent_70%)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-5 px-4 pb-6 pt-12 sm:px-6 md:pt-16">
          <div>
            <p
              data-reveal
              className="inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary"
            >
              <CalendarCheck className="size-3.5" aria-hidden="true" />
              Lịch của bé cưng
            </p>
            <h1
              data-reveal
              style={{ "--reveal-delay": "80ms" } as CSSProperties}
              className="mt-3 font-display text-4xl font-extrabold tracking-[-0.02em] [text-wrap:balance] sm:text-5xl"
            >
              Lịch hẹn <span className="text-gradient">của tôi</span>
              {groups.upcoming.length > 0 && (
                <span className="ml-3 inline-flex translate-y-[-0.35em] items-center rounded-full bg-primary/12 px-3 py-1 align-middle font-sans text-sm font-semibold tracking-normal text-primary">
                  {groups.upcoming.length} sắp tới
                </span>
              )}
            </h1>
            <p
              data-reveal
              style={{ "--reveal-delay": "120ms" } as CSSProperties}
              className="mt-3 max-w-[65ch] text-muted-foreground"
            >
              Lịch chưa thanh toán và chưa tới giờ hẹn thì bạn tự hủy được. Lịch đã thanh toán, bạn
              liên hệ phòng khám để được hỗ trợ.
            </p>
          </div>
          <Button
            asChild
            data-reveal
            style={{ "--reveal-delay": "160ms" } as CSSProperties}
            size="lg"
            className="h-12 gap-2 rounded-xl px-5"
          >
            <Link to="/dat-lich">
              <CalendarPlus className="size-4" aria-hidden />
              Đặt lịch mới
            </Link>
          </Button>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Tab theo trạng thái */}
        <div
          data-reveal
          role="tablist"
          aria-label="Lọc lịch hẹn"
          className="flex gap-1.5 overflow-x-auto rounded-2xl bg-card p-2 ring-1 ring-border [scrollbar-width:none]"
        >
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                id={`tab-${t.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="appt-panel"
                onClick={() => setTab(t.id)}
                className={cn(
                  `inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors ${quick} ${focusRing}`,
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                {t.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 text-xs tabular-nums",
                    active ? "bg-primary-foreground/20" : "bg-secondary",
                  )}
                >
                  {groups[t.id].length}
                </span>
              </button>
            );
          })}
        </div>

        <div id="appt-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-6">
          {isLoading || loading ? (
            <div className="space-y-4" aria-busy="true">
              {[0, 1, 2].map((k) => (
                <div
                  key={k}
                  className="h-36 animate-pulse rounded-3xl bg-surface-2 motion-reduce:animate-none"
                />
              ))}
            </div>
          ) : isError ? (
            <div
              role="alert"
              className="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-12 text-center"
            >
              <p className="font-semibold">Chưa tải được lịch hẹn của bạn</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Bạn kiểm tra mạng rồi thử lại nhé.
              </p>
              <Button
                variant="outline"
                className="mt-4 h-11 rounded-xl"
                onClick={() => void refetch()}
              >
                Thử lại
              </Button>
            </div>
          ) : list.length === 0 ? (
            <div className="flex flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-10 text-center">
              <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                <CalendarCheck className="size-7" aria-hidden />
              </span>
              <p className="mt-4 font-semibold">{current.empty}</p>
              {tab === "upcoming" && (
                <Button asChild className="mt-4 h-11 rounded-xl">
                  <Link to="/dich-vu">Chọn dịch vụ để đặt lịch</Link>
                </Button>
              )}
            </div>
          ) : (
            <ul className="space-y-4">
              {list.map((a) => (
                <li key={a.id}>
                  <AppointmentRow appt={a} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function AppointmentRow({ appt }: { appt: Appointment }) {
  const start = parseApiDate(appt.start_at);
  const cancellable = canCancelAppointment(appt);
  const cancelled = appt.status === "CANCELLED";
  // Lịch còn BOOKED, đã thanh toán, chưa tới giờ: không tự hủy được, hướng dẫn liên hệ
  const paidUpcoming =
    appt.status === "BOOKED" && appt.payment_status === "PAID" && start.getTime() > Date.now();

  return (
    <article
      className={cn(
        "flex flex-col gap-4 rounded-3xl bg-card p-4 ring-1 ring-border sm:flex-row sm:items-center sm:p-6",
        cancelled && "opacity-75",
      )}
    >
      {/* Khối ngày */}
      <div className="flex items-center gap-4 sm:w-40 sm:shrink-0 sm:flex-col sm:items-start sm:gap-1">
        <div
          className={cn(
            "grid size-16 shrink-0 place-items-center rounded-2xl text-center",
            cancelled ? "bg-surface-2 text-muted-foreground" : "bg-primary/10 text-primary",
          )}
        >
          <div>
            <p className="font-display text-2xl font-extrabold leading-none tabular-nums">
              {vnDay.format(start)}
            </p>
            <p className="mt-1 text-[11.5px] font-semibold uppercase tracking-[0.12em]">
              Th{vnMonth.format(start)}
            </p>
          </div>
        </div>
        <p className="text-sm font-semibold capitalize text-muted-foreground">
          {vnWeekday.format(start)}
        </p>
      </div>

      {/* Thông tin */}
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={cancelled ? "outline" : "secondary"}>
            {APPT_STATUS[appt.status] ?? appt.status}
          </Badge>
          {!cancelled && (
            <Badge variant={appt.payment_status === "PAID" ? "default" : "outline"}>
              {PAY_STATUS[appt.payment_status] ?? appt.payment_status}
            </Badge>
          )}
          <span className="text-xs text-muted-foreground">Mã TC{appt.id}</span>
        </div>
        <p className="flex items-center gap-2 font-display text-lg font-bold">
          <Clock className="size-4 shrink-0 text-primary" aria-hidden />
          {formatApiTime(appt.start_at)} – {formatApiTime(appt.end_at)}
        </p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <PawPrint className="size-4" aria-hidden />
            Bé {appt.pet_name}
          </li>
          <li className="flex items-center gap-1.5">
            <Stethoscope className="size-4" aria-hidden />
            {appt.doctor_name}
          </li>
          <li>
            {formatVND(appt.total_amount)} ·{" "}
            {PAY_METHOD[appt.payment_method] ?? appt.payment_method}
          </li>
        </ul>
        {cancelled && appt.cancel_reason && (
          <p className="text-sm text-destructive">Lý do hủy: {appt.cancel_reason}</p>
        )}
        {paidUpcoming && (
          <p className="text-sm text-muted-foreground">
            Lịch đã thanh toán. Muốn hủy hoặc đổi giờ, bạn liên hệ phòng khám nhé.
          </p>
        )}
      </div>

      {/* Thao tác */}
      <div className="flex flex-wrap gap-2 sm:flex-col sm:items-stretch">
        <Button
          asChild
          variant="secondary"
          className="min-h-11 flex-1 gap-2 rounded-xl sm:flex-none"
        >
          <Link
            to="/thu-cung/$petId"
            params={{ petId: String(appt.pet_id) }}
            search={{ appt: appt.id }}
          >
            <ClipboardList className="size-4" aria-hidden />
            Xem chi tiết
          </Link>
        </Button>
        {cancellable && <CancelAppointmentButton appt={appt} className="flex-1 sm:flex-none" />}
      </div>
    </article>
  );
}
