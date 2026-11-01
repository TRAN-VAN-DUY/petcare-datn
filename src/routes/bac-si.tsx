import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BriefcaseMedical,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  House,
  LogOut,
  MapPin,
  MoonStar,
  PawPrint,
  PlaneTakeoff,
  Printer,
  Stethoscope,
  SunMedium,
  UserRoundCheck,
} from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { toast } from "sonner";
import defaultDoctorAvatar from "@/FE/assets/doctor-minh-anh.jpg";
import heroPets from "@/FE/assets/hero-pets.jpg";
import petVet from "@/FE/assets/pet-vet.jpg";
import { BackendLoginCard } from "@/FE/components/BackendLoginCard";
import { CountUp } from "@/FE/components/CountUp";
import { DoctorNotificationBell } from "@/FE/components/DoctorNotificationBell";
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
import { useBackendSession } from "@/FE/hooks/useBackendSession";
import {
  type AppointmentRow,
  type AppointmentStatus,
  api,
  dateKeyOf,
  type DoctorWeekSchedule,
  timeOf,
} from "@/FE/lib/backend-api";
import { formatDateTime, formatVND } from "@/FE/lib/format";
import { DateField } from "@/FE/components/DateField";
import { formatDateTimeVi, PAYMENT_STATUS_LABEL } from "@/FE/lib/backend-api";
import { formatDateDMY, GENDER_LABEL, petNeuteredLabel, petWeightLabel } from "@/FE/lib/pet-format";

type QueueItem = {
  id: string;
  petName: string;
  ownerName: string;
  scheduledAt: string;
  status: "confirmed" | "waiting" | "in-consultation" | "done";
  service: string;
  priority: string;
};

type UpcomingAppointment = {
  id: string;
  scheduled_at: string;
  status: AppointmentStatus;
  pets: { name: string; species: string } | null;
  profiles: { full_name: string } | null;
};

type NotificationItem = {
  id: string;
  title: string;
  description: string;
};

type TabKey = "home" | "schedule" | "appointments" | "pets";

type LeaveFormState = {
  date: string;
  shift: "sang" | "chieu" | "ca-ngay";
  reason: string;
};

