import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Bell,
  BriefcaseMedical,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  House,
  LogIn,
  LogOut,
  MessagesSquare,
  PawPrint,
  Stethoscope,
  Wallet,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/FE/components/ui/badge";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/FE/components/ui/card";
import { Checkbox } from "@/FE/components/ui/checkbox";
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
import { UI_PREVIEW } from "@/FE/components/admin/portal-shell";
import { ChatInboxPanel } from "@/FE/components/staff/nurse-panels";
import { useAuth } from "@/FE/hooks/useAuth";
import { api, errorMessage } from "@/FE/lib/api";
import type { Appointment, AppointmentStatus, Doctor, WeekSchedules } from "@/FE/lib/api-types";
import {
  APPT_STATUS,
  LEAVE_SESSION,
  PAY_STATUS,
  formatApiDateTime,
  formatVND,
  todayVN,
} from "@/FE/lib/format";
import { addDaysIso, mondayOf, weekdayOf } from "@/FE/lib/admin-api";

type TabKey = "home" | "appointments" | "schedule" | "payment" | "records" | "chat";

/** Hồ sơ bệnh án từ GET /staff/records */
type NurseRecord = {
  id: number;
  appointment_id: number;
  pet_id: number;
  doctor_id: number;
  doctor_name: string;
  notes: string;
  health_status: string | null;
  weight_kg: string | null;
  created_at: string;
  start_at: string;
  payment_status: "UNPAID" | "PAID";
  pet_name: string;
  owner_name: string;
};

const navItems: { key: TabKey; label: string; icon: typeof House }[] = [
  { key: "home", label: "Trang chủ", icon: House },
  { key: "appointments", label: "Lịch hẹn khám bệnh", icon: BriefcaseMedical },
  { key: "schedule", label: "Lịch làm việc bác sĩ", icon: CalendarDays },
  { key: "payment", label: "Thanh toán tại quầy", icon: Wallet },
  { key: "records", label: "Hồ sơ bệnh án", icon: PawPrint },
  { key: "chat", label: "Tư vấn chat", icon: MessagesSquare },
];

const weekdayLabels = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ Nhật"];

const statusTone: Record<string, string> = {
  BOOKED: "border-amber-200 bg-amber-50 text-amber-900",
  CHECKED_IN: "border-teal-200 bg-teal-50 text-teal-900",
  IN_PROGRESS: "border-sky-200 bg-sky-50 text-sky-900",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-900",
  CANCELLED: "border-slate-300 bg-slate-100 text-slate-700",
};

const paymentTone: Record<string, string> = {
  UNPAID: "border-amber-200 bg-amber-50 text-amber-900",
  PAID: "border-emerald-200 bg-emerald-50 text-emerald-900",
};

/** "2026-10-08" → "08/10" */
const formatDayMonth = (key: string) => `${key.slice(8, 10)}/${key.slice(5, 7)}`;
const dateOf = (a: { start_at: string }) => a.start_at.slice(0, 10);
const timeOf = (a: { start_at: string }) => a.start_at.slice(11, 16);

// Gom các lịch hẹn đã sắp xếp theo thời gian thành nhóm theo ngày.
const groupByDate = <T extends { start_at: string }>(items: T[]) =>
  items.reduce<Array<{ key: string; items: T[] }>>((groups, item) => {
    const key = dateOf(item);
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.key === key) lastGroup.items.push(item);
    else groups.push({ key, items: [item] });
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
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NursePortalPage,
});

