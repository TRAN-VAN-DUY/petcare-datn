import {
  ArrowRight,
  BriefcaseMedical,
  CalendarCheck,
  CalendarDays,
  FileText,
  Clock3,
  PawPrint,
  Stethoscope,
  UserCheck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import {
  DataTable,
  ErrorBlock,
  LoadingBlock,
  Panel,
  tdClass,
  thClass,
  trClass,
  rowProps,
  focusRing,
  quick,
} from "@/FE/components/admin/admin-ui";
import { formatVND } from "@/FE/lib/format";
import { dateKeyOf, toDateKey } from "@/FE/lib/staff-format";
import { cn } from "@/FE/lib/utils";
import type { AppointmentRow } from "@/FE/types";
import { type AppointmentActions } from "./appointment-card";
import { sortByStart, unpaidOf } from "./nurse-format";
import type { NurseTab } from "./nurse-nav";
import {
  AppointmentStatusPill,
  OwnerCell,
  PaymentStatusPill,
  PetCell,
  RowActions,
  TimeCell,
} from "@/FE/components/portal/staff-table";

const quickActions: { label: string; hint: string; tab: NurseTab; icon: LucideIcon }[] = [
  {
    label: "Lịch hẹn khám bệnh",
    hint: "Check-in, thu tiền",
    tab: "appointments",
    icon: BriefcaseMedical,
  },
  {
    label: "Lịch làm việc bác sĩ",
    hint: "Ca sáng, chiều, nghỉ phép",
    tab: "schedule",
    icon: CalendarDays,
  },
  { label: "Thanh toán tại quầy", hint: "Mã QR, tiền mặt", tab: "payment", icon: Wallet },
  { label: "Hồ sơ bệnh án", hint: "Lịch đã khám xong", tab: "records", icon: PawPrint },
];

/** Tab Trang chủ: số liệu nhanh, lịch hẹn hôm nay (hoặc sắp tới khi hôm nay trống), chờ thu tiền, lối tắt */
export function NurseHomeTab({
  appointments,
  loading,
  error,
  doctorCount,
  actions,
  onNavigate,
  onOpenAppointment,
}: {
  appointments: AppointmentRow[];
  loading: boolean;
  error: boolean;
  doctorCount: number;
  actions: AppointmentActions;
  onNavigate: (tab: NurseTab) => void;
  /** Mở hồ sơ một lịch hẹn (thu tiền, check-in ở trong hồ sơ) */
  onOpenAppointment: (id: number) => void;
}) {
  const todayKey = toDateKey(new Date());
  const sorted = sortByStart(appointments);
  const today = sorted.filter(
    (i) => dateKeyOf(i.start_at) === todayKey && i.status !== "CANCELLED",
  );
  const upcoming = sorted
    .filter((i) => dateKeyOf(i.start_at) > todayKey && i.status === "BOOKED")
    .slice(0, 6);
  const waitingCheckIn = today.filter((i) => i.status === "BOOKED").length;
  const doneToday = today.filter((i) => i.status === "COMPLETED").length;
  const unpaid = unpaidOf(sorted);
  const unpaidTotal = unpaid.reduce((s, i) => s + i.total_amount, 0);

  const stats: { label: string; value: number; sub: string; icon: LucideIcon; tone: string }[] = [
    {
      label: "Lịch hẹn hôm nay",
      value: today.length,
      sub: `${doneToday} đã khám xong`,
      icon: CalendarCheck,
      tone: "bg-primary/10 text-primary",
    },
    {
      label: "Chờ check-in hôm nay",
      value: waitingCheckIn,
      sub: "Khách chưa tới quầy",
      icon: UserCheck,
      tone: "bg-sky-500/10 text-sky-700",
    },
    {
      label: "Chờ thanh toán",
      value: unpaid.length,
      sub: formatVND(unpaidTotal),
      icon: Wallet,
      tone: "bg-warning/15 text-warning",
    },
    {
      label: "Bác sĩ trong tuần",
      value: doctorCount,
      sub: "Có lịch làm việc",
      icon: Stethoscope,
      tone: "bg-primary/10 text-primary",
    },
  ];

  const list = today.length ? today : upcoming;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, sub, icon: Icon, tone }) => (
          <div
            key={label}
            className="flex items-start gap-4 rounded-2xl border border-border bg-card p-4 shadow-[0_8px_24px_-16px_rgb(13_26_23/0.12)] md:p-6"
          >
            <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", tone)}>
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="font-display text-3xl font-bold tabular-nums">{value}</p>
              <p className="truncate text-xs text-muted-foreground">{sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Panel
          title={today.length ? "Lịch hẹn hôm nay" : "Lịch hẹn sắp tới"}
          action={
            <button
              type="button"
              onClick={() => onNavigate("appointments")}
              className={cn(
                "inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-semibold text-primary hover:bg-accent",
                quick,
                focusRing,
              )}
            >
              Xem tất cả <ArrowRight className="size-4" aria-hidden />
            </button>
          }
          bodyClassName="p-0 md:p-0"
        >
          {loading ? (
            <LoadingBlock label="Đang tải lịch hẹn…" />
          ) : error ? (
            <ErrorBlock />
          ) : (
            <>
              {!today.length && (
                <p className="flex items-center gap-2 border-b border-border bg-surface-2/60 px-4 py-2 text-sm text-muted-foreground md:px-6">
                  <Clock3 className="size-4 text-primary" aria-hidden />
                  Hôm nay chưa có lịch hẹn nào.{" "}
                  {upcoming.length
                    ? "Đây là các lịch đã đặt trong những ngày tới."
                    : "Chưa có lịch nào được đặt trước."}
                </p>
              )}
              {list.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-12 text-center">
                  <span className="grid size-12 place-items-center rounded-2xl bg-accent text-primary">
                    <CalendarDays className="size-6" aria-hidden />
                  </span>
                  <p className="mt-4 font-display text-lg font-bold">Lịch còn trống</p>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    Khi khách đặt lịch trên website hoặc qua chat, lịch hẹn sẽ hiện ở đây.
                  </p>
                </div>
              ) : (
                <div className="px-4 md:px-6">
                  <DataTable minWidth={760}>
                    <thead>
                      <tr>
                        <th className={thClass}>Thời gian</th>
                        <th className={thClass}>Thú cưng</th>
                        <th className={thClass}>Chủ nuôi</th>
                        <th className={thClass}>Bác sĩ</th>
                        <th className={thClass}>Trạng thái</th>
                        <th className={thClass}>
                          <span className="sr-only">Thao tác</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((item) => (
                        <tr
                          key={item.id}
                          {...rowProps(() => onOpenAppointment(item.id))}
                          className={trClass}
                        >
                          <td className={tdClass}>
                            <TimeCell value={item.start_at} />
                          </td>
                          <td className={tdClass}>
                            <PetCell item={item} />
                          </td>
                          <td className={tdClass}>
                            <OwnerCell item={item} />
                          </td>
                          <td className={cn(tdClass, "whitespace-nowrap")}>
                            BS. {item.doctor_name}
                          </td>
                          <td className={tdClass}>
                            <div className="flex flex-col items-start gap-1">
                              <AppointmentStatusPill item={item} />
                              <PaymentStatusPill item={item} />
                            </div>
                          </td>
                          <td className={tdClass}>
                            <RowActions
                              item={item}
                              actions={actions}
                              onOpen={() => onOpenAppointment(item.id)}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </DataTable>
                </div>
              )}
            </>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel
            title="Chờ thu tiền"
            action={
              <button
                type="button"
                onClick={() => onNavigate("payment")}
                className={cn(
                  "inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-semibold text-primary hover:bg-accent",
                  quick,
                  focusRing,
                )}
              >
                Thu tiền <ArrowRight className="size-4" aria-hidden />
              </button>
            }
          >
            <div className="flex items-baseline justify-between rounded-xl bg-warning/10 px-4 py-2 ring-1 ring-warning/30">
              <span className="text-sm text-muted-foreground">
                {unpaid.length} lịch chưa thanh toán
              </span>
              <span className="font-display text-lg font-bold tabular-nums">
                {formatVND(unpaidTotal)}
              </span>
            </div>
            {unpaid.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                Không còn lịch nào chờ thanh toán.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {unpaid.slice(0, 4).map((item) => (
                  <li key={item.id} className="flex items-center gap-2 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {item.pet_name} · {item.customer_name}
                      </p>
                      <p className="text-xs tabular-nums text-muted-foreground">
                        {item.start_at.slice(11, 16)} {item.start_at.slice(8, 10)}/
                        {item.start_at.slice(5, 7)}
                      </p>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">
                      {formatVND(item.total_amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenAppointment(item.id)}
                      aria-label={`Mở hồ sơ lịch của bé ${item.pet_name} để thu tiền`}
                      className={cn(
                        "grid size-11 place-items-center rounded-xl border border-border hover:bg-secondary",
                        quick,
                        focusRing,
                      )}
                    >
                      <FileText className="size-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Thao tác nhanh"
            bodyClassName="grid gap-2 p-4 sm:grid-cols-2 xl:grid-cols-1 md:p-6"
          >
            {quickActions.map(({ label, hint, tab, icon: Icon }) => (
              <button
                key={tab}
                type="button"
                onClick={() => onNavigate(tab)}
                className={cn(
                  "group flex min-h-14 items-center gap-2 rounded-xl border border-border bg-card px-2 text-left hover:border-primary/40 hover:bg-accent",
                  quick,
                  focusRing,
                )}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{label}</span>
                  <span className="block text-xs text-muted-foreground">{hint}</span>
                </span>
                <ArrowRight
                  className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                  aria-hidden
                />
              </button>
            ))}
          </Panel>
        </div>
      </div>
    </div>
  );
}
