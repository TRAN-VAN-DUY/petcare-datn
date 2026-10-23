import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
  CalendarOff,
  Hourglass,
  Wallet,
} from "lucide-react";
import {
  APPT_STATUS,
  LEAVE_SESSION,
  formatApiDate,
  formatApiTime,
  formatDate,
  formatVND,
  todayVN,
} from "@/FE/lib/format";
import { useAdminAppointments, useLeaves } from "@/FE/lib/admin-api";
import { cn } from "@/FE/lib/utils";
import {
  APPOINTMENT_TONE,
  EmptyState,
  ErrorBlock,
  LoadingBlock,
  PageHeader,
  Panel,
  StatCard,
  StatusPill,
  focusRing,
  quick,
} from "@/FE/components/admin/admin-ui";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

const linkClass = cn(
  "inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-primary transition-colors hover:bg-accent",
  quick,
  focusRing,
);

function AdminDashboard() {
  const today = todayVN();
  const monthStart = `${today.slice(0, 8)}01`;

  const todayQuery = useAdminAppointments({ from: today, to: today });
  const allQuery = useAdminAppointments();
  const leavesQuery = useLeaves("PENDING");

  const todayList = (todayQuery.data ?? [])
    .filter((a) => a.status !== "CANCELLED")
    .sort((a, b) => a.start_at.localeCompare(b.start_at));
  const all = allQuery.data ?? [];
  const waiting = all.filter((a) => a.status === "BOOKED" && a.start_at.slice(0, 10) >= today);
  const unpaid = all.filter((a) => a.payment_status === "UNPAID" && a.status !== "CANCELLED");
  const monthRevenue = all
    .filter(
      (a) =>
        a.payment_status === "PAID" &&
        a.start_at.slice(0, 10) >= monthStart &&
        a.status !== "CANCELLED",
    )
    .reduce((sum, a) => sum + a.total_amount, 0);
  const leaves = leavesQuery.data ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={formatDate(new Date())}
        title="Bảng điều khiển"
        description="Tình hình phòng khám hôm nay và những việc đang chờ bạn xử lý."
      />

      {allQuery.isLoading ? (
        <LoadingBlock />
      ) : allQuery.isError ? (
        <ErrorBlock onRetry={() => void allQuery.refetch()} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Lịch hẹn hôm nay"
            value={todayList.length}
            hint={`${todayList.filter((a) => a.status === "COMPLETED").length} ca đã hoàn thành`}
            icon={CalendarCheck2}
          />
          <StatCard
            label="Sắp tới, chưa đến"
            value={waiting.length}
            hint="Lịch đã đặt, khách chưa check-in"
            icon={Hourglass}
            tone="warn"
          />
          <StatCard
            label="Chưa thanh toán"
            value={unpaid.length}
            hint={formatVND(unpaid.reduce((s, a) => s + a.total_amount, 0))}
            icon={Wallet}
            tone="danger"
          />
          <StatCard
            label="Đã thu tháng này"
            value={formatVND(monthRevenue)}
            hint="Tính theo ngày khám"
            icon={Wallet}
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <Panel
          title="Lịch hẹn hôm nay"
          action={
            <Link to="/admin/lich-hen" className={linkClass}>
              Tất cả lịch hẹn <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
          bodyClassName="p-0 md:p-0"
        >
          {todayQuery.isLoading ? (
            <LoadingBlock />
          ) : todayQuery.isError ? (
            <ErrorBlock onRetry={() => void todayQuery.refetch()} />
          ) : todayList.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="Hôm nay chưa có lịch hẹn"
              description="Lịch khách đặt cho ngày hôm nay sẽ hiện ở đây."
            />
          ) : (
            <ul className="divide-y divide-border">
              {todayList.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-4 px-4 py-4 md:px-6">
                  <span className="w-16 font-display text-lg font-bold tabular-nums">
                    {formatApiTime(a.start_at)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      Bé {a.pet_name}{" "}
                      <span className="font-normal text-muted-foreground">· {a.customer_name}</span>
                    </p>
                    <p className="truncate text-sm text-muted-foreground">
                      {a.doctor_name} · {a.total_duration} phút
                    </p>
                  </div>
                  <StatusPill tone={APPOINTMENT_TONE[a.status] ?? "neutral"}>
                    {APPT_STATUS[a.status] ?? a.status}
                  </StatusPill>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Đơn nghỉ chờ duyệt"
          action={
            <Link to="/admin/lich-nghi" className={linkClass}>
              Xem <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
          bodyClassName="p-0 md:p-0"
        >
          {leavesQuery.isLoading ? (
            <LoadingBlock />
          ) : leaves.length === 0 ? (
            <EmptyState
              icon={CalendarOff}
              title="Không có đơn nào chờ duyệt"
              description="Bác sĩ đăng ký nghỉ vào cuối tuần trước tuần nghỉ."
            />
          ) : (
            <ul className="divide-y divide-border">
              {leaves.slice(0, 5).map((l) => (
                <li key={l.id} className="px-4 py-4 md:px-6">
                  <p className="font-semibold">{l.doctor_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatApiDate(l.leave_date)} · {LEAVE_SESSION[l.session] ?? l.session}
                  </p>
                  {l.hasAppointments && (
                    <p className="mt-2 flex items-center gap-2 text-sm text-warning">
                      <AlertTriangle className="size-4 shrink-0" aria-hidden />
                      Buổi này đã có lịch hẹn của khách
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
