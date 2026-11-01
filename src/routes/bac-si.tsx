import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BriefcaseMedical,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  House,
  LogOut,
  Mail,
  MapPin,
  MoonStar,
  PawPrint,
  Phone,
  PlaneTakeoff,
  Printer,
  Stethoscope,
  SunMedium,
  UserRoundCheck,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Fragment, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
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
import { Textarea } from "@/FE/components/ui/textarea";
import { UI_PREVIEW } from "@/FE/components/admin/portal-shell";
import { useAuth } from "@/FE/hooks/useAuth";
import { api, errorMessage } from "@/FE/lib/api";
import type {
  Appointment,
  ApprovedLeave,
  LeaveSession,
  LeaveStatus,
  WorkDay,
} from "@/FE/lib/api-types";
import {
  APPT_STATUS,
  LEAVE_SESSION,
  LEAVE_STATE,
  formatApiDateTime,
  todayVN,
} from "@/FE/lib/format";
import { addDaysIso, mondayOf, weekdayOf } from "@/FE/lib/admin-api";

/* ---------- Dữ liệu từ API /doctor/* ---------- */

type MyLeave = {
  id: number;
  leave_date: string;
  session: LeaveSession;
  reason: string;
  status: LeaveStatus;
  reject_reason?: string | null;
};

type MySchedule = {
  weekStart: string;
  schedule?: WorkDay[];
  approvedLeaves?: ApprovedLeave[];
  requests?: MyLeave[];
};

type TabKey = "home" | "schedule" | "appointments" | "pets";

type LeaveFormState = { date: string; session: LeaveSession; reason: string };

// Ô chọn ngày có nút mũi tên bên phải, bấm vào sẽ mở lịch để chọn.
const DateSearchInput = ({
  id,
  ariaLabel,
  value,
  onChange,
  className,
}: {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const openCalendar = () => {
    const input = inputRef.current;
    if (!input) return;
    if (typeof input.showPicker === "function") {
      input.showPicker();
    } else {
      input.focus();
    }
  };

  return (
    <div className="relative">
      <Input
        ref={inputRef}
        id={id}
        type="date"
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`pr-12 [&::-webkit-calendar-picker-indicator]:hidden ${className ?? ""}`}
      />
      <button
        type="button"
        aria-label="Mở lịch chọn ngày"
        onClick={openCalendar}
        className="absolute right-1 top-1/2 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
      >
        <ChevronDown className="size-4" />
      </button>
    </div>
  );
};

const weekdayLabels = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ Nhật"];

// Giờ làm mặc định 08:00 – 16:00: mỗi hàng là một giờ bắt đầu
const timeSlots = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00"];

const navItems: { key: TabKey; label: string; icon: typeof House }[] = [
  { key: "home", label: "Trang chủ", icon: House },
  { key: "schedule", label: "Lịch làm việc", icon: CalendarDays },
  { key: "appointments", label: "Lịch hẹn khám bệnh", icon: BriefcaseMedical },
  { key: "pets", label: "Hồ sơ thú cưng", icon: PawPrint },
];

const leaveTone: Record<LeaveStatus, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-900",
  APPROVED: "border-emerald-200 bg-emerald-50 text-emerald-900",
  REJECTED: "border-slate-300 bg-slate-100 text-slate-700",
};

/** "2026-10-08" → "08/10" */
const formatDayMonth = (key: string) => `${key.slice(8, 10)}/${key.slice(5, 7)}`;
const dateOf = (a: Appointment) => a.start_at.slice(0, 10);
const timeOf = (a: Appointment) => a.start_at.slice(11, 16);
const byStart = (x: Appointment, y: Appointment) => x.start_at.localeCompare(y.start_at);
const isOpen = (a: Appointment) => a.status !== "CANCELLED" && a.status !== "COMPLETED";

