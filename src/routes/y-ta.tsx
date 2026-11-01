import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Bell,
  BriefcaseMedical,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  House,
  LogIn,
  LogOut,
  PawPrint,
  Stethoscope,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BackendLoginCard } from "@/FE/components/BackendLoginCard";
import { DateField } from "@/FE/components/DateField";
import { Badge } from "@/FE/components/ui/badge";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/FE/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/FE/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/FE/components/ui/dropdown-menu";
import { Input } from "@/FE/components/ui/input";
import { useBackendSession } from "@/FE/hooks/useBackendSession";
import {
  api,
  APPOINTMENT_STATUS_LABEL,
  type AppointmentRow,
  type AppointmentStatus,
  dateKeyOf,
  formatDateTimeVi,
  type MedicalRecordRow,
  PAYMENT_STATUS_LABEL,
  type StaffWeekSchedule,
  timeOf,
  toDateKey,
  WEEKDAY_LABEL,
} from "@/FE/lib/backend-api";
import { formatVND } from "@/FE/lib/format";

type TabKey = "home" | "appointments" | "schedule" | "payment" | "records";

const navItems: { key: TabKey; label: string; icon: typeof House }[] = [
  { key: "home", label: "Trang chủ", icon: House },
  { key: "appointments", label: "Lịch hẹn khám bệnh", icon: BriefcaseMedical },
  { key: "schedule", label: "Lịch làm việc bác sĩ", icon: CalendarDays },
  { key: "payment", label: "Thanh toán tại quầy", icon: Wallet },
  { key: "records", label: "Hồ sơ bệnh án", icon: PawPrint },
];

const statusTone: Record<AppointmentStatus, string> = {
  BOOKED: "border-teal-200 bg-teal-50 text-teal-900",
  CHECKED_IN: "border-sky-200 bg-sky-50 text-sky-900",
  IN_PROGRESS: "border-amber-200 bg-amber-50 text-amber-900",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-900",
  CANCELLED: "border-slate-300 bg-slate-100 text-slate-700",
};

const paymentTone: Record<string, string> = {
  UNPAID: "border-amber-200 bg-amber-50 text-amber-900",
  PAID: "border-emerald-200 bg-emerald-50 text-emerald-900",
};

const parseDateKey = (key: string) => {
  const [year = 0, month = 1, day = 1] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(date.getDate() + days);
  return next;
};