// Popup thông tin lịch hẹn: chủ sở hữu, thông tin thú cưng, thanh toán và ngày giờ khám.
function AppointmentPopup({
  appointment,
  onClose,
}: {
  appointment: AppointmentRow | null;
  onClose: () => void;
}) {
  const fieldClass = "text-xs font-semibold uppercase tracking-wide text-slate-600";
  const valueClass = "mt-1 text-sm text-slate-900";

  return (
    <Dialog open={appointment !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-200 bg-white text-slate-900 sm:max-w-lg">
        {appointment && (
          <>
            <DialogHeader>
              <DialogTitle className="text-xl text-slate-950">
                {appointment.customer_name || "Chưa cập nhật"}
              </DialogTitle>
              <DialogDescription className="text-base font-semibold text-teal-800">
                {appointment.pet_name}
              </DialogDescription>
            </DialogHeader>

            <div className="flex items-center gap-4">
              {appointment.pet_avatar_url ? (
                <img
                  src={appointment.pet_avatar_url}
                  alt={`Ảnh của ${appointment.pet_name}`}
                  width={80}
                  height={80}
                  className="size-20 shrink-0 rounded-2xl object-cover"
                />
              ) : (
                <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                  <PawPrint className="size-8" />
                </div>
              )}
              <div className="grid flex-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className={fieldClass}>Tên bé</p>
                  <p className={valueClass}>{appointment.pet_name}</p>
                </div>
                <div>
                  <p className={fieldClass}>Loài</p>
                  <p className={valueClass}>{appointment.pet_species || "Chưa cập nhật"}</p>
                </div>
                <div>
                  <p className={fieldClass}>Giới tính</p>
                  <p className={valueClass}>
                    {appointment.pet_gender
                      ? GENDER_LABEL[appointment.pet_gender]
                      : "Chưa cập nhật"}
                  </p>
                </div>
                <div>
                  <p className={fieldClass}>Giống</p>
                  <p className={valueClass}>{appointment.pet_breed || "Chưa cập nhật"}</p>
                </div>
                <div>
                  <p className={fieldClass}>Ngày sinh</p>
                  <p className={valueClass}>{formatDateDMY(appointment.pet_birth_date)}</p>
                </div>
                <div>
                  <p className={fieldClass}>Cân nặng</p>
                  <p className={valueClass}>{petWeightLabel(appointment.pet_weight_kg)}</p>
                </div>
                <div>
                  <p className={fieldClass}>Đặc điểm nhận dạng</p>
                  <p className={valueClass}>
                    {appointment.pet_identifying_marks || "Chưa cập nhật"}
                  </p>
                </div>
                <div>
                  <p className={fieldClass}>Triệt sản</p>
                  <p className={valueClass}>{petNeuteredLabel(appointment.pet_is_neutered)}</p>
                </div>
                <div className="sm:col-span-2">
                  <p className={fieldClass}>Ghi chú</p>
                  <p className={`${valueClass} whitespace-pre-line`}>
                    {appointment.pet_note || "Chưa cập nhật"}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <p className={fieldClass}>Thanh toán</p>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <Badge
                    variant="outline"
                    className={
                      appointment.payment_status === "PAID"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-amber-200 bg-amber-50 text-amber-900"
                    }
                  >
                    {PAYMENT_STATUS_LABEL[appointment.payment_status]}
                  </Badge>
                  <span className="text-base font-semibold text-slate-950">
                    {formatVND(appointment.total_amount)}
                  </span>
                </div>
              </div>
              <div>
                <p className={fieldClass}>Ngày giờ khám</p>
                <p className={valueClass}>{formatDateTimeVi(appointment.start_at)}</p>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

const queueStatusMap: Record<AppointmentStatus, QueueItem["status"]> = {
  BOOKED: "confirmed",
  CHECKED_IN: "waiting",
  IN_PROGRESS: "in-consultation",
  COMPLETED: "done",
  CANCELLED: "done",
};

const toQueueItem = (row: AppointmentRow): QueueItem => ({
  id: String(row.id),
  petName: row.pet_name,
  ownerName: row.customer_name,
  scheduledAt: row.start_at,
  status: queueStatusMap[row.status],
  service: row.pet_species,
  priority: "",
});

const toUpcoming = (row: AppointmentRow): UpcomingAppointment => ({
  id: String(row.id),
  scheduled_at: row.start_at,
  status: row.status,
  pets: { name: row.pet_name, species: row.pet_species },
  profiles: { full_name: row.customer_name },
});

const navItems: { key: TabKey; label: string; icon: typeof House }[] = [
  { key: "home", label: "Trang chủ", icon: House },
  { key: "schedule", label: "Lịch làm việc", icon: CalendarDays },
  { key: "appointments", label: "Lịch hẹn khám bệnh", icon: BriefcaseMedical },
  { key: "pets", label: "Hồ sơ thú cưng", icon: PawPrint },
];

const weekdayLabels = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ Nhật"];

const timeSlots = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "12:30",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
];

// Mốc giờ của lịch hẹn: lấy mốc lớn nhất không vượt quá giờ bắt đầu (08:30 -> 08:00, 12:45 -> 12:30).
// Giờ trước 08:00 và sau 16:00 được gộp vào mốc đầu và mốc cuối.
const slotForTime = (time: string) => {
  let slot = timeSlots[0] ?? "08:00";
  timeSlots.forEach((candidate) => {
    if (candidate <= time) slot = candidate;
  });
  return slot;
};

const shiftLabels: Record<LeaveFormState["shift"], string> = {
  sang: "Sáng",
  chieu: "Chiều",
  "ca-ngay": "Cả ngày",
};

const createDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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

const getWeekStart = (key: string) => {
  const date = parseDateKey(key);
  return addDays(date, -((date.getDay() + 6) % 7));
};

const formatDayMonth = (date: Date) =>
  `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;

const TAB_KEYS: TabKey[] = ["home", "schedule", "appointments", "pets"];

export const Route = createFileRoute("/bac-si")({
  // Tab nằm trên URL (?tab=...) để khi mở hồ sơ rồi quay lại vẫn đúng tab cũ.
  validateSearch: (search: Record<string, unknown>): { tab?: TabKey } => {
    const tab = search["tab"] as TabKey;
    return TAB_KEYS.includes(tab) ? { tab } : {};
  },
  head: () => ({
    meta: [
      { title: "Bác sĩ — PetCare Clinic" },
      {
        name: "description",
        content:
          "Trang quản lý bác sĩ: tổng quan, lịch làm việc, lịch hẹn khám bệnh và đăng ký nghỉ phép.",
      },
    ],
  }),
  component: DoctorPortalPage,
});

function DoctorPortalPage() {
  const session = useBackendSession();
  const user = session.user;
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const activeTab = Route.useSearch().tab ?? "home";
  const setActiveTab = (key: TabKey) => void navigate({ to: "/bac-si", search: { tab: key } });
  const [isProfilePage, setIsProfilePage] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [selectedScheduleDate, setSelectedScheduleDate] = useState(() => createDateKey(new Date()));
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState<LeaveFormState>({
    date: createDateKey(addDays(new Date(), 1)),
    shift: "sang",
    reason: "",
  });
  const [appointmentSearch, setAppointmentSearch] = useState("");
  const [appointmentFrom, setAppointmentFrom] = useState("");
  const [appointmentTo, setAppointmentTo] = useState("");
  const [petRecordSearch, setPetRecordSearch] = useState("");
  const [petRecordDate, setPetRecordDate] = useState("");
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentRow | null>(null);
  const isDoctor = user?.role === "DOCTOR";

  const {
    data: appointmentRows = [],
    isLoading: appointmentsLoading,
    isError: appointmentsError,
  } = useQuery({
    queryKey: ["doctor-appointments"],
    enabled: isDoctor,
    queryFn: () => api.get<AppointmentRow[]>("/doctor/appointments"),
  });

  const { data: week } = useQuery({
    queryKey: ["doctor-schedule", selectedScheduleDate],
    enabled: isDoctor,
    queryFn: () =>
      api.get<DoctorWeekSchedule>("/doctor/schedule", { weekStart: selectedScheduleDate }),
  });

  const leaveMutation = useMutation({
    mutationFn: () =>
      api.post("/doctor/leaves", {
        leaveDate: leaveForm.date,
        session: leaveForm.shift === "sang" ? "MORNING" : "AFTERNOON",
        reason: leaveForm.reason.trim(),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["doctor-schedule"] });
      setLeaveDialogOpen(false);
      setLeaveForm((previous) => ({ ...previous, reason: "" }));
      toast.success("Đã gửi yêu cầu nghỉ, chờ quản lý duyệt.");
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : "Gửi yêu cầu thất bại, vui lòng thử lại.",
      ),
  });

  const isAppointmentDetail = useRouterState({
    select: (state) => /^\/bac-si\/[^/]+$/.test(state.location.pathname),
  });

  // Khối trồi lên khi cuộn tới; chạy lại mỗi lần đổi tab.
  useEffect(() => {
    const blocks = document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-visible)");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12 },
    );
    blocks.forEach((block) => observer.observe(block));
    return () => observer.disconnect();
  }, [
    activeTab,
    isProfilePage,
    isAppointmentDetail,
    session.isLoading,
    isDoctor,
    appointmentsLoading,
    week,
  ]);

  if (session.isLoading) {
    return <div className="px-4 py-24 text-center text-slate-700">Đang tải workspace bác sĩ…</div>;
  }

  if (!user) {
    return (
      <BackendLoginCard
        title="Khu vực bác sĩ"
        error={loginError}
        onCredential={(token) => {
          setLoginError(null);
          session.signInWithGoogle(token).catch((error: Error) => setLoginError(error.message));
        }}
      />
    );
  }

  if (!isDoctor) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-3xl font-bold text-slate-950">Không có quyền truy cập</h1>
        <p className="mt-3 text-sm text-slate-700">Trang này dành riêng cho vai trò bác sĩ.</p>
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

  const doctorFullName = user.fullName || "Bác sĩ";
  const doctorEmail = user.email || "Chưa cập nhật";
  const doctorPhone = user.phone || "Chưa cập nhật";
  const doctorAddress = user.address || "Chưa cập nhật";
  const doctorAvatar = user.avatarUrl || defaultDoctorAvatar;

  // Dữ liệu hiển thị lấy từ lịch hẹn của bác sĩ (backend hoặc dữ liệu giả).
  const sortedRows = [...appointmentRows]
    .filter((row) => row.status !== "CANCELLED")
    .sort((a, b) => a.start_at.localeCompare(b.start_at));
  const queue: QueueItem[] = sortedRows.map(toQueueItem);
  const upcomingAppointments: UpcomingAppointment[] = sortedRows.map(toUpcoming);
  const completedRecords = upcomingAppointments.filter((item) => item.status === "COMPLETED");

  const summary = {
    total: queue.length,
    waiting: queue.filter((item) => item.status !== "done").length,
    done: queue.filter((item) => item.status === "done").length,
  };

  const workDayMap: Record<string, number> = {};
  queue.forEach((item) => {
    const key = item.scheduledAt.slice(0, 10);
    workDayMap[key] = (workDayMap[key] ?? 0) + 1;
  });
  const leaveSessionsByDate = new Map<string, Set<string>>();
  week?.approvedLeaves.forEach((leave) => {
    const sessions = leaveSessionsByDate.get(leave.leave_date) ?? new Set<string>();
    sessions.add(leave.session);
    leaveSessionsByDate.set(leave.leave_date, sessions);
  });
  const leaveReasonByDate = new Map<string, string>();
  week?.requests
    .filter((request) => request.status === "APPROVED")
    .forEach((request) => {
      const previous = leaveReasonByDate.get(request.leave_date);
      leaveReasonByDate.set(
        request.leave_date,
        previous ? `${previous}; ${request.reason}` : request.reason,
      );
    });
  const leaveRequests: Array<LeaveFormState & { date: string }> = (week?.requests ?? []).map(
    (request) => ({
      date: request.leave_date,
      shift: request.session === "MORNING" ? "sang" : "chieu",
      reason: request.reason,
    }),
  );

  const todayKey = createDateKey(new Date());
  const tomorrowKey = createDateKey(addDays(parseDateKey(todayKey), 1));
  const upcomingWorkDays = Object.keys(workDayMap)
    .filter((key) => key >= todayKey)
    .sort()
    .slice(0, 5);
  const totalScheduledVisits = Object.values(workDayMap).reduce((sum, count) => sum + count, 0);

  const keyword = appointmentSearch.trim().toLowerCase();
  const filteredAppointments = upcomingAppointments.filter((item) => {
    const dateKey = dateKeyOf(item.scheduled_at);
    const matchesName =
      !keyword ||
      (item.pets?.name ?? "").toLowerCase().includes(keyword) ||
      (item.profiles?.full_name ?? "").toLowerCase().includes(keyword);
    const matchesFrom = !appointmentFrom || dateKey >= appointmentFrom;
    const matchesTo = !appointmentTo || dateKey <= appointmentTo;
    return matchesName && matchesFrom && matchesTo;
  });
  const appointmentGroups = filteredAppointments.reduce<
    Array<{ key: string; items: UpcomingAppointment[] }>
  >((groups, item) => {
    const key = dateKeyOf(item.scheduled_at);
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.key === key) {
      lastGroup.items.push(item);
    } else {
      groups.push({ key, items: [item] });
    }
    return groups;
  }, []);

  const petRecordKeyword = petRecordSearch.trim().toLowerCase();
  const filteredPetRecords = completedRecords.filter((record) => {
    const matchesName =
      !petRecordKeyword || (record.pets?.name ?? "").toLowerCase().includes(petRecordKeyword);
    const matchesDate = !petRecordDate || dateKeyOf(record.scheduled_at) === petRecordDate;
    return matchesName && matchesDate;
  });

  const formatGroupLabel = (key: string) => {
    if (key === todayKey) return "Hôm nay";
    if (key === tomorrowKey) return "Ngày mai";
    const date = parseDateKey(key);
    return `${weekdayLabels[(date.getDay() + 6) % 7]}, ${formatDayMonth(date)}/${date.getFullYear()}`;
  };

  const weekStart = getWeekStart(selectedScheduleDate);
  const weekDates = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const weekKeys = weekDates.map((date) => createDateKey(date));
  const weekRangeLabel = `${formatDayMonth(weekStart)} - ${formatDayMonth(addDays(weekStart, 6))}`;
  const weekHasAppointments = queue.some((item) =>
    weekKeys.includes(item.scheduledAt.slice(0, 10)),
  );

  const shiftWeek = (weeks: number) => {
    setSelectedScheduleDate(createDateKey(addDays(weekStart, weeks * 7)));
  };

  const handleSignOut = async () => {
    await session.signOut();
    void navigate({ to: "/" });
  };

  const handleLeaveSubmit = () => {
    if (!leaveForm.reason.trim()) {
      toast.error("Vui lòng nhập lý do nghỉ.");
      return;
    }
    leaveMutation.mutate();
  };

  return (
    <div className="isolate min-h-screen bg-[radial-gradient(circle_at_12%_0%,_rgba(13,148,136,0.09),_transparent_24%),linear-gradient(to_bottom,_#f7faf9,_#f1f7f5_52%,_#f8faf9)] text-slate-900">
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
            <DoctorNotificationBell />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Mở menu tài khoản bác sĩ"
                  className="flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                >
                  <img
                    src={doctorAvatar}
                    alt=""
                    className="size-10 rounded-full object-cover shadow-sm"
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate">BS. {doctorFullName}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="cursor-pointer"
                  onSelect={() => {
                    setIsProfilePage(true);
                    if (isAppointmentDetail)
                      void navigate({ to: "/bac-si", search: { tab: activeTab } });
                  }}
                >
                  <UserRoundCheck className="mr-2 size-4" />
                  Thông tin cá nhân
                </DropdownMenuItem>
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
        <div className="flex w-full shrink-0 flex-col lg:sticky lg:top-20 lg:w-[270px] lg:self-start">
          <aside className="flex w-full shrink-0 flex-col rounded-[24px] border border-slate-200 bg-white p-3 shadow-[0_18px_45px_rgba(15,23,42,0.07)] sm:rounded-[28px] sm:p-4 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:overflow-x-hidden">
            <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
              {navItems.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setActiveTab(key);
                    setIsProfilePage(false);
                  }}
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

            <div className="dr-side-card relative mt-5 hidden overflow-hidden rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 via-white to-emerald-50 p-4 lg:block">
              <span
                aria-hidden="true"
                className="dr-shimmer pointer-events-none absolute inset-0"
              />
              <div className="relative flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-teal-800">
                  Hôm nay
                </p>
                <span className="relative flex size-2.5" aria-hidden="true">
                  <span className="dr-ping absolute inline-flex size-full rounded-full bg-emerald-400" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
                </span>
              </div>
              <div className="relative mt-3 flex items-end justify-between gap-2">
                <div>
                  <p className="text-3xl font-bold text-slate-950">
                    <CountUp
                      value={
                        queue.filter((item) => item.scheduledAt.slice(0, 10) === todayKey).length
                      }
                    />
                  </p>
                  <p className="text-xs text-slate-700">lịch khám trong ngày</p>
                </div>
                <PawPrint aria-hidden="true" className="dr-float size-10 text-teal-600/70" />
              </div>
              <p className="relative mt-3 text-xs text-slate-700">
                Đang chờ khám:{" "}
                <span className="font-semibold text-slate-950">{summary.waiting}</span>
              </p>
            </div>
          </aside>
          {/* Đường chạy của mèo: bám theo thẻ menu, nằm dưới menu, sau nội dung. */}
          <div
            aria-hidden="true"
            className="pointer-events-none relative mt-4 h-20 overflow-hidden lg:absolute lg:inset-x-0 lg:top-full lg:mt-0 lg:h-28 lg:-z-10"
          >
            <div className="absolute inset-x-0 bottom-7 h-px bg-slate-300/70" />
            <div className="dr-roam absolute bottom-8 left-0 text-slate-400/80">
              <svg
                viewBox="0 0 96 72"
                width={96}
                height={72}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="dr-hop"
              >
                {/* đuôi */}
                <path d="M70 50 C88 50 90 34 82 28" />
                {/* thân */}
                <path d="M22 52 C18 38 28 28 46 28 C62 28 72 38 70 52" />
                {/* đầu và tai */}
                <path d="M26 34 L22 14 L36 24 C40 23 46 23 50 24 L62 14 L60 34" />
                <path d="M26 34 C26 26 34 22 44 22 C54 22 60 26 60 34 C60 42 52 46 44 46 C34 46 26 42 26 34 Z" />
                {/* mắt và mũi */}
                <path d="M36 35 L38 35 M50 35 L52 35" strokeWidth={2.4} />
                <path d="M43 40 L45 40" />
                {/* chân */}
                <path d="M30 52 L30 66 M40 52 L40 66 M56 52 L56 66 M64 52 L64 66" />
              </svg>
            </div>
          </div>
        </div>

        <main key={activeTab} className="dr-enter min-w-0 flex-1 space-y-6">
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
                      className="mb-3 -ml-3 text-slate-700 hover:bg-white hover:text-slate-950"
                    >
                      <ArrowLeft className="mr-2 size-4" />
                      Quay lại
                    </Button>
                    <h1 className="text-3xl font-bold text-slate-950">Thông tin cá nhân</h1>
                    <p className="mt-2 text-sm text-slate-700">Hồ sơ bác sĩ tại PetCare Clinic</p>
                  </div>

                  <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
                    <CardContent className="p-5 sm:p-8">
                      <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
                        <img
                          src={doctorAvatar}
                          alt=""
                          className="size-20 rounded-full object-cover ring-4 ring-teal-50"
                        />
                        <div>
                          <p className="text-2xl font-bold text-slate-950">BS. {doctorFullName}</p>
                          <p className="mt-1 text-sm font-medium text-teal-800">Bác sĩ thú y</p>
                          <p className="mt-2 flex items-center gap-2 text-sm text-slate-700">
                            <span className="size-2 rounded-full bg-emerald-600" />
                            Đang hoạt động
                          </p>
                        </div>
                      </div>

                      <div className="grid gap-x-8 gap-y-6 pt-6 sm:grid-cols-2">
                        <div>
                          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                            <UserRoundCheck className="size-4 text-teal-700" /> Họ và tên
                          </p>
                          <p className="mt-2 text-base font-semibold text-slate-950">
                            {doctorFullName}
                          </p>
                        </div>
                        <div>
                          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                            <CheckCircle2 className="size-4 text-teal-700" /> Email tài khoản
                          </p>
                          <p className="mt-2 break-words text-base font-semibold text-slate-950">
                            {doctorEmail}
                          </p>
                        </div>
                        <div>
                          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                            <Clock3 className="size-4 text-teal-700" /> Số điện thoại
                          </p>
                          <p className="mt-2 text-base font-semibold text-slate-950">
                            {doctorPhone}
                          </p>
                        </div>
                        <div>
                          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                            <MapPin className="size-4 text-teal-700" /> Địa chỉ
                          </p>
                          <p className="mt-2 text-base font-semibold text-slate-950">
                            {doctorAddress}
                          </p>
                        </div>
                      </div>
                      {/* TODO: cho bác sĩ tự cập nhật hồ sơ cá nhân khi backend có API. Hiện chỉ xem. */}
                    </CardContent>
                  </Card>
                </section>
              )}

              {!isProfilePage && activeTab === "home" && (
                <div className="space-y-6">
                  <div className="grid gap-4 md:grid-cols-2" data-reveal>
                    <figure className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] sm:rounded-[28px]">
                      <img
                        src={heroPets}
                        alt="Chó Golden Retriever và mèo tabby ngồi cạnh nhau trên nền tối"
                        width={1600}
                        height={1104}
                        className="aspect-[16/10] w-full object-cover dr-zoom"
                      />
                      <figcaption className="p-4 text-sm text-slate-700">
                        Mỗi bé cưng đều được theo dõi và chăm sóc riêng tại PetCare Clinic.
                      </figcaption>
                    </figure>
                    <figure className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] sm:rounded-[28px]">
                      <img
                        src={petVet}
                        alt="Bác sĩ đang kiểm tra miệng một chú chó con Golden Retriever"
                        width={768}
                        height={512}
                        loading="lazy"
                        className="aspect-[16/10] w-full object-cover dr-zoom"
                      />
                      <figcaption className="p-4 text-sm text-slate-700">
                        Khám tổng quát, tiêm phòng và tái khám được sắp xếp theo lịch hẹn.
                      </figcaption>
                    </figure>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-reveal>
                    <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)] dr-lift">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-slate-700">Tổng ca khám</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-3xl font-bold text-slate-950">
                          <CountUp value={summary.total} />
                        </p>
                      </CardContent>
                    </Card>
                    <Card className="rounded-[24px] border-amber-100 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)] dr-lift">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-slate-700">Đang chờ</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-3xl font-bold text-amber-700">
                          <CountUp value={summary.waiting} />
                        </p>
                      </CardContent>
                    </Card>
                    <Card className="rounded-[24px] border-emerald-100 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)] dr-lift">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-slate-700">Hoàn tất</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-3xl font-bold text-emerald-700">
                          <CountUp value={summary.done} />
                        </p>
                      </CardContent>
                    </Card>
                    <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)] dr-lift">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-slate-700">Ngày có lịch khám</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-3xl font-bold text-slate-950">
                          <CountUp value={Object.keys(workDayMap).length} />
                        </p>
                      </CardContent>
                    </Card>
                    <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)] dr-lift">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-slate-700">Lịch hẹn đã xếp</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-3xl font-bold text-slate-950">
                          <CountUp value={totalScheduledVisits} />
                        </p>
                      </CardContent>
                    </Card>
                    <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)] dr-lift">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-slate-700">Yêu cầu nghỉ phép</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-3xl font-bold text-slate-950">
                          <CountUp value={leaveRequests.length} />
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2" data-reveal>
                    <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                          <FileText className="size-5 text-emerald-600" />
                          Hướng dẫn sử dụng
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {[
                          "Xem nhanh tổng quan các ca khám trong ngày để ưu tiên xử lý bệnh nhân theo thứ tự phù hợp.",
                          "Mở hồ sơ bệnh án để kiểm tra tiến độ thực hiện, ghi chú và cập nhật tình trạng thú cưng.",
                          "Theo dõi lịch làm việc để biết ngày nào có ca khám, ngày nghỉ phép, và các lịch trình được sắp xếp sẵn.",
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

                    <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                          <CalendarClock className="size-5 text-emerald-600" />
                          Tóm tắt nhanh
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {[
                          { label: "Ca làm việc", value: "08:00 - 16:00", icon: SunMedium },
                          {
                            label: "Lịch khám hôm nay",
                            value: `${queue.filter((item) => item.scheduledAt.slice(0, 10) === todayKey).length} lịch hẹn`,
                            icon: MoonStar,
                          },
                          {
                            label: "Đang chờ khám",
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

                  <div className="grid gap-6 lg:grid-cols-2" data-reveal>
                    <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                          <BriefcaseMedical className="size-5 text-teal-700" />
                          Lịch khám sắp tới
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {appointmentsLoading && (
                          <p className="py-6 text-center text-sm text-slate-700">
                            Đang tải lịch hẹn…
                          </p>
                        )}
                        {!appointmentsLoading && appointmentsError && (
                          <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-700">
                            Không tải được lịch hẹn. Vui lòng thử lại sau.
                          </p>
                        )}
                        {!appointmentsLoading && !appointmentsError && queue.length === 0 && (
                          <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-700">
                            Chưa có lịch hẹn khám nào.
                          </p>
                        )}
                        {queue.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-950">
                                {item.petName} · {item.service}
                              </p>
                              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-700">
                                <Clock3 className="size-3.5 text-teal-700" />
                                {formatDateTime(item.scheduledAt)} · Chủ: {item.ownerName}
                              </p>
                            </div>
                            <Badge variant="outline" className="w-fit">
                              {item.status === "confirmed"
                                ? "Đã xác nhận"
                                : item.status === "waiting"
                                  ? "Chờ khám"
                                  : item.status === "in-consultation"
                                    ? "Đang khám"
                                    : "Hoàn tất"}
                            </Badge>
                          </div>
                        ))}
                      </CardContent>
                    </Card>

                    <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                          <CalendarDays className="size-5 text-teal-700" />
                          Ngày làm việc sắp tới
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {upcomingWorkDays.length > 0 ? (
                          upcomingWorkDays.map((dateKey) => (
                            <div
                              key={dateKey}
                              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3"
                            >
                              <div>
                                <p className="text-xs text-slate-700">
                                  {dateKey.split("-").reverse().join("/")}
                                </p>
                                <p className="font-semibold text-slate-950">
                                  {workDayMap[dateKey]} lịch hẹn
                                </p>
                              </div>
                              <Button
                                variant="secondary"
                                size="sm"
                                className="min-h-11 rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                                onClick={() => {
                                  setSelectedScheduleDate(dateKey);
                                  setActiveTab("schedule");
                                }}
                              >
                                Xem lịch
                              </Button>
                            </div>
                          ))
                        ) : (
                          <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-700">
                            Chưa có ngày làm việc nào sắp tới.
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3" data-reveal>
                    <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                          <PlaneTakeoff className="size-5 text-teal-700" />
                          Yêu cầu nghỉ phép
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {leaveRequests.length > 0 ? (
                          leaveRequests.map((request, index) => (
                            <div
                              key={`${request.date}-${index}`}
                              className="rounded-2xl border border-slate-200 bg-slate-50 p-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-semibold text-slate-950">{request.date}</p>
                                <Badge variant="outline" className="uppercase">
                                  {shiftLabels[request.shift]}
                                </Badge>
                              </div>
                              <p className="mt-1 text-sm text-slate-700">{request.reason}</p>
                            </div>
                          ))
                        ) : (
                          <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-700">
                            Chưa có yêu cầu nghỉ phép nào.
                          </p>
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

                    <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                          <Stethoscope className="size-5 text-teal-700" />
                          Thao tác nhanh
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="grid gap-3">
                        <Button
                          variant="secondary"
                          className="min-h-11 justify-start rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                          onClick={() => setActiveTab("appointments")}
                        >
                          <BriefcaseMedical className="mr-2 size-4 text-teal-700" />
                          Xem lịch hẹn khám bệnh
                        </Button>
                        <Button
                          variant="secondary"
                          className="min-h-11 justify-start rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                          onClick={() => setActiveTab("schedule")}
                        >
                          <CalendarDays className="mr-2 size-4 text-teal-700" />
                          Xem lịch làm việc
                        </Button>
                        <Button
                          variant="secondary"
                          className="min-h-11 justify-start rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                          onClick={() => setActiveTab("pets")}
                        >
                          <PawPrint className="mr-2 size-4 text-teal-700" />
                          Xem hồ sơ bé cưng
                        </Button>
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

                    <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                          <MapPin className="size-5 text-teal-700" />
                          Thông tin phòng khám
                        </CardTitle>
                      </CardHeader>
                      {/* TODO: bổ sung số điện thoại và email phòng khám khi có dữ liệu chính thức. */}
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
                            Giờ làm việc trong ngày
                          </p>
                          <p className="mt-1 font-medium text-slate-950">08:00 - 17:00</p>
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
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">
                          Lịch làm việc
                        </p>
                        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                          Thời khóa biểu
                        </h2>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <DateField
                          ariaLabel="Chọn ngày trong tuần"
                          value={selectedScheduleDate}
                          onChange={(value) => {
                            if (value) setSelectedScheduleDate(value);
                          }}
                          className="h-11 w-44 border-slate-300 bg-white text-slate-900"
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
                        <span className="size-3 rounded-sm bg-teal-100" />
                        Giờ khám (ca sáng trước 12:30, ca chiều từ 12:30)
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="size-3 rounded-sm bg-red-100" />
                        Nghỉ phép
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="size-3 rounded-sm border border-teal-300 bg-teal-50" />
                        Lịch hẹn
                      </span>
                    </div>
                  </div>

                  <Card className="overflow-hidden rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                        <div className="grid min-w-[880px] grid-cols-[88px_repeat(7,minmax(0,1fr))] text-sm">
                          <div className="flex items-center justify-center bg-teal-100 p-3 text-xs font-semibold uppercase tracking-wide text-teal-900">
                            Giờ
                          </div>
                          {weekDates.map((date) => {
                            const dateKey = createDateKey(date);
                            const sessions = leaveSessionsByDate.get(dateKey);
                            const isWorkDay =
                              week?.schedule.some(
                                (day) => day.weekday === ((date.getDay() + 6) % 7) + 1,
                              ) ?? false;

                            return (
                              <div
                                key={dateKey}
                                className="border-b border-l border-slate-200 bg-slate-50 p-3 text-center"
                              >
                                <p className="font-semibold text-slate-950">
                                  {weekdayLabels[(date.getDay() + 6) % 7]}
                                </p>
                                <p className="text-xs text-slate-700">{formatDayMonth(date)}</p>
                                {sessions && (
                                  <p className="mt-1 text-[11px] font-semibold text-red-800">
                                    {sessions.size === 2
                                      ? "Nghỉ cả ngày"
                                      : sessions.has("MORNING")
                                        ? "Nghỉ buổi sáng"
                                        : "Nghỉ buổi chiều"}
                                  </p>
                                )}
                                {!sessions && (
                                  <p className="mt-1 text-[11px] font-medium text-slate-600">
                                    {isWorkDay ? "Làm việc" : "Không làm việc"}
                                  </p>
                                )}
                              </div>
                            );
                          })}

                          {timeSlots.map((slot) => (
                            <Fragment key={slot}>
                              <div
                                className={`flex items-center justify-center border-b bg-teal-100 p-2 text-sm font-semibold text-teal-900 ${slot === "12:30" ? "border-t-2 border-t-teal-400" : ""}`}
                              >
                                {slot}
                              </div>
                              {weekDates.map((date) => {
                                const dateKey = createDateKey(date);
                                const sessions = leaveSessionsByDate.get(dateKey);
                                const onLeave =
                                  (Boolean(sessions?.has("MORNING")) && slot < "12:30") ||
                                  (Boolean(sessions?.has("AFTERNOON")) && slot >= "12:30");
                                // Lý do nghỉ hiện ở ô đầu tiên của vùng đỏ: 08:00 nếu nghỉ sáng, 12:30 nếu chỉ nghỉ chiều.
                                const firstLeaveSlot = sessions?.has("MORNING") ? "08:00" : "12:30";
                                const reason = leaveReasonByDate.get(dateKey);
                                // Lịch không đúng mốc giờ (ví dụ 08:30) được xếp vào mốc gần nhất ở phía trước.
                                const items = sortedRows.filter(
                                  (row) =>
                                    dateKeyOf(row.start_at) === dateKey &&
                                    slotForTime(timeOf(row.start_at)) === slot,
                                );

                                return (
                                  <div
                                    key={`${slot}-${dateKey}`}
                                    className={`min-h-14 space-y-1 border-b border-l border-slate-200 p-1.5 ${onLeave ? "bg-red-100/70" : ""}`}
                                  >
                                    {onLeave && reason && slot === firstLeaveSlot && (
                                      <p
                                        className="rounded-md bg-white/70 px-1.5 py-1 text-[11px] font-medium text-red-900"
                                        title={reason}
                                      >
                                        Lý do: {reason}
                                      </p>
                                    )}
                                    {items.map((item) => (
                                      <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setSelectedAppointment(item)}
                                        className="w-full cursor-pointer rounded-lg border border-teal-200 bg-teal-50 p-2 text-left text-xs text-teal-950 transition-colors hover:bg-teal-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                                      >
                                        <p className="font-semibold">{item.pet_name}</p>
                                        <p className="mt-0.5 truncate">
                                          {timeOf(item.start_at)} · {item.customer_name}
                                        </p>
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

                  {!weekHasAppointments && (
                    <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                      Tuần này chưa có lịch hẹn nào.
                    </p>
                  )}

                  <AppointmentPopup
                    appointment={selectedAppointment}
                    onClose={() => setSelectedAppointment(null)}
                  />
                </div>
              )}

              {!isProfilePage && activeTab === "appointments" && (
                <div className="space-y-6">
                  <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
                    <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">
                      Lịch hẹn khám bệnh
                    </p>
                    <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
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
                          className="border-slate-300 bg-white text-slate-900"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="appointment-from"
                          className="mb-2 block text-sm font-medium text-slate-800"
                        >
                          Từ ngày
                        </label>
                        <DateField
                          id="appointment-from"
                          value={appointmentFrom}
                          onChange={setAppointmentFrom}
                          className="border-slate-300 bg-white text-slate-900"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="appointment-to"
                          className="mb-2 block text-sm font-medium text-slate-800"
                        >
                          Đến ngày
                        </label>
                        <DateField
                          id="appointment-to"
                          value={appointmentTo}
                          onChange={setAppointmentTo}
                          className="border-slate-300 bg-white text-slate-900"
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
                      Không có lịch hẹn sắp tới nào phù hợp.
                    </p>
                  )}

                  {appointmentGroups.map((group) => (
                    <section key={group.key} className="space-y-3">
                      <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-700">
                        {formatGroupLabel(group.key)} · {group.items.length} lịch hẹn
                      </h3>
                      {group.items.map((item) => (
                        <Card
                          key={item.id}
                          className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift"
                        >
                          <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
                            <div className="min-w-0">
                              <p className="text-lg font-semibold text-slate-950">
                                {item.pets?.name ?? "Chưa có tên"}
                              </p>
                              <p className="mt-1 text-sm text-slate-700">
                                {item.profiles?.full_name ?? "Chưa cập nhật"} ·{" "}
                                {item.pets?.species ?? ""}
                              </p>
                              <p className="mt-2 flex items-center gap-2 text-xs text-slate-700">
                                <Clock3 className="size-3.5 text-teal-700" />
                                {formatDateTime(item.scheduled_at)}
                              </p>
                            </div>
                            <Button
                              variant="secondary"
                              size="sm"
                              className="min-h-11 shrink-0 rounded-xl border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100"
                              onClick={() => {
                                void navigate({
                                  to: "/bac-si/$appointmentId",
                                  params: { appointmentId: item.id },
                                  search: { tab: "appointments" },
                                });
                              }}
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
                    <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">
                      Hồ sơ thú cưng
                    </p>
                    <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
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
                          className="border-slate-300 bg-white text-slate-900"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="pet-record-date"
                          className="mb-2 block text-sm font-medium text-slate-800"
                        >
                          Tìm theo ngày khám
                        </label>
                        <DateField
                          id="pet-record-date"
                          value={petRecordDate}
                          onChange={setPetRecordDate}
                          className="border-slate-300 bg-white text-slate-900"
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

                  {appointmentsLoading && (
                    <p className="py-10 text-center text-sm text-slate-700">
                      Đang tải hồ sơ bệnh án…
                    </p>
                  )}

                  {!appointmentsLoading && appointmentsError && (
                    <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                      Không tải được hồ sơ bệnh án. Vui lòng thử lại sau.
                    </p>
                  )}

                  {!appointmentsLoading &&
                    !appointmentsError &&
                    filteredPetRecords.length === 0 && (
                      <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                        Không có hồ sơ bệnh án nào phù hợp.
                      </p>
                    )}

                  {filteredPetRecords.map((record) => (
                    <Card
                      key={record.id}
                      className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift"
                    >
                      <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-lg font-semibold text-slate-950">
                              {record.pets?.name ?? "Chưa có tên"}
                            </p>
                            <Badge
                              variant="outline"
                              className="border-slate-300 bg-white text-slate-800"
                            >
                              Hoàn tất
                            </Badge>
                          </div>
                          <p className="flex items-center gap-2 text-xs text-slate-700">
                            <Clock3 className="size-3.5 text-teal-700" />
                            {formatDateTime(record.scheduled_at)}
                            {record.pets?.species ? ` · ${record.pets.species}` : ""}
                          </p>
                          <p className="text-sm text-slate-800">
                            Mở hồ sơ để xem tình trạng sức khỏe và ghi chú khám.
                          </p>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="min-h-11 shrink-0 rounded-xl border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100"
                          onClick={() =>
                            navigate({
                              to: "/bac-si/$appointmentId",
                              params: { appointmentId: record.id },
                            })
                          }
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
              Chọn ngày, ca làm và lý do nghỉ để gửi yêu cầu cho quản lý.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid gap-4 md:grid-cols-2" data-reveal>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-800">Ngày nghỉ</label>
                <DateField
                  ariaLabel="Ngày nghỉ"
                  value={leaveForm.date}
                  onChange={(value) => setLeaveForm((previous) => ({ ...previous, date: value }))}
                  className="border-slate-300 bg-white text-slate-900"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-800">Ca</label>
                <select
                  value={leaveForm.shift}
                  onChange={(event) =>
                    setLeaveForm((previous) => ({
                      ...previous,
                      shift: event.target.value as LeaveFormState["shift"],
                    }))
                  }
                  className="flex h-10 w-full cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="sang">Sáng</option>
                  <option value="chieu">Chiều</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-800">Lý do nghỉ</label>
              <Textarea
                value={leaveForm.reason}
                onChange={(event) =>
                  setLeaveForm((previous) => ({ ...previous, reason: event.target.value }))
                }
                placeholder="Ví dụ: Được nghỉ để chăm sóc gia đình, đi khám sức khỏe cá nhân..."
                className="min-h-[120px] border-slate-300 bg-white text-slate-900 placeholder:text-slate-500"
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              {leaveRequests.length > 0 ? (
                <div className="space-y-2">
                  <p className="font-semibold text-slate-900">Yêu cầu nghỉ gần nhất</p>
                  {leaveRequests.slice(0, 2).map((request, index) => (
                    <div
                      key={`${request.date}-${index}`}
                      className="flex items-center justify-between gap-2"
                    >
                      <span>{request.date}</span>
                      <Badge variant="outline" className="uppercase">
                        {shiftLabels[request.shift]}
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
              disabled={leaveMutation.isPending}
              className="min-h-11 bg-teal-800 text-white hover:bg-teal-900"
              onClick={handleLeaveSubmit}
            >
              {leaveMutation.isPending ? "Đang gửi..." : "Gửi đăng ký"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DoctorPortalPage;
