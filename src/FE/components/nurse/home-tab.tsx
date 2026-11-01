import { BriefcaseMedical, CalendarDays, PawPrint, Wallet } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/FE/components/ui/card";
import { dateKeyOf, toDateKey } from "@/FE/lib/staff-format";
import type { AppointmentRow } from "@/FE/types";
import { AppointmentCardList, type AppointmentActions } from "./appointment-card";
import { sortByStart, unpaidOf } from "./nurse-format";
import type { NurseTab } from "./nurse-nav";

const quickActions: { label: string; tab: NurseTab; icon: typeof Wallet }[] = [
  { label: "Xem lịch hẹn khám bệnh", tab: "appointments", icon: BriefcaseMedical },
  { label: "Xem lịch làm việc bác sĩ", tab: "schedule", icon: CalendarDays },
  { label: "Thanh toán tại quầy", tab: "payment", icon: Wallet },
  { label: "Xem hồ sơ bệnh án", tab: "records", icon: PawPrint },
];

/** Tab Trang chủ: số liệu nhanh, lịch hẹn hôm nay, lối tắt sang các tab */
export function NurseHomeTab({
  appointments,
  loading,
  error,
  doctorCount,
  actions,
  onNavigate,
}: {
  appointments: AppointmentRow[];
  loading: boolean;
  error: boolean;
  doctorCount: number;
  actions: AppointmentActions;
  onNavigate: (tab: NurseTab) => void;
}) {
  const todayKey = toDateKey(new Date());
  const sortedAppointments = sortByStart(appointments);
  const todayAppointments = sortedAppointments.filter(
    (item) => dateKeyOf(item.start_at) === todayKey && item.status !== "CANCELLED",
  );
  const checkInWaitingCount = todayAppointments.filter((item) => item.status === "BOOKED").length;
  const unpaidCount = unpaidOf(sortedAppointments).length;

  const stats = [
    {
      label: "Lịch hẹn hôm nay",
      value: todayAppointments.length,
      card: "border-slate-200",
      text: "text-slate-950",
    },
    {
      label: "Chờ check-in hôm nay",
      value: checkInWaitingCount,
      card: "border-teal-100",
      text: "text-teal-800",
    },
    {
      label: "Chờ thanh toán",
      value: unpaidCount,
      card: "border-amber-100",
      text: "text-amber-700",
    },
    {
      label: "Bác sĩ đang làm việc",
      value: doctorCount,
      card: "border-slate-200",
      text: "text-slate-950",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card
            key={stat.label}
            className={`rounded-[24px] ${stat.card} bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)]`}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-slate-700">{stat.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className={`text-3xl font-bold ${stat.text}`}>{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-3">
          {loading && <p className="py-6 text-center text-sm text-slate-700">Đang tải lịch hẹn…</p>}
          {!loading && error && (
            <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
              Không tải được lịch hẹn. Vui lòng thử lại sau.
            </p>
          )}
          {!loading && !error && todayAppointments.length === 0 && (
            <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
              Hôm nay chưa có lịch hẹn nào.
            </p>
          )}
          <AppointmentCardList items={todayAppointments} actions={actions} />
        </div>

        <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
              <CalendarDays className="size-5 text-teal-700" />
              Thao tác nhanh
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            {quickActions.map(({ label, tab, icon: Icon }) => (
              <Button
                key={tab}
                variant="secondary"
                className="min-h-11 justify-start rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                onClick={() => onNavigate(tab)}
              >
                <Icon className="mr-2 size-4 text-teal-700" />
                {label}
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