const formatDayMonth = (date: Date) =>
  `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;

const weekdayOfDate = (date: Date) => (date.getDay() === 0 ? 7 : date.getDay());

// Tuần bắt đầu từ thứ Hai, khớp với backend.
const mondayOf = (date: Date) => addDays(date, -(weekdayOfDate(date) - 1));

// Gom lịch hẹn đã sắp xếp theo thời gian thành nhóm theo ngày.
const groupByDate = <T extends { start_at: string }>(items: T[]) =>
  items.reduce<Array<{ key: string; items: T[] }>>((groups, item) => {
    const key = dateKeyOf(item.start_at);
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.key === key) {
      lastGroup.items.push(item);
    } else {
      groups.push({ key, items: [item] });
    }
    return groups;
  }, []);

export const Route = createFileRoute("/y-ta")({
  head: () => ({
    meta: [
      { title: "Y tá — PetCare Clinic" },
      {
        name: "description",
        content:
          "Trang quản lý y tá: lịch hẹn, lịch làm việc bác sĩ, check-in, thanh toán tại quầy và hồ sơ bệnh án.",
      },
    ],
  }),
  component: NursePortalPage,
});

function AppointmentCard({
  appointment,
  busy,
  onCheckIn,
  onPayment,
}: {
  appointment: AppointmentRow;
  busy: boolean;
  onCheckIn: (appointment: AppointmentRow) => void;
  onPayment: (appointment: AppointmentRow) => void;
}) {
  const canCheckIn = appointment.status === "BOOKED";
  const canPay = appointment.payment_status === "UNPAID" && appointment.status !== "CANCELLED";

  return (
    <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
      <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-lg font-semibold text-slate-950">{appointment.pet_name}</p>
            <Badge variant="outline" className={statusTone[appointment.status]}>
              {APPOINTMENT_STATUS_LABEL[appointment.status]}
            </Badge>
            <Badge variant="outline" className={paymentTone[appointment.payment_status]}>
              {PAYMENT_STATUS_LABEL[appointment.payment_status]}
            </Badge>
          </div>
          <p className="text-sm text-slate-700">
            {appointment.customer_name} · BS. {appointment.doctor_name}
          </p>
          <p className="flex items-center gap-2 text-xs text-slate-700">
            <Clock3 className="size-3.5 text-teal-700" />
            {formatDateTimeVi(appointment.start_at)} · Tổng tiền:{" "}
            {formatVND(appointment.total_amount)}
          </p>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          {canCheckIn && (
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => onCheckIn(appointment)}
              className="min-h-11 rounded-xl border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100"
            >
              <LogIn className="mr-2 size-4" />
              {busy ? "Đang check-in..." : "Check-in"}
            </Button>
          )}
          {canPay && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => onPayment(appointment)}
              className="min-h-11 rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
            >
              <Wallet className="mr-2 size-4" />
              Thanh toán
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function NursePortalPage() {
  const session = useBackendSession();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [appointmentSearch, setAppointmentSearch] = useState("");
  const [appointmentFrom, setAppointmentFrom] = useState("");
  const [appointmentTo, setAppointmentTo] = useState("");
  const [appointmentStatus, setAppointmentStatus] = useState("all");
  const [paymentSearch, setPaymentSearch] = useState("");
  const [recordSearch, setRecordSearch] = useState("");
  const [recordDoctor, setRecordDoctor] = useState("all");
  const [recordPayment, setRecordPayment] = useState("all");
  const [selectedWeekDate, setSelectedWeekDate] = useState(() => toDateKey(new Date()));
  const [checkingInId, setCheckingInId] = useState<number | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<AppointmentRow | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);

  const isStaff = session.user?.role === "NURSE" || session.user?.role === "ADMIN";

  const {
    data: appointments = [],
    isLoading: appointmentsLoading,
    isError: appointmentsError,
  } = useQuery({
    queryKey: ["staff-appointments"],
    enabled: isStaff,
    queryFn: () => api.get<AppointmentRow[]>("/staff/appointments"),
  });

  const weekStart = mondayOf(parseDateKey(selectedWeekDate));
  const weekEnd = addDays(weekStart, 6);
  const weekStartKey = toDateKey(weekStart);
  const weekEndKey = toDateKey(weekEnd);

  const {
    data: week,
    isLoading: scheduleLoading,
    isError: scheduleError,
  } = useQuery({
    queryKey: ["staff-week", weekStartKey],
    enabled: isStaff,
    queryFn: () =>
      api.get<StaffWeekSchedule>("/staff/doctor-schedules", { weekStart: weekStartKey }),
  });

  const { data: weekAppointments = [] } = useQuery({
    queryKey: ["staff-week-appointments", weekStartKey],
    enabled: isStaff,
    queryFn: () =>
      api.get<AppointmentRow[]>("/staff/appointments", { from: weekStartKey, to: weekEndKey }),
  });

  const {
    data: records = [],
    isLoading: recordsLoading,
    isError: recordsError,
  } = useQuery({
    queryKey: ["staff-records", recordSearch.trim(), recordDoctor, recordPayment],
    enabled: isStaff,
    queryFn: () =>
      api.get<MedicalRecordRow[]>("/staff/records", {
        keyword: recordSearch.trim() || undefined,
        doctorId: recordDoctor === "all" ? undefined : recordDoctor,
        paymentStatus: recordPayment === "all" ? undefined : recordPayment,
      }),
  });

  const checkInMutation = useMutation({
    mutationFn: (appointment: AppointmentRow) =>
      api.post(`/staff/appointments/${appointment.id}/check-in`),
    onMutate: (appointment) => setCheckingInId(appointment.id),
    onSettled: () => setCheckingInId(null),
    onSuccess: async (_data, appointment) => {
      await queryClient.invalidateQueries({ queryKey: ["staff-appointments"] });
      await queryClient.invalidateQueries({ queryKey: ["staff-week-appointments"] });
      toast.success(`Đã check-in cho ${appointment.pet_name}.`);
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Check-in thất bại, vui lòng thử lại."),
  });

  const confirmPaymentMutation = useMutation({
    mutationFn: (appointment: AppointmentRow) =>
      api.post(`/staff/appointments/${appointment.id}/confirm-payment`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["staff-appointments"] });
      await queryClient.invalidateQueries({ queryKey: ["staff-week-appointments"] });
      setPaymentTarget(null);
      toast.success("Đã ghi nhận thanh toán tại quầy.");
    },
    onError: (error) =>
      toast.error(
        error instanceof Error
          ? error.message
          : "Không cập nhật được thanh toán, vui lòng thử lại.",
      ),
  });

  if (session.isLoading) {
    return <div className="px-4 py-24 text-center text-slate-700">Đang tải workspace y tá…</div>;
  }

  if (!session.user) {
    return (
      <BackendLoginCard
        title="Khu vực y tá"
        error={loginError}
        onCredential={(token) => {
          setLoginError(null);
          session.signInWithGoogle(token).catch((error: Error) => setLoginError(error.message));
        }}
      />
    );
  }

  if (!isStaff) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-3xl font-bold text-slate-950">Không có quyền truy cập</h1>
        <p className="mt-3 text-sm text-slate-700">
          Trang này dành riêng cho vai trò y tá hoặc quản trị viên.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild className="min-h-11 bg-teal-800 text-white hover:bg-teal-900">
            <Link to="/">Về trang chủ</Link>
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="min-h-11 border-slate-200 bg-white text-slate-900 hover:bg-slate-100"
            onClick={() => void session.signOut()}
          >
            Đăng xuất
          </Button>
        </div>
      </div>
    );
  }

  const nurseName = session.user.fullName?.trim() ?? "";
  const nurseDisplayName = nurseName ? `Y tá ${nurseName}` : "Y tá";
  const nurseInitials =
    nurseName
      .split(/\s+/)
      .filter(Boolean)
      .slice(-2)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .join("") || "YT";

  const todayKey = toDateKey(new Date());
  const tomorrowKey = toDateKey(addDays(parseDateKey(todayKey), 1));
  const sortedAppointments = [...appointments].sort((a, b) => a.start_at.localeCompare(b.start_at));
  const todayAppointments = sortedAppointments.filter(
    (item) => dateKeyOf(item.start_at) === todayKey && item.status !== "CANCELLED",
  );
  const checkInWaitingCount = todayAppointments.filter((item) => item.status === "BOOKED").length;
  const unpaidAppointments = sortedAppointments.filter(
    (item) => item.payment_status === "UNPAID" && item.status !== "CANCELLED",
  );
  const unpaidTotal = unpaidAppointments.reduce((sum, item) => sum + item.total_amount, 0);

  const formatGroupLabel = (key: string) => {
    if (key === todayKey) return "Hôm nay";
    if (key === tomorrowKey) return "Ngày mai";
    const date = parseDateKey(key);
    return `${WEEKDAY_LABEL[weekdayOfDate(date)]}, ${formatDayMonth(date)}/${date.getFullYear()}`;
  };

  const appointmentKeyword = appointmentSearch.trim().toLowerCase();
  const filteredAppointments = sortedAppointments.filter((item) => {
    const matchesKeyword =
      !appointmentKeyword ||
      item.pet_name.toLowerCase().includes(appointmentKeyword) ||
      item.customer_name.toLowerCase().includes(appointmentKeyword);
    const dateKey = dateKeyOf(item.start_at);
    const matchesFrom = !appointmentFrom || dateKey >= appointmentFrom;
    const matchesTo = !appointmentTo || dateKey <= appointmentTo;
    const matchesStatus = appointmentStatus === "all" || item.status === appointmentStatus;
    return matchesKeyword && matchesFrom && matchesTo && matchesStatus;
  });
  const appointmentGroups = groupByDate(filteredAppointments);

  const paymentKeyword = paymentSearch.trim().toLowerCase();
  const filteredUnpaid = unpaidAppointments.filter(
    (item) =>
      !paymentKeyword ||
      item.pet_name.toLowerCase().includes(paymentKeyword) ||
      item.customer_name.toLowerCase().includes(paymentKeyword),
  );

  const weekDates = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const weekRangeLabel = `${formatDayMonth(weekStart)} - ${formatDayMonth(weekEnd)}`;

  const shiftWeek = (weeks: number) => {
    setSelectedWeekDate(toDateKey(addDays(weekStart, weeks * 7)));
  };

  const openPayment = (appointment: AppointmentRow) => {
    setPaymentConfirmed(false);
    setPaymentTarget(appointment);
  };

  const handleSignOut = async () => {
    await session.signOut();
    void navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_12%_0%,_rgba(13,148,136,0.09),_transparent_24%),linear-gradient(to_bottom,_#f7faf9,_#f1f7f5_52%,_#f8faf9)] text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-slate-900 text-emerald-300">
              <Stethoscope className="size-4" />
            </div>
            <div>
              <p className="font-display text-base font-semibold leading-none tracking-tight text-slate-950">
                PetCare Clinic
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-slate-600">
                Nurse portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* TODO: nối thông báo cho y tá (lịch hẹn mới, thanh toán) khi backend có API. Hiện danh sách rỗng. */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Thông báo"
                  className="flex size-11 cursor-pointer items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                >
                  <Bell className="size-5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>Thông báo</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <p className="px-2 py-4 text-center text-sm text-slate-700">
                  Chưa có thông báo nào.
                </p>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Mở menu tài khoản y tá"
                  className="flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                >
                  {session.user.avatarUrl ? (
                    <img
                      src={session.user.avatarUrl}
                      alt=""
                      className="size-10 rounded-full object-cover shadow-sm"
                    />
                  ) : (
                    <span className="flex size-10 items-center justify-center rounded-full bg-teal-800 text-sm font-semibold text-white shadow-sm">
                      {nurseInitials}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate">{nurseDisplayName}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="cursor-pointer" onSelect={() => void handleSignOut()}>
                  <LogOut className="mr-2 size-4" />
                  Đăng xuất
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="flex w-full flex-col gap-4 px-4 py-4 sm:gap-5 sm:px-6 sm:py-6 lg:flex-row lg:gap-5 lg:px-8">
        <aside className="flex w-full shrink-0 flex-col rounded-[24px] border border-slate-200 bg-white p-3 shadow-[0_18px_45px_rgba(15,23,42,0.07)] sm:rounded-[28px] sm:p-4 lg:sticky lg:top-20 lg:w-[270px] lg:self-start">
          <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
            {navItems.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                aria-current={activeTab === key ? "page" : undefined}
                className={[
                  "flex min-h-11 shrink-0 items-center justify-between gap-2 whitespace-nowrap rounded-2xl border px-3 py-3 text-left text-sm font-medium cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 lg:w-full lg:shrink",
                  activeTab === key
                    ? "border-teal-200 bg-teal-50 text-teal-900 shadow-[0_8px_18px_rgba(13,148,136,0.10)]"
                    : "border-transparent bg-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-950",
                ].join(" ")}
              >
                <span className="flex items-center gap-3">
                  <span className={activeTab === key ? "text-teal-700" : "text-slate-600"}>
                    <Icon className="size-4" />
                  </span>
                  {label}
                </span>
                <ArrowRight className="hidden size-4 opacity-70 lg:block" />
              </button>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 space-y-6">
          {activeTab === "home" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-slate-700">Lịch hẹn hôm nay</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-slate-950">{todayAppointments.length}</p>
                  </CardContent>
                </Card>
                <Card className="rounded-[24px] border-teal-100 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-slate-700">Chờ check-in hôm nay</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-teal-800">{checkInWaitingCount}</p>
                  </CardContent>
                </Card>
                <Card className="rounded-[24px] border-amber-100 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-slate-700">Chờ thanh toán</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-amber-700">{unpaidAppointments.length}</p>
                  </CardContent>
                </Card>
                <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-slate-700">Bác sĩ đang làm việc</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-slate-950">{week?.doctors.length ?? 0}</p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
                <div className="space-y-3">
                  {appointmentsLoading && (
                    <p className="py-6 text-center text-sm text-slate-700">Đang tải lịch hẹn…</p>
                  )}
                  {!appointmentsLoading && appointmentsError && (
                    <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                      Không tải được lịch hẹn. Vui lòng thử lại sau.
                    </p>
                  )}
                  {!appointmentsLoading && !appointmentsError && todayAppointments.length === 0 && (
                    <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                      Hôm nay chưa có lịch hẹn nào.
                    </p>
                  )}
                  {todayAppointments.map((item) => (
                    <AppointmentCard
                      key={item.id}
                      appointment={item}
                      busy={checkingInId === item.id}
                      onCheckIn={(target) => checkInMutation.mutate(target)}
                      onPayment={openPayment}
                    />
                  ))}
                </div>

                <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                      <CalendarDays className="size-5 text-teal-700" />
                      Thao tác nhanh
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    {[
                      {
                        label: "Xem lịch hẹn khám bệnh",
                        tab: "appointments" as TabKey,
                        icon: BriefcaseMedical,
                      },
                      {
                        label: "Xem lịch làm việc bác sĩ",
                        tab: "schedule" as TabKey,
                        icon: CalendarDays,
                      },
                      { label: "Thanh toán tại quầy", tab: "payment" as TabKey, icon: Wallet },
                      { label: "Xem hồ sơ bệnh án", tab: "records" as TabKey, icon: PawPrint },
                    ].map(({ label, tab, icon: Icon }) => (
                      <Button
                        key={tab}
                        variant="secondary"
                        className="min-h-11 justify-start rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                        onClick={() => setActiveTab(tab)}
                      >
                        <Icon className="mr-2 size-4 text-teal-700" />
                        {label}
                      </Button>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {activeTab === "appointments" && (
            <div className="space-y-6">
              <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
                <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">
                  Lịch hẹn khám bệnh
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  Lịch hẹn của tất cả bệnh nhân
                </h2>

                <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1fr_1fr] xl:items-end">
                  <div>
                    <label
                      htmlFor="nurse-appointment-search"
                      className="mb-2 block text-sm font-medium text-slate-800"
                    >
                      Tìm theo tên thú cưng hoặc chủ
                    </label>
                    <Input
                      id="nurse-appointment-search"
                      type="search"
                      placeholder="Ví dụ: Milo"
                      value={appointmentSearch}
                      onChange={(event) => setAppointmentSearch(event.target.value)}
                      className="border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="nurse-appointment-from"
                      className="mb-2 block text-sm font-medium text-slate-800"
                    >
                      Từ ngày
                    </label>
                    <DateField
                      id="nurse-appointment-from"
                      ariaLabel="Từ ngày"
                      value={appointmentFrom}
                      onChange={setAppointmentFrom}
                      className="border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="nurse-appointment-to"
                      className="mb-2 block text-sm font-medium text-slate-800"
                    >
                      Đến ngày
                    </label>
                    <DateField
                      id="nurse-appointment-to"
                      ariaLabel="Đến ngày"
                      value={appointmentTo}
                      onChange={setAppointmentTo}
                      className="border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="nurse-appointment-status"
                      className="mb-2 block text-sm font-medium text-slate-800"
                    >
                      Trạng thái
                    </label>
                    <select
                      id="nurse-appointment-status"
                      value={appointmentStatus}
                      onChange={(event) => setAppointmentStatus(event.target.value)}
                      className="flex h-11 w-full cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
                    >
                      <option value="all">Tất cả</option>
                      {(Object.keys(APPOINTMENT_STATUS_LABEL) as AppointmentStatus[]).map((key) => (
                        <option key={key} value={key}>
                          {APPOINTMENT_STATUS_LABEL[key]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {(appointmentSearch ||
                  appointmentFrom ||
                  appointmentTo ||
                  appointmentStatus !== "all") && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setAppointmentSearch("");
                      setAppointmentFrom("");
                      setAppointmentTo("");
                      setAppointmentStatus("all");
                    }}
                    className="mt-3 min-h-11 text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                  >
                    Xóa bộ lọc
                  </Button>
                )}
              </div>

              {appointmentsLoading && (
                <p className="py-10 text-center text-sm text-slate-700">Đang tải lịch hẹn…</p>
              )}

              {!appointmentsLoading && appointmentsError && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Không tải được lịch hẹn. Vui lòng thử lại sau.
                </p>
              )}

              {!appointmentsLoading && !appointmentsError && appointmentGroups.length === 0 && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Không có lịch hẹn nào phù hợp.
                </p>
              )}

              {appointmentGroups.map((group) => (
                <section key={group.key} className="space-y-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-700">
                    {formatGroupLabel(group.key)} · {group.items.length} lịch hẹn
                  </h3>
                  {group.items.map((item) => (
                    <AppointmentCard
                      key={item.id}
                      appointment={item}
                      busy={checkingInId === item.id}
                      onCheckIn={(target) => checkInMutation.mutate(target)}
                      onPayment={openPayment}
                    />
                  ))}
                </section>
              ))}
            </div>
          )}

          {activeTab === "schedule" && (
            <div className="space-y-6">
              <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">
                      Lịch làm việc
                    </p>
                    <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                      Lịch hẹn theo bác sĩ
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label="Tuần trước"
                      onClick={() => shiftWeek(-1)}
                      className="size-11 border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    >
                      <ChevronLeft className="size-4" />
                    </Button>
                    <span className="min-w-[180px] text-center text-sm font-semibold text-slate-950">
                      Tuần {weekRangeLabel}
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label="Tuần sau"
                      onClick={() => shiftWeek(1)}
                      className="size-11 border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setSelectedWeekDate(todayKey)}
                      className="min-h-11 rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                    >
                      Tuần này
                    </Button>
                  </div>
                </div>
              </div>

              {scheduleLoading && (
                <p className="py-10 text-center text-sm text-slate-700">Đang tải lịch làm việc…</p>
              )}

              {!scheduleLoading && scheduleError && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Không tải được lịch làm việc. Vui lòng thử lại sau.
                </p>
              )}

              {!scheduleLoading && !scheduleError && week && week.doctors.length === 0 && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Chưa có bác sĩ nào trong hệ thống.
                </p>
              )}

              {week && week.doctors.length > 0 && (
                <Card className="overflow-hidden rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <div className="grid min-w-[880px] grid-cols-[160px_repeat(7,minmax(0,1fr))] text-sm">
                        <div className="flex items-center justify-center bg-teal-800 p-3 text-xs font-semibold uppercase tracking-wide text-white">
                          Bác sĩ
                        </div>
                        {weekDates.map((date) => (
                          <div
                            key={toDateKey(date)}
                            className="border-b border-l border-slate-200 bg-slate-50 p-3 text-center"
                          >
                            <p className="font-semibold text-slate-950">
                              {WEEKDAY_LABEL[weekdayOfDate(date)]}
                            </p>
                            <p className="text-xs text-slate-700">{formatDayMonth(date)}</p>
                          </div>
                        ))}

                        {week.doctors.map((doctor) => (
                          <div key={doctor.doctorId} className="contents">
                            <div className="flex items-center border-b border-slate-200 bg-white p-3 font-medium text-slate-950">
                              BS. {doctor.doctorName}
                            </div>
                            {weekDates.map((date) => {
                              const dateKey = toDateKey(date);
                              const leaves = doctor.approvedLeaves.filter(
                                (leave) => leave.leave_date === dateKey,
                              );
                              const items = weekAppointments.filter(
                                (item) =>
                                  item.doctor_id === doctor.doctorId &&
                                  dateKeyOf(item.start_at) === dateKey,
                              );
                              const workDay = doctor.schedule.some(
                                (day) => day.weekday === weekdayOfDate(date),
                              );

                              return (
                                <div
                                  key={`${doctor.doctorId}-${dateKey}`}
                                  className={`min-h-16 space-y-1 border-b border-l border-slate-200 p-1.5 ${leaves.length > 0 ? "bg-emerald-100/80" : ""}`}
                                >
                                  {leaves.length > 0 && (
                                    <p className="text-[11px] font-semibold text-emerald-950">
                                      Nghỉ phép
                                    </p>
                                  )}
                                  {leaves.length === 0 && !workDay && (
                                    <p className="text-[11px] text-slate-500">Không làm việc</p>
                                  )}
                                  {items.map((item) => (
                                    <div
                                      key={item.id}
                                      className="rounded-lg border border-teal-200 bg-teal-50 p-2 text-xs text-teal-950"
                                    >
                                      <p className="font-semibold">
                                        {timeOf(item.start_at)} · {item.pet_name}
                                      </p>
                                      <p className="mt-0.5 truncate">{item.customer_name}</p>
                                    </div>
                                  ))}
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {activeTab === "payment" && (
            <div className="space-y-6">
              <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
                <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">
                  Thanh toán tại quầy
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  Chờ thanh toán
                </h2>
                <div className="mt-5 grid gap-4 md:grid-cols-[1fr_280px] md:items-end">
                  <div>
                    <label
                      htmlFor="nurse-payment-search"
                      className="mb-2 block text-sm font-medium text-slate-800"
                    >
                      Tìm theo tên thú cưng hoặc chủ
                    </label>
                    <Input
                      id="nurse-payment-search"
                      type="search"
                      placeholder="Ví dụ: Milo"
                      value={paymentSearch}
                      onChange={(event) => setPaymentSearch(event.target.value)}
                      className="border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs text-slate-700">Tổng cần thu</p>
                    <p className="font-semibold text-slate-950">{formatVND(unpaidTotal)}</p>
                  </div>
                </div>
              </div>

              {appointmentsLoading && (
                <p className="py-10 text-center text-sm text-slate-700">
                  Đang tải danh sách thanh toán…
                </p>
              )}

              {!appointmentsLoading && appointmentsError && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Không tải được danh sách thanh toán. Vui lòng thử lại sau.
                </p>
              )}

              {!appointmentsLoading && !appointmentsError && filteredUnpaid.length === 0 && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Không có lịch hẹn nào đang chờ thanh toán.
                </p>
              )}

              {filteredUnpaid.map((item) => (
                <AppointmentCard
                  key={item.id}
                  appointment={item}
                  busy={checkingInId === item.id}
                  onCheckIn={(target) => checkInMutation.mutate(target)}
                  onPayment={openPayment}
                />
              ))}
            </div>
          )}

          {activeTab === "records" && (
            <div className="space-y-6">
              <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
                <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">
                  Hồ sơ thú cưng
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  Hồ sơ bệnh án
                </h2>

                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  <div>
                    <label
                      htmlFor="nurse-record-search"
                      className="mb-2 block text-sm font-medium text-slate-800"
                    >
                      Tìm theo tên thú cưng, chủ hoặc mã hồ sơ
                    </label>
                    <Input
                      id="nurse-record-search"
                      type="search"
                      placeholder="Ví dụ: Milo"
                      value={recordSearch}
                      onChange={(event) => setRecordSearch(event.target.value)}
                      className="border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="nurse-record-doctor"
                      className="mb-2 block text-sm font-medium text-slate-800"
                    >
                      Bác sĩ phụ trách
                    </label>
                    <select
                      id="nurse-record-doctor"
                      value={recordDoctor}
                      onChange={(event) => setRecordDoctor(event.target.value)}
                      className="flex h-11 w-full cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
                    >
                      <option value="all">Tất cả bác sĩ</option>
                      {week?.doctors.map((doctor) => (
                        <option key={doctor.doctorId} value={doctor.doctorId}>
                          BS. {doctor.doctorName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="nurse-record-payment"
                      className="mb-2 block text-sm font-medium text-slate-800"
                    >
                      Thanh toán
                    </label>
                    <select
                      id="nurse-record-payment"
                      value={recordPayment}
                      onChange={(event) => setRecordPayment(event.target.value)}
                      className="flex h-11 w-full cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
                    >
                      <option value="all">Tất cả</option>
                      <option value="UNPAID">Chưa thanh toán</option>
                      <option value="PAID">Đã thanh toán</option>
                    </select>
                  </div>
                </div>
              </div>

              {recordsLoading && (
                <p className="py-10 text-center text-sm text-slate-700">Đang tải hồ sơ bệnh án…</p>
              )}

              {!recordsLoading && recordsError && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Không tải được hồ sơ bệnh án. Vui lòng thử lại sau.
                </p>
              )}

              {!recordsLoading && !recordsError && records.length === 0 && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Không có hồ sơ bệnh án nào phù hợp.
                </p>
              )}

              {records.map((record) => (
                <Card
                  key={record.id}
                  className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]"
                >
                  <CardContent className="space-y-3 p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-lg font-semibold text-slate-950">{record.pet_name}</p>
                      <Badge variant="outline" className={paymentTone[record.payment_status]}>
                        {PAYMENT_STATUS_LABEL[record.payment_status]}
                      </Badge>
                    </div>
                    <p className="flex items-center gap-2 text-xs text-slate-700">
                      <Clock3 className="size-3.5 text-teal-700" />
                      {formatDateTimeVi(record.start_at)} · Chủ: {record.owner_name} · BS.{" "}
                      {record.doctor_name}
                    </p>
                    <div className="grid gap-3 text-sm text-slate-800 sm:grid-cols-2">
                      <p>
                        <span className="font-medium">Tình trạng:</span>{" "}
                        {record.health_status || "Chưa ghi"}
                      </p>
                      <p>
                        <span className="font-medium">Cân nặng:</span>{" "}
                        {record.weight_kg ? `${record.weight_kg} kg` : "Chưa ghi"}
                      </p>
                      <p className="whitespace-pre-line sm:col-span-2">
                        <span className="font-medium">Ghi chú bác sĩ:</span>{" "}
                        {record.notes || "Chưa ghi"}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </main>
      </div>

      <Dialog
        open={paymentTarget !== null}
        onOpenChange={(open) => !open && setPaymentTarget(null)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-200 bg-white text-slate-900 sm:max-w-md">
          {paymentTarget && (
            <>
              <DialogHeader>
                <DialogTitle>Xác nhận thanh toán tại quầy</DialogTitle>
                <DialogDescription className="text-slate-700">
                  Chỉ xác nhận khi khách đã thanh toán đủ số tiền tại quầy.
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-2">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">
                  <p className="text-lg font-semibold text-slate-950">{paymentTarget.pet_name}</p>
                  <p className="mt-1">Chủ: {paymentTarget.customer_name}</p>
                  <p className="mt-1">Thời gian: {formatDateTimeVi(paymentTarget.start_at)}</p>
                  <p className="mt-3 text-2xl font-bold text-slate-950">
                    {formatVND(paymentTarget.total_amount)}
                  </p>
                </div>

                <label
                  htmlFor="nurse-payment-confirm"
                  className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-slate-800"
                >
                  <input
                    id="nurse-payment-confirm"
                    type="checkbox"
                    checked={paymentConfirmed}
                    onChange={(event) => setPaymentConfirmed(event.target.checked)}
                    className="mt-1 size-5 shrink-0 cursor-pointer accent-teal-700"
                  />
                  Khách đã thanh toán đủ {formatVND(paymentTarget.total_amount)} tại quầy.
                </label>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setPaymentTarget(null)}
                  className="min-h-11 border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200"
                >
                  Hủy
                </Button>
                <Button
                  type="button"
                  disabled={!paymentConfirmed || confirmPaymentMutation.isPending}
                  onClick={() => confirmPaymentMutation.mutate(paymentTarget)}
                  className="min-h-11 bg-teal-800 text-white hover:bg-teal-900 disabled:bg-slate-300 disabled:text-slate-600 disabled:opacity-100"
                >
                  {confirmPaymentMutation.isPending ? "Đang lưu..." : "Xác nhận đã thanh toán"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default NursePortalPage;