export const Route = createFileRoute("/bac-si")({
  head: () => ({
    meta: [
      { title: "Bác sĩ — PetCare Clinic" },
      {
        name: "description",
        content:
          "Trang quản lý bác sĩ: tổng quan, lịch làm việc, lịch hẹn khám bệnh và đăng ký nghỉ phép.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DoctorPortalPage,
});

function DoctorPortalPage() {
  const { user, profile, loading, hasRole, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const today = todayVN();
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [isProfilePage, setIsProfilePage] = useState(false);
  const [selectedScheduleDate, setSelectedScheduleDate] = useState<string>(today);
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  // Đăng ký nghỉ cho tuần sau trở đi: mặc định Thứ 2 tuần sau
  const nextMonday = addDaysIso(mondayOf(today), 7);
  const [leaveForm, setLeaveForm] = useState<LeaveFormState>({
    date: nextMonday,
    session: "MORNING",
    reason: "",
  });
  const [leaveSaving, setLeaveSaving] = useState(false);
  const [appointmentSearch, setAppointmentSearch] = useState("");
  const [appointmentFrom, setAppointmentFrom] = useState("");
  const [appointmentTo, setAppointmentTo] = useState("");
  const [petRecordSearch, setPetRecordSearch] = useState("");
  const [petRecordDate, setPetRecordDate] = useState("");

  // Khu nhân viên luôn dùng bộ màu nền sáng (popup, menu của thư viện UI đọc token này)
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("admin-theme");
    return () => html.classList.remove("admin-theme");
  }, []);

  const isDoctor = hasRole("doctor");
  const canLoad = isDoctor;
  const weekStart = mondayOf(selectedScheduleDate);
  const weekEnd = addDaysIso(weekStart, 6);

  const scheduleQuery = useQuery({
    queryKey: ["doctor", "schedule", weekStart],
    queryFn: () => api.get<MySchedule>("/doctor/schedule", { weekStart }),
    enabled: canLoad,
  });
  // Tuần hiện tại dùng cho thẻ tóm tắt ở trang chủ
  const thisWeekQuery = useQuery({
    queryKey: ["doctor", "schedule", mondayOf(today)],
    queryFn: () => api.get<MySchedule>("/doctor/schedule", { weekStart: mondayOf(today) }),
    enabled: canLoad,
  });
  const upcomingQuery = useQuery({
    queryKey: ["doctor", "appointments", { from: today }],
    queryFn: () => api.get<Appointment[]>("/doctor/appointments", { from: today }),
    enabled: canLoad,
  });
  const weekApptQuery = useQuery({
    queryKey: ["doctor", "appointments", { from: weekStart, to: weekEnd }],
    queryFn: () => api.get<Appointment[]>("/doctor/appointments", { from: weekStart, to: weekEnd }),
    enabled: canLoad && activeTab === "schedule",
  });
  const listFrom = appointmentFrom || today;
  const listQuery = useQuery({
    queryKey: ["doctor", "appointments", { from: listFrom, to: appointmentTo }],
    queryFn: () =>
      api.get<Appointment[]>("/doctor/appointments", { from: listFrom, to: appointmentTo }),
    enabled: canLoad && activeTab === "appointments",
  });
  const recordsQuery = useQuery({
    queryKey: ["doctor", "appointments", { status: "COMPLETED" }],
    queryFn: () => api.get<Appointment[]>("/doctor/appointments", { status: "COMPLETED" }),
    enabled: canLoad && activeTab === "pets",
  });

  const isAppointmentDetail = useRouterState({
    select: (state) => /^\/bac-si\/[^/]+$/.test(state.location.pathname),
  });

  if (loading) {
    return <div className="px-4 py-24 text-center text-slate-700">Đang tải trang bác sĩ…</div>;
  }

  if (!isDoctor && !(UI_PREVIEW && !user)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-3xl font-bold text-slate-950">Trang này dành cho bác sĩ</h1>
        <p className="mt-3 text-sm text-slate-700">
          {user
            ? "Tài khoản của bạn không có quyền bác sĩ."
            : "Bạn đăng nhập bằng tài khoản bác sĩ để tiếp tục."}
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

  const doctorFullName = profile?.full_name || "Bác sĩ";
  const doctorEmail = profile?.email || "Chưa cập nhật";
  const doctorPhone = profile?.phone || "Chưa cập nhật";
  const doctorAddress = profile?.address || "Chưa cập nhật";
  const doctorInitials =
    doctorFullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(-2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "BS";

  const DoctorAvatar = ({ size }: { size: "sm" | "lg" }) =>
    profile?.avatar_url ? (
      <img
        src={profile.avatar_url}
        alt=""
        referrerPolicy="no-referrer"
        className={
          size === "sm"
            ? "size-10 rounded-full object-cover shadow-sm"
            : "size-20 rounded-full object-cover ring-4 ring-teal-50"
        }
      />
    ) : (
      <span
        className={
          size === "sm"
            ? "flex size-10 items-center justify-center rounded-full bg-teal-800 text-sm font-semibold text-white shadow-sm"
            : "flex size-20 items-center justify-center rounded-full bg-teal-800 text-2xl font-semibold text-white ring-4 ring-teal-50"
        }
      >
        {doctorInitials}
      </span>
    );

  /* ---------- Số liệu trang chủ ---------- */
  const upcoming = (upcomingQuery.data ?? []).filter((a) => a.status !== "CANCELLED").sort(byStart);
  const todayList = upcoming.filter((a) => dateOf(a) === today);
  const summary = {
    total: todayList.length,
    waiting: todayList.filter(isOpen).length,
    done: todayList.filter((a) => a.status === "COMPLETED").length,
  };
  const thisWeek = thisWeekQuery.data;
  const workDaysThisWeek = (thisWeek?.schedule ?? []).length;
  const requests = [...(thisWeek?.requests ?? scheduleQuery.data?.requests ?? [])].sort((x, y) =>
    y.leave_date.localeCompare(x.leave_date),
  );
  const pendingLeaves = requests.filter((r) => r.status === "PENDING").length;
  const todayWork = (thisWeek?.schedule ?? []).find((s) => s.weekday === weekdayOf(today));
  const approvedThisWeek = (thisWeek?.approvedLeaves ?? []).length;

  // Các ngày sắp tới có lịch hẹn (đếm số lịch mỗi ngày)
  const upcomingDays = Object.entries(
    upcoming.filter(isOpen).reduce<Record<string, number>>((acc, a) => {
      acc[dateOf(a)] = (acc[dateOf(a)] ?? 0) + 1;
      return acc;
    }, {}),
  )
    .sort(([x], [y]) => x.localeCompare(y))
    .slice(0, 5);

  /* ---------- Lịch hẹn khám bệnh ---------- */
  const tomorrow = addDaysIso(today, 1);
  const keyword = appointmentSearch.trim().toLowerCase();
  const filteredAppointments = (listQuery.data ?? [])
    .filter((a) => a.status !== "CANCELLED")
    .filter((a) => !keyword || a.pet_name.toLowerCase().includes(keyword))
    .sort(byStart);
  const appointmentGroups = filteredAppointments.reduce<
    Array<{ key: string; items: Appointment[] }>
  >((groups, item) => {
    const key = dateOf(item);
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.key === key) lastGroup.items.push(item);
    else groups.push({ key, items: [item] });
    return groups;
  }, []);

  /* ---------- Hồ sơ thú cưng: các lịch hẹn đã khám xong ---------- */
  const petRecordKeyword = petRecordSearch.trim().toLowerCase();
  const filteredPetRecords = (recordsQuery.data ?? [])
    .filter((a) => !petRecordKeyword || a.pet_name.toLowerCase().includes(petRecordKeyword))
    .filter((a) => !petRecordDate || dateOf(a) === petRecordDate)
    .sort((x, y) => y.start_at.localeCompare(x.start_at));

  const formatGroupLabel = (key: string) => {
    if (key === today) return "Hôm nay";
    if (key === tomorrow) return "Ngày mai";
    return `${weekdayLabels[weekdayOf(key) - 1]}, ${formatDayMonth(key)}/${key.slice(0, 4)}`;
  };

  /* ---------- Thời khoá biểu ---------- */
  const schedule = scheduleQuery.data;
  const weekKeys = Array.from({ length: 7 }, (_, i) => addDaysIso(weekStart, i));
  const weekRangeLabel = `${formatDayMonth(weekStart)} - ${formatDayMonth(weekEnd)}`;
  const weekAppointments = (weekApptQuery.data ?? []).filter((a) => a.status !== "CANCELLED");
  const weekRequests = (schedule?.requests ?? []).filter(
    (r) => r.status === "PENDING" && weekKeys.includes(r.leave_date.slice(0, 10)),
  );
  const leaveOn = (dateKey: string) =>
    (schedule?.approvedLeaves ?? []).filter((l) => l.leave_date.slice(0, 10) === dateKey);
  const shiftWeek = (weeks: number) => setSelectedScheduleDate(addDaysIso(weekStart, weeks * 7));

  const goTab = (key: TabKey) => {
    setActiveTab(key);
    setIsProfilePage(false);
    if (isAppointmentDetail) void navigate({ to: "/bac-si" });
  };

  const openAppointment = (id: number) =>
    void navigate({ to: "/bac-si/$appointmentId", params: { appointmentId: String(id) } });

  const handleSignOut = async () => {
    await signOut();
    void navigate({ to: "/" });
  };

  const handleLeaveSubmit = async () => {
    const problem = !leaveForm.date
      ? "Bạn chọn ngày nghỉ."
      : weekdayOf(leaveForm.date) === 7
        ? "Chủ nhật phòng khám đã nghỉ."
        : !leaveForm.reason.trim()
          ? "Bạn ghi lý do nghỉ."
          : "";
    if (problem) {
      toast.error(problem);
      return;
    }
    setLeaveSaving(true);
    try {
      const res = await api.post<{ hasAppointments?: boolean } | null>("/doctor/leaves", {
        leaveDate: leaveForm.date,
        session: leaveForm.session,
        reason: leaveForm.reason.trim(),
      });
      if (res?.hasAppointments) {
        toast.warning("Đã gửi đăng ký. Buổi này đã có lịch hẹn, quản trị viên sẽ cân nhắc.");
      } else {
        toast.success("Đã gửi đăng ký nghỉ, chờ quản trị viên duyệt.");
      }
      setLeaveDialogOpen(false);
      setLeaveForm({ date: nextMonday, session: "MORNING", reason: "" });
      await queryClient.invalidateQueries({ queryKey: ["doctor", "schedule"] });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setLeaveSaving(false);
    }
  };

  const EmptyNote = ({ children }: { children: string }) => (
    <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
      {children}
    </p>
  );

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
                Doctor portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* TODO: API chưa có thông báo cho bác sĩ (chỉ có /me/notifications của khách). */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Thông báo"
                  className="relative flex size-11 cursor-pointer items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                >
                  <Bell className="size-5" />
                  {pendingLeaves > 0 && (
                    <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-amber-500" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>Thông báo</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {pendingLeaves > 0 ? (
                  <DropdownMenuItem
                    className="flex cursor-pointer flex-col items-start gap-1 whitespace-normal"
                    onSelect={() => goTab("home")}
                  >
                    <span className="text-sm font-semibold text-slate-900">
                      {pendingLeaves} đơn nghỉ đang chờ duyệt
                    </span>
                  </DropdownMenuItem>
                ) : (
                  <p className="px-2 py-4 text-center text-sm text-slate-700">
                    Chưa có thông báo nào.
                  </p>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Mở menu tài khoản bác sĩ"
                  className="flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                >
                  <DoctorAvatar size="sm" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate">BS. {doctorFullName}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="min-h-11 cursor-pointer"
                  onSelect={() => {
                    setIsProfilePage(true);
                    if (isAppointmentDetail) void navigate({ to: "/bac-si" });
                  }}
                >
                  <UserRoundCheck className="mr-2 size-4" />
                  Thông tin cá nhân
                </DropdownMenuItem>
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
          </div>
        </div>
      </header>

      <div className="flex w-full flex-col gap-4 px-4 py-4 sm:gap-5 sm:px-6 sm:py-6 lg:flex-row lg:gap-5 lg:px-8">
        <aside className="flex w-full shrink-0 flex-col rounded-[24px] border border-slate-200 bg-white p-3 shadow-[0_18px_45px_rgba(15,23,42,0.07)] sm:rounded-[28px] sm:p-4 lg:sticky lg:top-20 lg:w-[270px] lg:self-start">
          <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
            {navItems.map(({ key, label, icon: Icon }) => {
              const active = activeTab === key && !isProfilePage && !isAppointmentDetail;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => goTab(key)}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "flex min-h-11 shrink-0 cursor-pointer items-center justify-between gap-2 whitespace-nowrap rounded-2xl border px-3 py-3 text-left text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 lg:w-full lg:shrink",
                    active
                      ? "border-teal-200 bg-teal-50 text-teal-900 shadow-[0_8px_18px_rgba(13,148,136,0.10)]"
                      : "border-transparent bg-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-950",
                  ].join(" ")}
                >
                  <span className="flex items-center gap-3">
                    <span className={active ? "text-teal-700" : "text-slate-600"}>
                      <Icon className="size-4" />
                    </span>
                    {label}
                  </span>
                  <ArrowRight className="hidden size-4 opacity-70 lg:block" />
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 space-y-6">
          {UI_PREVIEW && !user && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
              Xem thử, chưa đăng nhập: không tải được dữ liệu.
            </p>
          )}

          {isAppointmentDetail ? (
            <Outlet />
          ) : (
            <>
              {isProfilePage && (
                <section className="space-y-6">
                  <div>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setIsProfilePage(false)}
                      className="-ml-3 mb-3 min-h-11 text-slate-700 hover:bg-white hover:text-slate-950"
                    >
                      <ArrowLeft className="mr-2 size-4" />
                      Quay lại
                    </Button>
                    <h1 className="text-3xl font-bold text-slate-950">Thông tin cá nhân</h1>
                  </div>

                  <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
                    <CardContent className="p-5 sm:p-8">
                      <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
                        <DoctorAvatar size="lg" />
                        <div>
                          <p className="text-2xl font-bold text-slate-950">BS. {doctorFullName}</p>
                          <p className="mt-1 text-sm font-medium text-teal-800">Bác sĩ thú y</p>
                        </div>
                      </div>

                      <div className="grid gap-x-8 gap-y-6 pt-6 sm:grid-cols-2">
                        {[
                          { icon: UserRoundCheck, label: "Họ và tên", value: doctorFullName },
                          { icon: Mail, label: "Email tài khoản", value: doctorEmail },
                          { icon: Phone, label: "Số điện thoại", value: doctorPhone },
                          { icon: MapPin, label: "Địa chỉ", value: doctorAddress },
                        ].map(({ icon: Icon, label, value }) => (
                          <div key={label}>
                            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                              <Icon className="size-4 text-teal-700" /> {label}
                            </p>
                            <p className="mt-2 break-words text-base font-semibold text-slate-950">
                              {value}
                            </p>
                          </div>
                        ))}
                      </div>
                      {/* API chỉ cho quản trị viên sửa hồ sơ nhân viên (PUT /admin/staff/{id}) */}
                      <p className="mt-6 text-sm text-slate-600">
                        Cần đổi thông tin, bạn liên hệ quản trị viên.
                      </p>
                    </CardContent>
                  </Card>
                </section>
              )}

              {!isProfilePage && activeTab === "home" && (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {[
                      {
                        label: "Ca khám hôm nay",
                        value: summary.total,
                        tone: "border-slate-200",
                        text: "text-slate-950",
                      },
                      {
                        label: "Đang chờ",
                        value: summary.waiting,
                        tone: "border-amber-100",
                        text: "text-amber-700",
                      },
                      {
                        label: "Hoàn tất",
                        value: summary.done,
                        tone: "border-emerald-100",
                        text: "text-emerald-700",
                      },
                      {
                        label: "Ngày làm việc tuần này",
                        value: workDaysThisWeek,
                        tone: "border-slate-200",
                        text: "text-slate-950",
                      },
                      {
                        label: "Lịch hẹn sắp tới",
                        value: upcoming.filter(isOpen).length,
                        tone: "border-slate-200",
                        text: "text-slate-950",
                      },
                      {
                        label: "Đơn nghỉ chờ duyệt",
                        value: pendingLeaves,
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
                            {upcomingQuery.isLoading ? "–" : s.value}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                          <FileText className="size-5 text-emerald-600" />
                          Hướng dẫn sử dụng
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {[
                          "Xem nhanh các ca khám trong ngày để xử lý theo đúng giờ hẹn.",
                          "Mở hồ sơ lịch hẹn để tích từng dịch vụ đã làm, ghi chú khám rồi bấm hoàn thành.",
                          "Theo dõi lịch làm việc và đăng ký nghỉ cho tuần sau, tối đa một buổi mỗi tuần.",
                        ].map((item) => (
                          <div
                            key={item}
                            className="flex gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3"
                          >
                            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-teal-700" />
                            <p className="text-sm leading-6 text-slate-700">{item}</p>
                          </div>
                        ))}
                      </CardContent>
                    </Card>

                    <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                          <CalendarClock className="size-5 text-emerald-600" />
                          Tóm tắt nhanh
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {[
                          {
                            label: "Giờ làm hôm nay",
                            value: todayWork
                              ? `${todayWork.start_time.slice(0, 5)} - ${todayWork.end_time.slice(0, 5)}`
                              : "Không làm việc",
                            icon: SunMedium,
                          },
                          {
                            label: "Buổi nghỉ đã duyệt tuần này",
                            value: `${approvedThisWeek} buổi`,
                            icon: MoonStar,
                          },
                          {
                            label: "Ca khám còn lại hôm nay",
                            value: `${summary.waiting} ca`,
                            icon: UserRoundCheck,
                          },
                        ].map(({ label, value, icon: Icon }) => (
                          <div
                            key={label}
                            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                <Icon className="size-4" />
                              </div>
                              <div>
                                <p className="text-xs text-slate-700">{label}</p>
                                <p className="font-medium text-slate-900">{value}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                          <BriefcaseMedical className="size-5 text-teal-700" />
                          Lịch khám sắp tới
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {upcomingQuery.isLoading ? (
                          <p className="py-6 text-center text-sm text-slate-700">Đang tải…</p>
                        ) : upcoming.filter(isOpen).length > 0 ? (
                          upcoming
                            .filter(isOpen)
                            .slice(0, 5)
                            .map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => openAppointment(item.id)}
                                className="flex w-full cursor-pointer flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 sm:flex-row sm:items-center sm:justify-between"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-950">
                                    {item.pet_name} · {item.total_duration} phút
                                  </p>
                                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-700">
                                    <Clock3 className="size-3.5 text-teal-700" />
                                    {formatApiDateTime(item.start_at)} · Chủ: {item.customer_name}
                                  </p>
                                </div>
                                <Badge variant="outline" className="w-fit">
                                  {APPT_STATUS[item.status] ?? item.status}
                                </Badge>
                              </button>
                            ))
                        ) : (
                          <EmptyNote>Chưa có lịch hẹn khám nào.</EmptyNote>
                        )}
                      </CardContent>
                    </Card>

                    <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                          <CalendarDays className="size-5 text-teal-700" />
                          Ngày có lịch hẹn sắp tới
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {upcomingDays.length > 0 ? (
                          upcomingDays.map(([dateKey, count]) => (
                            <div
                              key={dateKey}
                              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3"
                            >
                              <div>
                                <p className="text-xs text-slate-700">
                                  {formatGroupLabel(dateKey)}
                                </p>
                                <p className="font-semibold text-slate-950">{count} lịch hẹn</p>
                              </div>
                              <Button
                                variant="secondary"
                                size="sm"
                                className="min-h-11 rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                                onClick={() => {
                                  setSelectedScheduleDate(dateKey);
                                  goTab("schedule");
                                }}
                              >
                                Xem lịch
                              </Button>
                            </div>
                          ))
                        ) : (
                          <EmptyNote>Chưa có ngày nào có lịch hẹn.</EmptyNote>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                    <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                          <PlaneTakeoff className="size-5 text-teal-700" />
                          Yêu cầu nghỉ phép
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {requests.length > 0 ? (
                          requests.slice(0, 4).map((request) => (
                            <div
                              key={request.id}
                              className="rounded-2xl border border-slate-200 bg-slate-50 p-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="font-semibold text-slate-950">
                                  {formatDayMonth(request.leave_date)}/
                                  {request.leave_date.slice(0, 4)} ·{" "}
                                  {LEAVE_SESSION[request.session]}
                                </p>
                                <Badge variant="outline" className={leaveTone[request.status]}>
                                  {LEAVE_STATE[request.status]}
                                </Badge>
                              </div>
                              <p className="mt-1 text-sm text-slate-700">{request.reason}</p>
                              {request.reject_reason && (
                                <p className="mt-1 text-sm text-red-700">
                                  Lý do từ chối: {request.reject_reason}
                                </p>
                              )}
                            </div>
                          ))
                        ) : (
                          <EmptyNote>Chưa có yêu cầu nghỉ phép nào.</EmptyNote>
                        )}
                        <Button
                          type="button"
                          onClick={() => setLeaveDialogOpen(true)}
                          className="min-h-11 w-full rounded-xl bg-teal-800 text-white hover:bg-teal-900"
                        >
                          <PlaneTakeoff className="mr-2 size-4" />
                          Đăng kí lịch nghỉ
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                          <Stethoscope className="size-5 text-teal-700" />
                          Thao tác nhanh
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="grid gap-3">
                        {[
                          {
                            tab: "appointments" as TabKey,
                            icon: BriefcaseMedical,
                            label: "Xem lịch hẹn khám bệnh",
                          },
                          {
                            tab: "schedule" as TabKey,
                            icon: CalendarDays,
                            label: "Xem lịch làm việc",
                          },
                          { tab: "pets" as TabKey, icon: PawPrint, label: "Xem hồ sơ bé cưng" },
                        ].map(({ tab, icon: Icon, label }) => (
                          <Button
                            key={tab}
                            variant="secondary"
                            className="min-h-11 justify-start rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                            onClick={() => goTab(tab)}
                          >
                            <Icon className="mr-2 size-4 text-teal-700" />
                            {label}
                          </Button>
                        ))}
                        <Button
                          variant="secondary"
                          className="min-h-11 justify-start rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                          onClick={() => setIsProfilePage(true)}
                        >
                          <UserRoundCheck className="mr-2 size-4 text-teal-700" />
                          Thông tin cá nhân
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                          <MapPin className="size-5 text-teal-700" />
                          Thông tin phòng khám
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4 text-sm text-slate-800">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                            Địa chỉ
                          </p>
                          <p className="mt-1 font-medium text-slate-950">
                            120 Nguyễn Trãi, Thanh Xuân, Hà Nội
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                            Giờ làm việc
                          </p>
                          <p className="mt-1 font-medium text-slate-950">
                            Thứ 2 – Thứ 7, 08:00 - 16:00 · Chủ nhật nghỉ
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}

              {!isProfilePage && activeTab === "schedule" && (
                <div className="space-y-6">
                  <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                      <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                        Thời khóa biểu
                      </h2>
                      <div className="flex flex-wrap items-center gap-2">
                        <DateSearchInput
                          ariaLabel="Tìm theo ngày, tháng, năm"
                          value={selectedScheduleDate}
                          onChange={(value) => {
                            if (value) setSelectedScheduleDate(value);
                          }}
                          className="h-11 w-48 border-slate-300 bg-white text-slate-900"
                        />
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
                          onClick={() => window.print()}
                          className="min-h-11 rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                        >
                          <Printer className="mr-2 size-4" />
                          In
                        </Button>
                        <Button
                          onClick={() => setLeaveDialogOpen(true)}
                          className="min-h-11 rounded-xl bg-teal-800 text-white hover:bg-teal-900"
                        >
                          <PlaneTakeoff className="mr-2 size-4" />
                          Đăng kí lịch nghỉ
                        </Button>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-700">
                      <span className="flex items-center gap-2">
                        <span className="size-3 rounded-sm bg-red-700" />
                        Giờ khám
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="size-3 rounded-sm bg-emerald-700" />
                        Nghỉ phép đã duyệt
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="size-3 rounded-sm border border-amber-300 bg-amber-50" />
                        Nghỉ chờ duyệt
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="size-3 rounded-sm border border-teal-300 bg-teal-50" />
                        Lịch hẹn
                      </span>
                    </div>
                  </div>

                  <Card className="overflow-hidden rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <div className="grid min-w-[880px] grid-cols-[88px_repeat(7,minmax(0,1fr))] text-sm">
                          <div className="flex items-center justify-center bg-red-700 p-3 text-xs font-semibold uppercase tracking-wide text-white">
                            Giờ
                          </div>
                          {weekKeys.map((dateKey, i) => {
                            const leaves = leaveOn(dateKey);
                            const pending = weekRequests.filter(
                              (r) => r.leave_date.slice(0, 10) === dateKey,
                            );
                            const work = schedule?.schedule?.find((s) => s.weekday === i + 1);
                            const count = weekAppointments.filter(
                              (a) => dateOf(a) === dateKey,
                            ).length;

                            return (
                              <div
                                key={dateKey}
                                className={`border-b border-l border-slate-200 p-3 text-center ${
                                  leaves.length
                                    ? "bg-emerald-200/70"
                                    : dateKey === today
                                      ? "bg-teal-50"
                                      : "bg-slate-50"
                                }`}
                              >
                                <p className="font-semibold text-slate-950">{weekdayLabels[i]}</p>
                                <p className="text-xs text-slate-700">{formatDayMonth(dateKey)}</p>
                                {leaves.length > 0 ? (
                                  <p className="mt-1 text-[11px] font-semibold text-emerald-950">
                                    Nghỉ{" "}
                                    {leaves
                                      .map((l) =>
                                        (LEAVE_SESSION[l.session] ?? l.session).toLowerCase(),
                                      )
                                      .join(", ")}
                                  </p>
                                ) : pending.length > 0 ? (
                                  <p className="mt-1 text-[11px] font-semibold text-amber-800">
                                    Xin nghỉ{" "}
                                    {(LEAVE_SESSION[pending[0]!.session] ?? "").toLowerCase()} · chờ
                                    duyệt
                                  </p>
                                ) : (
                                  <p className="mt-1 text-[11px] font-medium text-slate-600">
                                    {work
                                      ? count
                                        ? `${count} lịch hẹn`
                                        : `${work.start_time.slice(0, 5)} - ${work.end_time.slice(0, 5)}`
                                      : "Không làm việc"}
                                  </p>
                                )}
                              </div>
                            );
                          })}

                          {timeSlots.map((slot) => (
                            <Fragment key={slot}>
                              <div className="flex items-center justify-center border-b bg-red-700 p-2 font-semibold text-white">
                                {slot}
                              </div>
                              {weekKeys.map((dateKey) => {
                                const items = weekAppointments.filter(
                                  (a) =>
                                    dateOf(a) === dateKey &&
                                    timeOf(a).slice(0, 2) === slot.slice(0, 2),
                                );
                                // Ca sáng 08:00 – 13:00, ca chiều từ 13:00
                                const morning = Number(slot.slice(0, 2)) < 13;
                                const onLeave = leaveOn(dateKey).some(
                                  (l) => l.session === (morning ? "MORNING" : "AFTERNOON"),
                                );

                                return (
                                  <div
                                    key={`${slot}-${dateKey}`}
                                    className={`min-h-16 space-y-1 border-b border-l border-slate-200 p-1.5 ${onLeave ? "bg-emerald-100/80" : ""}`}
                                  >
                                    {items.map((item) => (
                                      <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => openAppointment(item.id)}
                                        className="block w-full cursor-pointer rounded-lg border border-teal-200 bg-teal-50 p-2 text-left text-xs text-teal-950 transition-colors hover:bg-teal-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                                      >
                                        <p className="font-semibold">
                                          {timeOf(item)} · {item.pet_name}
                                        </p>
                                        <p className="mt-0.5 truncate">{item.customer_name}</p>
                                      </button>
                                    ))}
                                  </div>
                                );
                              })}
                            </Fragment>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {scheduleQuery.isError && (
                    <EmptyNote>Không tải được lịch làm việc. Vui lòng thử lại sau.</EmptyNote>
                  )}
                  {!weekApptQuery.isLoading &&
                    !weekApptQuery.isError &&
                    weekAppointments.length === 0 && (
                      <EmptyNote>Tuần này chưa có lịch hẹn nào.</EmptyNote>
                    )}
                </div>
              )}

              {!isProfilePage && activeTab === "appointments" && (
                <div className="space-y-6">
                  <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
                    <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                      Lịch hẹn sắp tới
                    </h2>

                    <div className="mt-5 grid gap-4 md:grid-cols-[1fr_200px_200px] md:items-end">
                      <div>
                        <label
                          htmlFor="appointment-search"
                          className="mb-2 block text-sm font-medium text-slate-800"
                        >
                          Tìm theo tên thú cưng
                        </label>
                        <Input
                          id="appointment-search"
                          type="search"
                          placeholder="Ví dụ: Milo"
                          value={appointmentSearch}
                          onChange={(event) => setAppointmentSearch(event.target.value)}
                          className="h-11 border-slate-300 bg-white text-slate-900"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="appointment-from"
                          className="mb-2 block text-sm font-medium text-slate-800"
                        >
                          Từ ngày
                        </label>
                        <DateSearchInput
                          id="appointment-from"
                          value={appointmentFrom}
                          onChange={setAppointmentFrom}
                          className="h-11 border-slate-300 bg-white text-slate-900"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="appointment-to"
                          className="mb-2 block text-sm font-medium text-slate-800"
                        >
                          Đến ngày
                        </label>
                        <DateSearchInput
                          id="appointment-to"
                          value={appointmentTo}
                          onChange={setAppointmentTo}
                          className="h-11 border-slate-300 bg-white text-slate-900"
                        />
                      </div>
                    </div>

                    {(appointmentSearch || appointmentFrom || appointmentTo) && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                          setAppointmentSearch("");
                          setAppointmentFrom("");
                          setAppointmentTo("");
                        }}
                        className="mt-3 min-h-11 text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                      >
                        Xóa bộ lọc
                      </Button>
                    )}
                  </div>

                  {listQuery.isLoading && canLoad && (
                    <p className="py-10 text-center text-sm text-slate-700">Đang tải lịch hẹn…</p>
                  )}
                  {listQuery.isError && (
                    <EmptyNote>Không tải được lịch hẹn. Vui lòng thử lại sau.</EmptyNote>
                  )}
                  {!listQuery.isLoading && !listQuery.isError && appointmentGroups.length === 0 && (
                    <EmptyNote>Không có lịch hẹn nào phù hợp.</EmptyNote>
                  )}

                  {appointmentGroups.map((group) => (
                    <section key={group.key} className="space-y-3">
                      <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-700">
                        {formatGroupLabel(group.key)} · {group.items.length} lịch hẹn
                      </h3>
                      {group.items.map((item) => (
                        <Card
                          key={item.id}
                          className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]"
                        >
                          <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-lg font-semibold text-slate-950">
                                  {item.pet_name}
                                </p>
                                <Badge variant="outline">
                                  {APPT_STATUS[item.status] ?? item.status}
                                </Badge>
                              </div>
                              <p className="mt-1 text-sm text-slate-700">
                                {item.customer_name} · {item.pet_species} · {item.total_duration}{" "}
                                phút
                              </p>
                              <p className="mt-2 flex items-center gap-2 text-xs text-slate-700">
                                <Clock3 className="size-3.5 text-teal-700" />
                                {formatApiDateTime(item.start_at)}
                              </p>
                            </div>
                            <Button
                              variant="secondary"
                              size="sm"
                              className="min-h-11 shrink-0 rounded-xl border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100"
                              onClick={() => openAppointment(item.id)}
                            >
                              Mở hồ sơ
                            </Button>
                          </CardContent>
                        </Card>
                      ))}
                    </section>
                  ))}
                </div>
              )}

              {!isProfilePage && activeTab === "pets" && (
                <div className="space-y-6">
                  <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
                    <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                      Hồ sơ bệnh án
                    </h2>

                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                      <div>
                        <label
                          htmlFor="pet-record-search"
                          className="mb-2 block text-sm font-medium text-slate-800"
                        >
                          Tìm theo tên thú cưng
                        </label>
                        <Input
                          id="pet-record-search"
                          type="search"
                          placeholder="Ví dụ: Milo"
                          value={petRecordSearch}
                          onChange={(event) => setPetRecordSearch(event.target.value)}
                          className="h-11 border-slate-300 bg-white text-slate-900"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="pet-record-date"
                          className="mb-2 block text-sm font-medium text-slate-800"
                        >
                          Tìm theo ngày khám
                        </label>
                        <DateSearchInput
                          id="pet-record-date"
                          value={petRecordDate}
                          onChange={setPetRecordDate}
                          className="h-11 border-slate-300 bg-white text-slate-900"
                        />
                      </div>
                    </div>

                    {(petRecordSearch || petRecordDate) && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                          setPetRecordSearch("");
                          setPetRecordDate("");
                        }}
                        className="mt-3 min-h-11 text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                      >
                        Xóa bộ lọc
                      </Button>
                    )}
                  </div>

                  {recordsQuery.isLoading && canLoad && (
                    <p className="py-10 text-center text-sm text-slate-700">
                      Đang tải hồ sơ bệnh án…
                    </p>
                  )}
                  {recordsQuery.isError && (
                    <EmptyNote>Không tải được hồ sơ bệnh án. Vui lòng thử lại sau.</EmptyNote>
                  )}
                  {!recordsQuery.isLoading &&
                    !recordsQuery.isError &&
                    filteredPetRecords.length === 0 && (
                      <EmptyNote>Không có hồ sơ bệnh án nào phù hợp.</EmptyNote>
                    )}

                  {filteredPetRecords.map((record) => (
                    <Card
                      key={record.id}
                      className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]"
                    >
                      <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-lg font-semibold text-slate-950">
                              {record.pet_name}
                            </p>
                            <Badge
                              variant="outline"
                              className="border-emerald-200 bg-emerald-50 text-emerald-900"
                            >
                              Hoàn tất
                            </Badge>
                          </div>
                          <p className="flex items-center gap-2 text-xs text-slate-700">
                            <Clock3 className="size-3.5 text-teal-700" />
                            {formatApiDateTime(record.start_at)} · {record.pet_species}
                          </p>
                          <p className="text-sm text-slate-800">Chủ: {record.customer_name}</p>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="min-h-11 shrink-0 rounded-xl border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100"
                          onClick={() => openAppointment(record.id)}
                        >
                          Mở hồ sơ
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <Dialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-200 bg-white text-slate-900 sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Đăng kí lịch nghỉ</DialogTitle>
            <DialogDescription className="text-slate-700">
              Từ tuần sau trở đi, tối đa một buổi mỗi tuần.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label
                  htmlFor="leave-date"
                  className="mb-2 block text-sm font-medium text-slate-800"
                >
                  Ngày nghỉ
                </label>
                <Input
                  id="leave-date"
                  type="date"
                  min={nextMonday}
                  value={leaveForm.date}
                  onChange={(event) =>
                    setLeaveForm((previous) => ({ ...previous, date: event.target.value }))
                  }
                  className="h-11 border-slate-300 bg-white text-slate-900"
                />
              </div>
              <div>
                <label
                  htmlFor="leave-session"
                  className="mb-2 block text-sm font-medium text-slate-800"
                >
                  Buổi
                </label>
                <select
                  id="leave-session"
                  value={leaveForm.session}
                  onChange={(event) =>
                    setLeaveForm((previous) => ({
                      ...previous,
                      session: event.target.value as LeaveSession,
                    }))
                  }
                  className="flex h-11 w-full cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
                >
                  <option value="MORNING">Sáng (08:00 – 13:00)</option>
                  <option value="AFTERNOON">Chiều (từ 13:00)</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="leave-reason"
                className="mb-2 block text-sm font-medium text-slate-800"
              >
                Lý do nghỉ
              </label>
              <Textarea
                id="leave-reason"
                value={leaveForm.reason}
                onChange={(event) =>
                  setLeaveForm((previous) => ({ ...previous, reason: event.target.value }))
                }
                placeholder="Ví dụ: đi khám sức khoẻ, việc gia đình…"
                className="min-h-[120px] border-slate-300 bg-white text-slate-900 placeholder:text-slate-500"
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              {requests.length > 0 ? (
                <div className="space-y-2">
                  <p className="font-semibold text-slate-900">Yêu cầu nghỉ gần nhất</p>
                  {requests.slice(0, 2).map((request) => (
                    <div key={request.id} className="flex items-center justify-between gap-2">
                      <span>
                        {formatDayMonth(request.leave_date)}/{request.leave_date.slice(0, 4)} ·{" "}
                        {LEAVE_SESSION[request.session]}
                      </span>
                      <Badge variant="outline" className={leaveTone[request.status]}>
                        {LEAVE_STATE[request.status]}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p>Chưa có lịch nghỉ nào.</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              className="min-h-11 border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200"
              onClick={() => setLeaveDialogOpen(false)}
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={leaveSaving || !canLoad}
              className="min-h-11 bg-teal-800 text-white hover:bg-teal-900"
              onClick={() => void handleLeaveSubmit()}
            >
              {leaveSaving ? "Đang gửi..." : "Gửi đăng kí"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DoctorPortalPage;