function AppointmentCard({
  appointment,
  checkingIn,
  onCheckIn,
  onPayment,
}: {
  appointment: Appointment;
  checkingIn: boolean;
  onCheckIn: (appointment: Appointment) => void;
  onPayment: (appointment: Appointment) => void;
}) {
  const canCheckIn = appointment.status === "BOOKED";
  const canPay = appointment.payment_status === "UNPAID" && appointment.status !== "CANCELLED";

  return (
    <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
      <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-lg font-semibold text-slate-950">{appointment.pet_name}</p>
            <Badge
              variant="outline"
              className={statusTone[appointment.status] ?? "border-slate-300 text-slate-800"}
            >
              {APPT_STATUS[appointment.status] ?? appointment.status}
            </Badge>
            <Badge
              variant="outline"
              className={
                paymentTone[appointment.payment_status] ?? "border-slate-300 text-slate-800"
              }
            >
              {PAY_STATUS[appointment.payment_status] ?? appointment.payment_status}
            </Badge>
          </div>
          <p className="text-sm text-slate-700">
            {appointment.customer_name ?? "Chưa cập nhật"}
            {appointment.customer_phone ? ` · ${appointment.customer_phone}` : ""} · BS.{" "}
            {appointment.doctor_name}
          </p>
          <p className="flex items-center gap-2 text-xs text-slate-700">
            <Clock3 className="size-3.5 text-teal-700" />
            {formatApiDateTime(appointment.start_at)} · {appointment.total_duration} phút · Tổng
            tiền: {formatVND(appointment.total_amount)}
          </p>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          {canCheckIn && (
            <Button
              type="button"
              variant="secondary"
              disabled={checkingIn}
              onClick={() => onCheckIn(appointment)}
              className="min-h-11 rounded-xl border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100"
            >
              <LogIn className="mr-2 size-4" />
              {checkingIn ? "Đang check-in..." : "Check-in"}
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
  const { user, profile, loading, hasRole, signOut } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const today = todayVN();
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [appointmentSearch, setAppointmentSearch] = useState("");
  const [appointmentFrom, setAppointmentFrom] = useState("");
  const [appointmentTo, setAppointmentTo] = useState("");
  const [appointmentStatus, setAppointmentStatus] = useState<AppointmentStatus | "all">("all");
  const [paymentSearch, setPaymentSearch] = useState("");
  const [recordSearch, setRecordSearch] = useState("");
  const [recordDoctor, setRecordDoctor] = useState("all");
  const [weekStart, setWeekStart] = useState(() => mondayOf(today));
  const [checkingInId, setCheckingInId] = useState<number | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<Appointment | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [paymentSaving, setPaymentSaving] = useState(false);

  // Khu nhân viên luôn dùng bộ màu nền sáng (popup, menu của thư viện UI đọc token này)
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("admin-theme");
    return () => html.classList.remove("admin-theme");
  }, []);

  // GET /staff/* dùng được cho y tá và quản trị viên
  const canLoad = hasRole("nurse") || hasRole("admin");

  const appointmentsQuery = useQuery({
    queryKey: ["nurse", "appointments"],
    queryFn: () => api.get<Appointment[]>("/staff/appointments"),
    enabled: canLoad,
  });
  const schedulesQuery = useQuery({
    queryKey: ["nurse", "doctor-schedules", weekStart],
    queryFn: () => api.get<WeekSchedules>("/staff/doctor-schedules", { weekStart }),
    enabled: canLoad && activeTab === "schedule",
  });
  const recordsQuery = useQuery({
    queryKey: ["nurse", "records", recordDoctor],
    queryFn: () =>
      api.get<NurseRecord[]>("/staff/records", {
        doctorId: recordDoctor === "all" ? "" : recordDoctor,
      }),
    enabled: canLoad,
  });
  const doctorsQuery = useQuery({
    queryKey: ["public-doctors"],
    queryFn: () => api.get<Doctor[]>("/doctors"),
  });

  if (loading) {
    return <div className="px-4 py-24 text-center text-slate-700">Đang tải trang y tá…</div>;
  }

  if (!canLoad && !(UI_PREVIEW && !user)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-3xl font-bold text-slate-950">Trang này dành cho y tá</h1>
        <p className="mt-3 text-sm text-slate-700">
          {user
            ? "Tài khoản của bạn không có quyền y tá."
            : "Bạn đăng nhập bằng tài khoản y tá để tiếp tục."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          {!user && (
            <Button asChild className="min-h-11 bg-teal-800 text-white hover:bg-teal-900">
              <Link to="/dang-nhap">Đăng nhập</Link>
            </Button>
          )}
          <Button
            asChild
            variant="secondary"
            className="min-h-11 border-slate-200 bg-white text-slate-900 hover:bg-slate-100"
          >
            <Link to="/">Về trang chủ</Link>
          </Button>
        </div>
      </div>
    );
  }

  const appointments = (appointmentsQuery.data ?? [])
    .filter((a) => a.status !== "CANCELLED")
    .sort((x, y) => x.start_at.localeCompare(y.start_at));
  const appointmentsLoading = canLoad && appointmentsQuery.isLoading;
  const appointmentsError = appointmentsQuery.isError;
  const records = recordsQuery.data ?? [];
  const doctors = doctorsQuery.data ?? [];

  const tomorrow = addDaysIso(today, 1);
  const formatGroupLabel = (key: string) => {
    if (key === today) return "Hôm nay";
    if (key === tomorrow) return "Ngày mai";
    return `${weekdayLabels[weekdayOf(key) - 1]}, ${formatDayMonth(key)}/${key.slice(0, 4)}`;
  };

  const todayAppointments = appointments.filter((a) => dateOf(a) === today);
  const waitingCheckInCount = todayAppointments.filter((a) => a.status === "BOOKED").length;
  const unpaidAppointments = appointments.filter((a) => a.payment_status === "UNPAID");
  const unpaidTotal = unpaidAppointments.reduce((sum, a) => sum + a.total_amount, 0);

  const appointmentKeyword = appointmentSearch.trim().toLowerCase();
  const filteredAppointments = appointments.filter((a) => {
    const matchesKeyword =
      !appointmentKeyword ||
      a.pet_name.toLowerCase().includes(appointmentKeyword) ||
      (a.customer_name ?? "").toLowerCase().includes(appointmentKeyword);
    const dateKey = dateOf(a);
    const matchesFrom = !appointmentFrom || dateKey >= appointmentFrom;
    const matchesTo = !appointmentTo || dateKey <= appointmentTo;
    const matchesStatus = appointmentStatus === "all" || a.status === appointmentStatus;
    return matchesKeyword && matchesFrom && matchesTo && matchesStatus;
  });
  const appointmentGroups = groupByDate(filteredAppointments);

  const paymentKeyword = paymentSearch.trim().toLowerCase();
  const filteredUnpaid = unpaidAppointments.filter(
    (a) =>
      !paymentKeyword ||
      a.pet_name.toLowerCase().includes(paymentKeyword) ||
      (a.customer_name ?? "").toLowerCase().includes(paymentKeyword),
  );

  const recordKeyword = recordSearch.trim().toLowerCase();
  const filteredRecords = records.filter(
    (r) =>
      !recordKeyword ||
      r.pet_name.toLowerCase().includes(recordKeyword) ||
      r.owner_name.toLowerCase().includes(recordKeyword),
  );

  const weekKeys = Array.from({ length: 7 }, (_, i) => addDaysIso(weekStart, i));
  const weekRangeLabel = `${formatDayMonth(weekStart)} - ${formatDayMonth(addDaysIso(weekStart, 6))}`;
  const weekAppointments = appointments.filter((a) => weekKeys.includes(dateOf(a)));
  const scheduleRows = schedulesQuery.data?.doctors ?? [];

  const handleCheckIn = async (appointment: Appointment) => {
    setCheckingInId(appointment.id);
    try {
      await api.post(`/staff/appointments/${appointment.id}/check-in`);
      await queryClient.invalidateQueries({ queryKey: ["nurse", "appointments"] });
      toast.success(`Đã check-in cho bé ${appointment.pet_name}.`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setCheckingInId(null);
    }
  };

  const openPayment = (appointment: Appointment) => {
    setPaymentConfirmed(false);
    setPaymentTarget(appointment);
  };

  const confirmPayment = async () => {
    if (!paymentTarget) return;
    setPaymentSaving(true);
    try {
      await api.post(`/staff/appointments/${paymentTarget.id}/confirm-payment`);
      await queryClient.invalidateQueries({ queryKey: ["nurse", "appointments"] });
      setPaymentTarget(null);
      toast.success("Đã ghi nhận thanh toán tại quầy.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setPaymentSaving(false);
    }
  };

  const nurseFullName = profile?.full_name?.trim() ?? "";
  const nurseDisplayName = nurseFullName ? `Y tá ${nurseFullName}` : "Y tá";
  const nurseAvatarUrl = profile?.avatar_url || "";
  const nurseInitials =
    nurseFullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(-2)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .join("") || "YT";

  const handleSignOut = async () => {
    await signOut();
    void navigate({ to: "/" });
  };

  const EmptyNote = ({ children }: { children: string }) => (
    <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
      {children}
    </p>
  );

  const cardProps = (a: Appointment) => ({
    appointment: a,
    checkingIn: checkingInId === a.id,
    onCheckIn: (target: Appointment) => void handleCheckIn(target),
    onPayment: openPayment,
  });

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
            {/* TODO: API chưa có thông báo cho y tá; hiện nhắc số lịch chờ check-in hôm nay. */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Thông báo"
                  className="relative flex size-11 cursor-pointer items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                >
                  <Bell className="size-5" />
                  {waitingCheckInCount > 0 && (
                    <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-amber-500" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>Thông báo</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {waitingCheckInCount > 0 ? (
                  <DropdownMenuItem
                    className="flex cursor-pointer flex-col items-start gap-1 whitespace-normal"
                    onSelect={() => setActiveTab("home")}
                  >
                    <span className="text-sm font-semibold text-slate-900">
                      {waitingCheckInCount} lịch hẹn hôm nay chờ check-in
                    </span>
                  </DropdownMenuItem>
                ) : (
                  <p className="px-2 py-4 text-center text-sm text-slate-700">
                    Chưa có thông báo nào.
                  </p>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Mở menu tài khoản y tá"
                    className="flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  >
                    {nurseAvatarUrl ? (
                      <img
                        src={nurseAvatarUrl}
                        alt=""
                        referrerPolicy="no-referrer"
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
                  <DropdownMenuItem
                    className="min-h-11 cursor-pointer"
                    onSelect={() => void handleSignOut()}
                  >
                    <LogOut className="mr-2 size-4" />
                    Đăng xuất
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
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
                  "flex min-h-11 shrink-0 cursor-pointer items-center justify-between gap-2 whitespace-nowrap rounded-2xl border px-3 py-3 text-left text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 lg:w-full lg:shrink",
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
          {UI_PREVIEW && !user && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
              Xem thử, chưa đăng nhập: không tải được dữ liệu.
            </p>
          )}

          {activeTab === "home" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: "Lịch hẹn hôm nay",
                    value: todayAppointments.length,
                    tone: "border-slate-200",
                    text: "text-slate-950",
                  },
                  {
                    label: "Chờ check-in hôm nay",
                    value: waitingCheckInCount,
                    tone: "border-teal-100",
                    text: "text-teal-800",
                  },
                  {
                    label: "Chờ thanh toán",
                    value: unpaidAppointments.length,
                    tone: "border-amber-100",
                    text: "text-amber-700",
                  },
                  {
                    label: "Hồ sơ bệnh án",
                    value: records.length,
                    tone: "border-slate-200",
                    text: "text-slate-950",
                  },
                ].map((s) => (
                  <Card
                    key={s.label}
                    className={`rounded-[24px] ${s.tone} bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)]`}
                  >
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-slate-700">{s.label}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className={`text-3xl font-bold tabular-nums ${s.text}`}>
                        {appointmentsLoading ? "–" : s.value}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
                <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                      <BriefcaseMedical className="size-5 text-teal-700" />
                      Lịch hẹn hôm nay
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {appointmentsLoading && (
                      <p className="py-6 text-center text-sm text-slate-700">Đang tải lịch hẹn…</p>
                    )}
                    {appointmentsError && (
                      <EmptyNote>Không tải được lịch hẹn. Vui lòng thử lại sau.</EmptyNote>
                    )}
                    {!appointmentsLoading &&
                      !appointmentsError &&
                      todayAppointments.length === 0 && (
                        <EmptyNote>Hôm nay chưa có lịch hẹn nào.</EmptyNote>
                      )}
                    {todayAppointments.map((item) => (
                      <AppointmentCard key={item.id} {...cardProps(item)} />
                    ))}
                  </CardContent>
                </Card>

                <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                      <CheckCircle2 className="size-5 text-teal-700" />
                      Thao tác nhanh
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    {navItems
                      .filter((n) => n.key !== "home")
                      .map(({ key, label, icon: Icon }) => (
                        <Button
                          key={key}
                          variant="secondary"
                          className="min-h-11 justify-start rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                          onClick={() => setActiveTab(key)}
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
                <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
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
                      className="h-11 border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="nurse-appointment-from"
                      className="mb-2 block text-sm font-medium text-slate-800"
                    >
                      Từ ngày
                    </label>
                    <Input
                      id="nurse-appointment-from"
                      type="date"
                      value={appointmentFrom}
                      onChange={(event) => setAppointmentFrom(event.target.value)}
                      className="h-11 border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="nurse-appointment-to"
                      className="mb-2 block text-sm font-medium text-slate-800"
                    >
                      Đến ngày
                    </label>
                    <Input
                      id="nurse-appointment-to"
                      type="date"
                      value={appointmentTo}
                      onChange={(event) => setAppointmentTo(event.target.value)}
                      className="h-11 border-slate-300 bg-white text-slate-900"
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
                      onChange={(event) =>
                        setAppointmentStatus(event.target.value as AppointmentStatus | "all")
                      }
                      className="flex h-11 w-full cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
                    >
                      <option value="all">Tất cả</option>
                      {Object.entries(APPT_STATUS)
                        .filter(([key]) => key !== "CANCELLED")
                        .map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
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
              {appointmentsError && (
                <EmptyNote>Không tải được lịch hẹn. Vui lòng thử lại sau.</EmptyNote>
              )}
              {!appointmentsLoading && !appointmentsError && appointmentGroups.length === 0 && (
                <EmptyNote>Không có lịch hẹn nào phù hợp.</EmptyNote>
              )}

              {appointmentGroups.map((group) => (
                <section key={group.key} className="space-y-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-700">
                    {formatGroupLabel(group.key)} · {group.items.length} lịch hẹn
                  </h3>
                  {group.items.map((item) => (
                    <AppointmentCard key={item.id} {...cardProps(item)} />
                  ))}
                </section>
              ))}
            </div>
          )}

          {activeTab === "schedule" && (
            <div className="space-y-6">
              <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                  <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                    Lịch làm việc bác sĩ
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label="Tuần trước"
                      onClick={() => setWeekStart((w) => addDaysIso(w, -7))}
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
                      onClick={() => setWeekStart((w) => addDaysIso(w, 7))}
                      className="size-11 border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setWeekStart(mondayOf(today))}
                      className="min-h-11 rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                    >
                      Tuần này
                    </Button>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-700">
                  <span className="flex items-center gap-2">
                    <span className="size-3 rounded-sm border border-teal-300 bg-teal-50" />
                    Lịch hẹn
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="size-3 rounded-sm bg-emerald-200" />
                    Nghỉ đã duyệt
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="size-3 rounded-sm bg-slate-200" />
                    Không làm việc
                  </span>
                </div>
              </div>

              <Card className="overflow-hidden rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <div className="grid min-w-[880px] grid-cols-[160px_repeat(7,minmax(0,1fr))] text-sm">
                      <div className="flex items-center justify-center bg-teal-800 p-3 text-xs font-semibold uppercase tracking-wide text-white">
                        Bác sĩ
                      </div>
                      {weekKeys.map((dateKey, i) => (
                        <div
                          key={dateKey}
                          className={`border-b border-l border-slate-200 p-3 text-center ${dateKey === today ? "bg-teal-50" : "bg-slate-50"}`}
                        >
                          <p className="font-semibold text-slate-950">{weekdayLabels[i]}</p>
                          <p className="text-xs text-slate-700">{formatDayMonth(dateKey)}</p>
                        </div>
                      ))}

                      {scheduleRows.map((row) => (
                        <div key={row.doctorId} className="contents">
                          <div className="flex items-center border-b border-slate-200 bg-white p-3 font-medium text-slate-950">
                            {row.doctorName}
                          </div>
                          {weekKeys.map((dateKey, i) => {
                            const work = row.schedule.find((s) => s.weekday === i + 1);
                            const leaves = row.approvedLeaves.filter(
                              (l) => l.leave_date.slice(0, 10) === dateKey,
                            );
                            const items = weekAppointments.filter(
                              (a) => dateOf(a) === dateKey && a.doctor_id === row.doctorId,
                            );

                            return (
                              <div
                                key={`${row.doctorId}-${dateKey}`}
                                className={`min-h-16 space-y-1 border-b border-l border-slate-200 p-1.5 ${work ? "" : "bg-slate-100"}`}
                              >
                                {work ? (
                                  <p className="px-1 text-[11px] font-medium text-slate-600">
                                    {work.start_time.slice(0, 5)} - {work.end_time.slice(0, 5)}
                                  </p>
                                ) : (
                                  <p className="px-1 text-[11px] text-slate-600">Không làm việc</p>
                                )}
                                {leaves.map((l) => (
                                  <p
                                    key={l.session}
                                    className="rounded-lg bg-emerald-200/70 px-2 py-1 text-[11px] font-semibold text-emerald-950"
                                  >
                                    Nghỉ {(LEAVE_SESSION[l.session] ?? l.session).toLowerCase()}
                                  </p>
                                ))}
                                {items.map((item) => (
                                  <div
                                    key={item.id}
                                    className="rounded-lg border border-teal-200 bg-teal-50 p-2 text-xs text-teal-950"
                                  >
                                    <p className="font-semibold">
                                      {timeOf(item)} · {item.pet_name}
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

              {schedulesQuery.isLoading && canLoad && (
                <p className="py-6 text-center text-sm text-slate-700">Đang tải lịch làm việc…</p>
              )}
              {schedulesQuery.isError && (
                <EmptyNote>Không tải được lịch làm việc. Vui lòng thử lại sau.</EmptyNote>
              )}
              {!schedulesQuery.isLoading &&
                !schedulesQuery.isError &&
                scheduleRows.length === 0 && <EmptyNote>Chưa có bác sĩ đang hoạt động.</EmptyNote>}
              {scheduleRows.length > 0 && weekAppointments.length === 0 && (
                <EmptyNote>Tuần này chưa có lịch hẹn nào.</EmptyNote>
              )}
            </div>
          )}

          {activeTab === "payment" && (
            <div className="space-y-6">
              <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
                <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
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
                      className="h-11 border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs text-slate-700">Tổng cần thu</p>
                    <p className="font-semibold tabular-nums text-slate-950">
                      {formatVND(unpaidTotal)}
                    </p>
                  </div>
                </div>
              </div>

              {appointmentsLoading && (
                <p className="py-10 text-center text-sm text-slate-700">
                  Đang tải danh sách thanh toán…
                </p>
              )}
              {appointmentsError && (
                <EmptyNote>Không tải được danh sách thanh toán. Vui lòng thử lại sau.</EmptyNote>
              )}
              {!appointmentsLoading && !appointmentsError && filteredUnpaid.length === 0 && (
                <EmptyNote>Không có lịch hẹn nào đang chờ thanh toán.</EmptyNote>
              )}

              {filteredUnpaid.map((item) => (
                <AppointmentCard key={item.id} {...cardProps(item)} />
              ))}
            </div>
          )}

          {activeTab === "records" && (
            <div className="space-y-6">
              <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
                <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  Hồ sơ bệnh án
                </h2>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="nurse-record-search"
                      className="mb-2 block text-sm font-medium text-slate-800"
                    >
                      Tìm theo tên thú cưng hoặc chủ
                    </label>
                    <Input
                      id="nurse-record-search"
                      type="search"
                      placeholder="Ví dụ: Milo"
                      value={recordSearch}
                      onChange={(event) => setRecordSearch(event.target.value)}
                      className="h-11 border-slate-300 bg-white text-slate-900"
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
                      {doctors.map((doctor) => (
                        <option key={doctor.id} value={doctor.id}>
                          BS. {doctor.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {(recordSearch || recordDoctor !== "all") && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setRecordSearch("");
                      setRecordDoctor("all");
                    }}
                    className="mt-3 min-h-11 text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                  >
                    Xóa bộ lọc
                  </Button>
                )}
              </div>

              {recordsQuery.isLoading && canLoad && (
                <p className="py-10 text-center text-sm text-slate-700">Đang tải hồ sơ bệnh án…</p>
              )}
              {recordsQuery.isError && (
                <EmptyNote>Không tải được hồ sơ bệnh án. Vui lòng thử lại sau.</EmptyNote>
              )}
              {!recordsQuery.isLoading && !recordsQuery.isError && filteredRecords.length === 0 && (
                <EmptyNote>Không có hồ sơ bệnh án nào phù hợp.</EmptyNote>
              )}

              {filteredRecords.map((record) => (
                <Card
                  key={record.id}
                  className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]"
                >
                  <CardContent className="space-y-3 p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-lg font-semibold text-slate-950">{record.pet_name}</p>
                      <span className="text-sm text-slate-700">Chủ: {record.owner_name}</span>
                      <Badge variant="outline" className={paymentTone[record.payment_status]}>
                        {PAY_STATUS[record.payment_status]}
                      </Badge>
                    </div>
                    <p className="flex items-center gap-2 text-xs text-slate-700">
                      <Clock3 className="size-3.5 text-teal-700" />
                      {formatApiDateTime(record.start_at)} · BS. {record.doctor_name}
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
                        <span className="font-medium">Ghi chú khám:</span>{" "}
                        {record.notes || "Chưa ghi"}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {activeTab === "chat" && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Tư vấn chat
              </h2>
              <ChatInboxPanel />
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
                  <p className="mt-1">Chủ: {paymentTarget.customer_name ?? "Chưa cập nhật"}</p>
                  <p className="mt-1">BS. {paymentTarget.doctor_name}</p>
                  <p className="mt-1">Thời gian: {formatApiDateTime(paymentTarget.start_at)}</p>
                  <p className="mt-3 text-2xl font-bold tabular-nums text-slate-950">
                    {formatVND(paymentTarget.total_amount)}
                  </p>
                </div>

                <label
                  htmlFor="nurse-payment-confirm"
                  className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-slate-800"
                >
                  <Checkbox
                    id="nurse-payment-confirm"
                    checked={paymentConfirmed}
                    onCheckedChange={(checked) => setPaymentConfirmed(checked === true)}
                    className="mt-0.5 border-slate-400"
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
                  disabled={!paymentConfirmed || paymentSaving}
                  onClick={() => void confirmPayment()}
                  className="min-h-11 bg-teal-800 text-white hover:bg-teal-900 disabled:bg-slate-300 disabled:text-slate-600 disabled:opacity-100"
                >
                  {paymentSaving ? "Đang lưu..." : "Xác nhận đã thanh toán"}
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
