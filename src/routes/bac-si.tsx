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
  Mail,
  MapPin,
  MoonStar,
  KeyRound,
  LogOut,
  PawPrint,
  Pencil,
  Phone,
  PlaneTakeoff,
  Printer,
  Stethoscope,
  SunMedium,
  UserRoundCheck,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import defaultDoctorAvatar from "@/FE/assets/doctor-minh-anh.jpg";
import heroPets from "@/FE/assets/hero-pets.jpg";
import petVet from "@/FE/assets/pet-vet.jpg";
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
import { useAuth } from "@/FE/hooks/useAuth";
import { formatDateTime } from "@/FE/lib/format";
import { supabase } from "@/integrations/supabase/client";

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
  status: string;
  pets: { name: string } | null;
  profiles: { full_name: string } | null;
  appointment_services: Array<{ services: { name: string } | null }>;
};

type PetRecordRow = {
  id: string;
  appointment_id: string;
  diagnosis: string;
  prescription: string;
  doctor_note: string;
  is_completed: boolean;
  pets: { name: string; species: string } | null;
  appointments: { scheduled_at: string } | null;
};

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

const getServiceNames = (item: UpcomingAppointment) => {
  const names = item.appointment_services.map((service) => service.services?.name).filter(Boolean);
  return names.length > 0 ? names.join(", ") : "Chưa có dịch vụ";
};

// TODO: xóa dữ liệu giả này khi đã có lịch hẹn thật trong Supabase. Chỉ dùng để xem giao diện.
const buildFakeAppointmentTime = (dayOffset: number, hour: number, minute: number) => {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

const fakeUpcomingAppointments: UpcomingAppointment[] = [
  {
    id: "fake-apt-1",
    scheduled_at: buildFakeAppointmentTime(0, 9, 0),
    status: "confirmed",
    pets: { name: "Milo" },
    profiles: { full_name: "Lan Anh" },
    appointment_services: [{ services: { name: "Khám tổng quát" } }],
  },
  {
    id: "fake-apt-2",
    scheduled_at: buildFakeAppointmentTime(1, 10, 30),
    status: "confirmed",
    pets: { name: "Bánh Bao" },
    profiles: { full_name: "Minh Tú" },
    appointment_services: [{ services: { name: "Tiêm phòng" } }],
  },
];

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

const fallbackQueue: QueueItem[] = [
  {
    id: "APT-2048",
    petName: "Milo",
    ownerName: "Lan Anh",
    scheduledAt: "2026-10-08T09:00:00+07:00",
    status: "confirmed",
    service: "Khám tổng quát",
    priority: "Cao",
  },
  {
    id: "APT-2051",
    petName: "Bánh Bao",
    ownerName: "Minh Tú",
    scheduledAt: "2026-10-08T09:30:00+07:00",
    status: "waiting",
    service: "Tiêm phòng",
    priority: "Trung bình",
  },
  {
    id: "APT-2058",
    petName: "Coco",
    ownerName: "Phúc Anh",
    scheduledAt: "2026-10-08T10:00:00+07:00",
    status: "in-consultation",
    service: "Tái khám",
    priority: "Khẩn cấp",
  },
  {
    id: "APT-2062",
    petName: "Cún Mít",
    ownerName: "Hồng Nhung",
    scheduledAt: "2026-10-08T11:00:00+07:00",
    status: "done",
    service: "Spa & vệ sinh",
    priority: "Thấp",
  },
];

const workDayMap: Record<string, number> = {
  "2026-10-02": 3,
  "2026-10-03": 2,
  "2026-10-05": 4,
  "2026-10-06": 2,
  "2026-10-08": 3,
  "2026-10-09": 5,
  "2026-10-12": 2,
  "2026-10-13": 4,
  "2026-10-15": 3,
  "2026-10-16": 2,
  "2026-10-19": 3,
  "2026-10-20": 2,
  "2026-10-21": 4,
  "2026-10-23": 3,
  "2026-10-26": 2,
  "2026-10-27": 3,
  "2026-10-29": 4,
  "2026-10-30": 2,
};

const leaveDaySet = new Set(["2026-10-07", "2026-10-14", "2026-10-24"]);

const weekdayLabels = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ Nhật"];

const timeSlots = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"];

const shiftLabels: Record<LeaveFormState["shift"], string> = {
  sang: "Sáng",
  chieu: "Chiều",
  "ca-ngay": "Cả ngày",
};

const navItems: { key: TabKey; label: string; icon: typeof House }[] = [
  { key: "home", label: "Trang chủ", icon: House },
  { key: "schedule", label: "Lịch làm việc", icon: CalendarDays },
  { key: "appointments", label: "Lịch hẹn khám bệnh", icon: BriefcaseMedical },
  { key: "pets", label: "Hồ sơ thú cưng", icon: PawPrint },
];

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

export const Route = createFileRoute("/bac-si")({
  head: () => ({
    meta: [
      { title: "Bác sĩ — PetCare Clinic" },
      {
        name: "description",
        content: "Trang quản lý bác sĩ: tổng quan, lịch làm việc, lịch hẹn khám bệnh và đăng ký nghỉ phép.",
      },
    ],
  }),
  component: DoctorPortalPage,
});

function DoctorPortalPage() {
  const { user, profile, loading, hasRole, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [isProfilePage, setIsProfilePage] = useState(false);
  const [profileEditOpen, setProfileEditOpen] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileForm, setProfileForm] = useState({
    full_name: "Minh Anh",
    email: "",
    phone: "",
    address: "",
    avatar_url: "",
  });
  const [selectedScheduleDate, setSelectedScheduleDate] = useState<string>("2026-10-08");
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState<LeaveFormState>({
    date: "2026-10-14",
    shift: "sang",
    reason: "",
  });
  const [leaveRequests, setLeaveRequests] = useState<Array<LeaveFormState & { date: string }>>([
    { date: "2026-10-14", shift: "sang", reason: "Điều trị cá nhân" },
  ]);
  const notifications: NotificationItem[] = [];
  const [appointmentSearch, setAppointmentSearch] = useState("");
  const [appointmentFrom, setAppointmentFrom] = useState("");
  const [appointmentTo, setAppointmentTo] = useState("");
  const [petRecordSearch, setPetRecordSearch] = useState("");
  const [petRecordDate, setPetRecordDate] = useState("");
  const {
    data: petRecords = [],
    isLoading: petRecordsLoading,
    isError: petRecordsError,
  } = useQuery({
    queryKey: ["doctor-pet-records-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("medical_records")
        .select("id,appointment_id,diagnosis,prescription,doctor_note,is_completed,pets(name,species),appointments(scheduled_at)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as PetRecordRow[];
    },
  });
  const {
    data: upcomingAppointments = [],
    isLoading: appointmentsLoading,
    isError: appointmentsError,
  } = useQuery({
    queryKey: ["doctor-appointments"],
    queryFn: async () => {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const { data, error } = await supabase
        .from("appointments")
        .select("id,scheduled_at,status,pets(name),profiles:owner_id(full_name),appointment_services(services(name))")
        .gte("scheduled_at", startOfToday.toISOString())
        .neq("status", "cancelled")
        .order("scheduled_at", { ascending: true });
      if (error) throw error;
      return data as unknown as UpcomingAppointment[];
    },
  });
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ newPassword: "", confirmPassword: "" });
  const [passwordSaving, setPasswordSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setProfileForm({
        full_name: profile.full_name ?? "",
        email: profile.email ?? user?.email ?? "",
        phone: profile.phone ?? "",
        address: profile.address ?? "",
        avatar_url: profile.avatar_url ?? "",
      });
    }
  }, [profile, user?.email]);

  const doctorFullName = profile?.full_name || profileForm.full_name || "Minh Anh";
  const doctorEmail = profile?.email || user?.email || profileForm.email || "Chưa cập nhật";
  const doctorPhone = profile?.phone || profileForm.phone || "Chưa cập nhật";
  const doctorAddress = profile?.address || profileForm.address || "Chưa cập nhật";
  const doctorAvatar = profile?.avatar_url || profileForm.avatar_url || defaultDoctorAvatar;

  const isAppointmentDetail = useRouterState({
    select: (state) => /^\/bac-si\/[^/]+$/.test(state.location.pathname),
  });

  const summary = useMemo(
    () => ({
      total: fallbackQueue.length,
      waiting: fallbackQueue.filter((item) => item.status !== "done").length,
      done: fallbackQueue.filter((item) => item.status === "done").length,
    }),
    [],
  );

  const todayKey = createDateKey(new Date());
  const upcomingWorkDays = Object.keys(workDayMap)
    .filter((key) => key >= todayKey)
    .sort()
    .slice(0, 5);
  const totalScheduledVisits = Object.values(workDayMap).reduce((sum, count) => sum + count, 0);

  const tomorrowKey = createDateKey(addDays(parseDateKey(todayKey), 1));
  const keyword = appointmentSearch.trim().toLowerCase();
  const appointmentSource = upcomingAppointments.length > 0 ? upcomingAppointments : fakeUpcomingAppointments;
  const filteredAppointments = appointmentSource.filter((item) => {
    const dateKey = createDateKey(new Date(item.scheduled_at));
    const matchesName = !keyword || (item.pets?.name ?? "").toLowerCase().includes(keyword);
    const matchesFrom = !appointmentFrom || dateKey >= appointmentFrom;
    const matchesTo = !appointmentTo || dateKey <= appointmentTo;
    return matchesName && matchesFrom && matchesTo;
  });
  const appointmentGroups = filteredAppointments.reduce<Array<{ key: string; items: UpcomingAppointment[] }>>(
    (groups, item) => {
      const key = createDateKey(new Date(item.scheduled_at));
      const lastGroup = groups[groups.length - 1];
      if (lastGroup && lastGroup.key === key) {
        lastGroup.items.push(item);
      } else {
        groups.push({ key, items: [item] });
      }
      return groups;
    },
    [],
  );

  const petRecordKeyword = petRecordSearch.trim().toLowerCase();
  const filteredPetRecords = petRecords.filter((record) => {
    const matchesName = !petRecordKeyword || (record.pets?.name ?? "").toLowerCase().includes(petRecordKeyword);
    const matchesDate =
      !petRecordDate ||
      (record.appointments !== null && createDateKey(new Date(record.appointments.scheduled_at)) === petRecordDate);
    return matchesName && matchesDate;
  });

  const formatGroupLabel = (key: string) => {
    if (key === todayKey) return "Hôm nay";
    if (key === tomorrowKey) return "Ngày mai";
    const date = parseDateKey(key);
    return `${weekdayLabels[(date.getDay() + 6) % 7]}, ${formatDayMonth(date)}/${date.getFullYear()}`;
  };

  if (loading && user) {
    return <div className="px-4 py-24 text-center text-muted-foreground">Đang tải workspace bác sĩ…</div>;
  }

  const canPreview = !user || hasRole("doctor") || hasRole("admin");

  if (user && !canPreview) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-3xl font-bold">Không có quyền truy cập</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Trang này dành riêng cho vai trò bác sĩ hoặc quản trị viên.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <Link to="/">Về trang chủ</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to="/quan-tri">Khu vực nhân viên</Link>
          </Button>
        </div>
      </div>
    );
  }

  const weekStart = getWeekStart(selectedScheduleDate);
  const weekDates = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const weekKeys = weekDates.map((date) => createDateKey(date));
  const weekRangeLabel = `${formatDayMonth(weekStart)} - ${formatDayMonth(addDays(weekStart, 6))}`;
  const weekHasAppointments = fallbackQueue.some((item) => weekKeys.includes(item.scheduledAt.slice(0, 10)));

  const shiftWeek = (weeks: number) => {
    setSelectedScheduleDate(createDateKey(addDays(weekStart, weeks * 7)));
  };

  const openProfileEditor = () => {
    setProfileForm({
      full_name: profile?.full_name ?? doctorFullName,
      email: profile?.email ?? user?.email ?? doctorEmail,
      phone: profile?.phone ?? profileForm.phone,
      address: profile?.address ?? profileForm.address,
      avatar_url: profile?.avatar_url ?? profileForm.avatar_url,
    });
    setProfileEditOpen(true);
  };

  const saveProfile = async () => {
    const updates = {
      full_name: profileForm.full_name.trim(),
      phone: profileForm.phone.trim() || null,
      address: profileForm.address.trim() || null,
      avatar_url: profileForm.avatar_url.trim() || null,
    };

    if (!updates.full_name) {
      toast.error("Vui lòng nhập họ và tên.");
      return;
    }

    setProfileSaving(true);
    try {
      if (user) {
        const { error } = await supabase.from("profiles").update(updates).eq("id", user.id);
        if (error) throw error;
        await refreshProfile();
      }
      setProfileForm((previous) => ({
        ...previous,
        ...updates,
        phone: updates.phone ?? "",
        address: updates.address ?? "",
        avatar_url: updates.avatar_url ?? "",
      }));
      setProfileEditOpen(false);
      toast.success("Đã cập nhật thông tin cá nhân.");
    } catch {
      toast.error("Lưu thất bại, vui lòng thử lại.");
    } finally {
      setProfileSaving(false);
    }
  };

  const savePassword = async () => {
    if (passwordForm.newPassword.length < 6) {
      toast.error("Mật khẩu cần ít nhất 6 ký tự.");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("Mật khẩu xác nhận chưa khớp.");
      return;
    }

    setPasswordSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: passwordForm.newPassword });
      if (error) throw error;
      setPasswordForm({ newPassword: "", confirmPassword: "" });
      setPasswordDialogOpen(false);
      toast.success("Đã đổi mật khẩu.");
    } catch {
      toast.error("Đổi mật khẩu thất bại, vui lòng thử lại.");
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    void navigate({ to: "/" });
  };

  const handleLeaveSubmit = () => {
    setLeaveRequests((previous) => [
      {
        date: leaveForm.date,
        shift: leaveForm.shift,
        reason: leaveForm.reason || "Không có lý do nêu rõ",
      },
      ...previous,
    ]);
    setLeaveDialogOpen(false);
    setLeaveForm({ date: "2026-10-14", shift: "sang", reason: "" });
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
              <p className="font-display text-base font-semibold leading-none tracking-tight text-slate-950">PetCare Clinic</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-slate-600">Doctor portal</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* TODO: nối thông báo thật (lịch nghỉ được duyệt, lịch hẹn mới) khi có API. Hiện chưa có dữ liệu nên danh sách rỗng. */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Thông báo"
                  className="relative flex size-11 cursor-pointer items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                >
                  <Bell className="size-5" />
                  {notifications.length > 0 && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-red-600" />}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>Thông báo</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.length > 0 ? (
                  notifications.map((item) => (
                    <DropdownMenuItem key={item.id} className="flex cursor-pointer flex-col items-start gap-1 whitespace-normal">
                      <span className="text-sm font-semibold text-slate-900">{item.title}</span>
                      <span className="text-xs text-slate-700">{item.description}</span>
                    </DropdownMenuItem>
                  ))
                ) : (
                  <p className="px-2 py-4 text-center text-sm text-slate-700">Chưa có thông báo nào.</p>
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
                <img src={doctorAvatar} alt="" className="size-10 rounded-full object-cover shadow-sm" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="truncate">BS. {doctorFullName}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer"
                onSelect={() => {
                  setIsProfilePage(true);
                  if (isAppointmentDetail) void navigate({ to: "/bac-si" });
                }}
              >
                <UserRoundCheck className="mr-2 size-4" />
                Thông tin cá nhân
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer" onSelect={() => setPasswordDialogOpen(true)}>
                <KeyRound className="mr-2 size-4" />
                Thay đổi mật khẩu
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
        <aside className="flex w-full shrink-0 flex-col rounded-[24px] border border-slate-200 bg-white p-3 shadow-[0_18px_45px_rgba(15,23,42,0.07)] sm:rounded-[28px] sm:p-4 lg:sticky lg:top-20 lg:w-[270px] lg:self-start">
          <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
            {navItems.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setActiveTab(key);
                  setIsProfilePage(false);
                  if (isAppointmentDetail) void navigate({ to: "/bac-si" });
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

        </aside>

        <main className="min-w-0 flex-1 space-y-6">
          {isAppointmentDetail ? (
            <Outlet />
          ) : (
            <>

          {isProfilePage && (
            <section className="space-y-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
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
                <Button onClick={openProfileEditor} className="bg-teal-800 text-white hover:bg-teal-900">
                  <Pencil className="mr-2 size-4" />
                  Chỉnh sửa thông tin
                </Button>
              </div>

              <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
                <CardContent className="p-5 sm:p-8">
                  <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
                    <img src={doctorAvatar} alt="" className="size-20 rounded-full object-cover ring-4 ring-teal-50" />
                    <div>
                      <p className="text-2xl font-bold text-slate-950">BS. {doctorFullName}</p>
                      <p className="mt-1 text-sm font-medium text-teal-800">Bác sĩ thú y</p>
                      <p className="mt-2 flex items-center gap-2 text-sm text-slate-700">
                        <span className={`size-2 rounded-full ${user ? "bg-emerald-600" : "bg-slate-500"}`} />
                        {user ? "Đang hoạt động" : "Chế độ xem thử"}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-x-8 gap-y-6 pt-6 sm:grid-cols-2">
                    <div>
                      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                        <UserRoundCheck className="size-4 text-teal-700" /> Họ và tên
                      </p>
                      <p className="mt-2 text-base font-semibold text-slate-950">{doctorFullName}</p>
                    </div>
                    <div>
                      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                        <Mail className="size-4 text-teal-700" /> Email tài khoản
                      </p>
                      <p className="mt-2 break-words text-base font-semibold text-slate-950">{doctorEmail}</p>
                    </div>
                    <div>
                      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                        <Phone className="size-4 text-teal-700" /> Số điện thoại
                      </p>
                      <p className="mt-2 text-base font-semibold text-slate-950">{doctorPhone}</p>
                    </div>
                    <div>
                      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                        <MapPin className="size-4 text-teal-700" /> Địa chỉ
                      </p>
                      <p className="mt-2 text-base font-semibold text-slate-950">{doctorAddress}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </section>
          )}

          {!isProfilePage && activeTab === "home" && (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <figure className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] sm:rounded-[28px]">
                  <img
                    src={heroPets}
                    alt="Chó Golden Retriever và mèo tabby ngồi cạnh nhau trên nền tối"
                    width={1600}
                    height={1104}
                    className="aspect-[16/10] w-full object-cover"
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
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <figcaption className="p-4 text-sm text-slate-700">
                    Khám tổng quát, tiêm phòng và tái khám được sắp xếp theo lịch hẹn.
                  </figcaption>
                </figure>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-slate-700">Tổng ca khám</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-slate-950">{summary.total}</p>
                  </CardContent>
                </Card>
                <Card className="rounded-[24px] border-amber-100 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-slate-700">Đang chờ</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-amber-700">{summary.waiting}</p>
                  </CardContent>
                </Card>
                <Card className="rounded-[24px] border-emerald-100 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-slate-700">Hoàn tất</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-emerald-700">{summary.done}</p>
                  </CardContent>
                </Card>
                <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-slate-700">Ngày làm việc trong tháng</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-slate-950">{Object.keys(workDayMap).length}</p>
                  </CardContent>
                </Card>
                <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-slate-700">Lịch hẹn đã xếp</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-slate-950">{totalScheduledVisits}</p>
                  </CardContent>
                </Card>
                <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-slate-700">Yêu cầu nghỉ phép</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-slate-950">{leaveRequests.length}</p>
                  </CardContent>
                </Card>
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
                      "Xem nhanh tổng quan các ca khám trong ngày để ưu tiên xử lý bệnh nhân theo thứ tự phù hợp.",
                      "Mở hồ sơ bệnh án để kiểm tra tiến độ thực hiện, ghi chú và cập nhật tình trạng thú cưng.",
                      "Theo dõi lịch làm việc để biết ngày nào có ca khám, ngày nghỉ phép, và các lịch trình được sắp xếp sẵn.",
                    ].map((item) => (
                      <div key={item} className="flex gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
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
                      { label: "Ca khám hôm nay", value: "08:00 - 17:00", icon: SunMedium },
                      { label: "Ca chiều", value: "14:00 - 17:00", icon: MoonStar },
                      { label: "Phản hồi bệnh nhân", value: "12 tin nhắn mới", icon: UserRoundCheck },
                    ].map(({ label, value, icon: Icon }) => (
                      <div key={label} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3">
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
                    {fallbackQueue.length > 0 ? (
                      fallbackQueue.map((item) => (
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
                      ))
                    ) : (
                      <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-700">
                        Chưa có lịch hẹn khám nào.
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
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
                            <p className="text-xs text-slate-700">{dateKey.split("-").reverse().join("/")}</p>
                            <p className="font-semibold text-slate-950">{workDayMap[dateKey]} lịch hẹn</p>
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

              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                      <PlaneTakeoff className="size-5 text-teal-700" />
                      Yêu cầu nghỉ phép
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {leaveRequests.length > 0 ? (
                      leaveRequests.map((request, index) => (
                        <div key={`${request.date}-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-semibold text-slate-950">{request.date}</p>
                            <Badge variant="outline" className="uppercase">
                              {request.shift === "sang" ? "Sáng" : request.shift === "chieu" ? "Chiều" : "Cả ngày"}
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

                <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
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
                      onClick={() => {
                        setIsProfilePage(true);
                      }}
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
                  {/* TODO: bổ sung số điện thoại và email phòng khám khi có dữ liệu chính thức. */}
                  <CardContent className="space-y-4 text-sm text-slate-800">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Địa chỉ</p>
                      <p className="mt-1 font-medium text-slate-950">120 Nguyễn Trãi, Thanh Xuân, Hà Nội</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Giờ làm việc trong ngày</p>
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
                    <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">Lịch làm việc</p>
                    <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Thời khóa biểu</h2>
                  </div>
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
                    <span className="min-w-[180px] text-center text-sm font-semibold text-slate-950">Tuần {weekRangeLabel}</span>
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
                    <Button onClick={() => setLeaveDialogOpen(true)} className="min-h-11 rounded-xl bg-teal-800 text-white hover:bg-teal-900">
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
                    Nghỉ phép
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
                      {weekDates.map((date) => {
                        const dateKey = createDateKey(date);
                        const leave = leaveRequests.find((request) => request.date === dateKey);
                        const isLeaveDay = leaveDaySet.has(dateKey) || Boolean(leave);
                        const isWorkDay = Object.hasOwn(workDayMap, dateKey);

                        return (
                          <div
                            key={dateKey}
                            className={`border-b border-l border-slate-200 p-3 text-center ${isLeaveDay ? "bg-emerald-200/70" : "bg-slate-50"}`}
                          >
                            <p className="font-semibold text-slate-950">{weekdayLabels[(date.getDay() + 6) % 7]}</p>
                            <p className="text-xs text-slate-700">{formatDayMonth(date)}</p>
                            {isLeaveDay ? (
                              <div className="mt-1 space-y-1">
                                <p className="text-[11px] font-semibold text-emerald-950">
                                  Nghỉ phép{leave ? ` · ${shiftLabels[leave.shift]}` : ""}
                                </p>
                                <p className="line-clamp-2 text-[11px] text-emerald-950" title={leave?.reason}>
                                  Lý do: {leave?.reason ?? "Chưa ghi lý do"}
                                </p>
                              </div>
                            ) : (
                              <p className="mt-1 text-[11px] font-medium text-slate-600">
                                {isWorkDay ? `${workDayMap[dateKey]} lịch hẹn` : "Không làm việc"}
                              </p>
                            )}
                          </div>
                        );
                      })}

                      {timeSlots.map((slot) => (
                        <Fragment key={slot}>
                          <div className="flex items-center justify-center border-b bg-red-700 p-2 font-semibold text-white">{slot}</div>
                          {weekDates.map((date) => {
                            const dateKey = createDateKey(date);
                            const items = fallbackQueue.filter(
                              (item) => item.scheduledAt.slice(0, 10) === dateKey && item.scheduledAt.slice(11, 16) === slot,
                            );

                            return (
                              <div
                                key={`${slot}-${dateKey}`}
                                className={`min-h-16 space-y-1 border-b border-l border-slate-200 p-1.5 ${leaveDaySet.has(dateKey) || leaveRequests.some((request) => request.date === dateKey) ? "bg-emerald-100/80" : ""}`}
                              >
                                {items.map((item) => (
                                  <div key={item.id} className="rounded-lg border border-teal-200 bg-teal-50 p-2 text-xs text-teal-950">
                                    <p className="font-semibold">{item.petName}</p>
                                    <p className="mt-0.5 truncate">{item.service}</p>
                                  </div>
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
            </div>
          )}


          {!isProfilePage && activeTab === "appointments" && (
            <div className="space-y-6">
              <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
                <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">Lịch hẹn khám bệnh</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Lịch hẹn sắp tới</h2>

                <div className="mt-5 grid gap-4 md:grid-cols-[1fr_200px_200px] md:items-end">
                  <div>
                    <label htmlFor="appointment-search" className="mb-2 block text-sm font-medium text-slate-800">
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
                    <label htmlFor="appointment-from" className="mb-2 block text-sm font-medium text-slate-800">
                      Từ ngày
                    </label>
                    <DateSearchInput
                      id="appointment-from"
                      value={appointmentFrom}
                      onChange={setAppointmentFrom}
                      className="border-slate-300 bg-white text-slate-900"
                    />
                  </div>
                  <div>
                    <label htmlFor="appointment-to" className="mb-2 block text-sm font-medium text-slate-800">
                      Đến ngày
                    </label>
                    <DateSearchInput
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
                    <Card key={item.id} className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                      <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
                        <div className="min-w-0">
                          <p className="text-lg font-semibold text-slate-950">{item.pets?.name ?? "Chưa có tên"}</p>
                          <p className="mt-1 text-sm text-slate-700">
                            {item.profiles?.full_name ?? "Chưa cập nhật"} · {getServiceNames(item)}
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
                            setActiveTab("appointments");
                            void navigate({
                              to: "/bac-si/$appointmentId",
                              params: { appointmentId: item.id },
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
                <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">Hồ sơ thú cưng</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Hồ sơ bệnh án</h2>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div>
                    <label htmlFor="pet-record-search" className="mb-2 block text-sm font-medium text-slate-800">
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
                    <label htmlFor="pet-record-date" className="mb-2 block text-sm font-medium text-slate-800">
                      Tìm theo ngày khám
                    </label>
                    <DateSearchInput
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

              {petRecordsLoading && <p className="py-10 text-center text-sm text-slate-700">Đang tải hồ sơ bệnh án…</p>}

              {!petRecordsLoading && petRecordsError && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Không tải được hồ sơ bệnh án. Vui lòng thử lại sau.
                </p>
              )}

              {!petRecordsLoading && !petRecordsError && filteredPetRecords.length === 0 && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Không có hồ sơ bệnh án nào phù hợp.
                </p>
              )}

              {filteredPetRecords.map((record) => (
                <Card key={record.id} className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                  <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-lg font-semibold text-slate-950">{record.pets?.name ?? "Chưa có tên"}</p>
                        <Badge variant="outline" className="border-slate-300 bg-white text-slate-800">
                          {record.is_completed ? "Hoàn tất" : "Đang theo dõi"}
                        </Badge>
                      </div>
                      <p className="flex items-center gap-2 text-xs text-slate-700">
                        <Clock3 className="size-3.5 text-teal-700" />
                        {record.appointments ? formatDateTime(record.appointments.scheduled_at) : "Không rõ ngày khám"}
                        {record.pets?.species ? ` · ${record.pets.species}` : ""}
                      </p>
                      <p className="text-sm text-slate-800">
                        <span className="font-medium">Chẩn đoán:</span> {record.diagnosis || "Chưa ghi"}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="min-h-11 shrink-0 rounded-xl border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100"
                      onClick={() =>
                        navigate({
                          to: "/bac-si/$appointmentId",
                          params: { appointmentId: record.appointment_id },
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

      <Dialog open={profileEditOpen} onOpenChange={setProfileEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-200 bg-white text-slate-900 sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Chỉnh sửa thông tin cá nhân</DialogTitle>
            <DialogDescription className="text-slate-700">
              Cập nhật thông tin liên hệ và ảnh đại diện của bác sĩ.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div>
              <label htmlFor="doctor-profile-name" className="mb-2 block text-sm font-medium text-slate-800">
                Họ và tên
              </label>
              <Input
                id="doctor-profile-name"
                value={profileForm.full_name}
                onChange={(event) => setProfileForm((previous) => ({ ...previous, full_name: event.target.value }))}
                className="border-slate-300 bg-white text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="doctor-profile-email" className="mb-2 block text-sm font-medium text-slate-800">
                Email tài khoản
              </label>
              <Input
                id="doctor-profile-email"
                value={doctorEmail === "Chưa cập nhật" ? "" : doctorEmail}
                readOnly
                className="border-slate-300 bg-slate-100 text-slate-700"
              />
              <p className="mt-1 text-xs text-slate-600">Email đăng nhập không thể chỉnh sửa tại đây.</p>
            </div>
            <div>
              <label htmlFor="doctor-profile-phone" className="mb-2 block text-sm font-medium text-slate-800">
                Số điện thoại
              </label>
              <Input
                id="doctor-profile-phone"
                type="tel"
                value={profileForm.phone}
                onChange={(event) => setProfileForm((previous) => ({ ...previous, phone: event.target.value }))}
                className="border-slate-300 bg-white text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="doctor-profile-address" className="mb-2 block text-sm font-medium text-slate-800">
                Địa chỉ
              </label>
              <Textarea
                id="doctor-profile-address"
                value={profileForm.address}
                onChange={(event) => setProfileForm((previous) => ({ ...previous, address: event.target.value }))}
                className="min-h-20 border-slate-300 bg-white text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="doctor-profile-avatar" className="mb-2 block text-sm font-medium text-slate-800">
                Đường dẫn ảnh đại diện
              </label>
              <Input
                id="doctor-profile-avatar"
                type="url"
                value={profileForm.avatar_url}
                onChange={(event) => setProfileForm((previous) => ({ ...previous, avatar_url: event.target.value }))}
                placeholder="https://..."
                className="border-slate-300 bg-white text-slate-900"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setProfileEditOpen(false)}
              className="border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200"
            >
              Hủy
            </Button>
            <Button type="button" onClick={() => void saveProfile()} disabled={profileSaving} className="bg-teal-800 text-white hover:bg-teal-900">
              {profileSaving ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-200 bg-white text-slate-900 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Thay đổi mật khẩu</DialogTitle>
            <DialogDescription className="text-slate-700">Mật khẩu mới cần ít nhất 6 ký tự.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div>
              <label htmlFor="doctor-new-password" className="mb-2 block text-sm font-medium text-slate-800">
                Mật khẩu mới
              </label>
              <Input
                id="doctor-new-password"
                type="password"
                autoComplete="new-password"
                value={passwordForm.newPassword}
                onChange={(event) => setPasswordForm((previous) => ({ ...previous, newPassword: event.target.value }))}
                className="border-slate-300 bg-white text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="doctor-confirm-password" className="mb-2 block text-sm font-medium text-slate-800">
                Nhập lại mật khẩu mới
              </label>
              <Input
                id="doctor-confirm-password"
                type="password"
                autoComplete="new-password"
                value={passwordForm.confirmPassword}
                onChange={(event) => setPasswordForm((previous) => ({ ...previous, confirmPassword: event.target.value }))}
                className="border-slate-300 bg-white text-slate-900"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPasswordDialogOpen(false)}
              className="border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200"
            >
              Hủy
            </Button>
            <Button type="button" onClick={() => void savePassword()} disabled={passwordSaving} className="bg-teal-800 text-white hover:bg-teal-900">
              {passwordSaving ? "Đang lưu..." : "Lưu mật khẩu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-200 bg-white text-slate-900 sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Đăng kí lịch nghỉ</DialogTitle>
            <DialogDescription className="text-slate-700">Chọn ngày, ca làm và lý do nghỉ để gửi yêu cầu cho quản lý.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-800">Ngày nghỉ</label>
                <Input
                  type="date"
                  value={leaveForm.date}
                  onChange={(event) => setLeaveForm((previous) => ({ ...previous, date: event.target.value }))}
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
                  <option value="ca-ngay">Cả ngày</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-800">Lý do nghỉ</label>
              <Textarea
                value={leaveForm.reason}
                onChange={(event) => setLeaveForm((previous) => ({ ...previous, reason: event.target.value }))}
                placeholder="Ví dụ: Được nghỉ để chăm sóc gia đình, đi khám sức khỏe cá nhân..."
                className="min-h-[120px] border-slate-300 bg-white text-slate-900 placeholder:text-slate-500"
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              {leaveRequests.length > 0 ? (
                <div className="space-y-2">
                  <p className="font-semibold text-slate-900">Yêu cầu nghỉ gần nhất</p>
                  {leaveRequests.slice(0, 2).map((request, index) => (
                    <div key={`${request.date}-${index}`} className="flex items-center justify-between gap-2">
                      <span>{request.date}</span>
                      <Badge variant="outline" className="uppercase">
                        {request.shift === "sang" ? "Sáng" : request.shift === "chieu" ? "Chiều" : "Cả ngày"}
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
            <Button type="button" variant="secondary" className="border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200" onClick={() => setLeaveDialogOpen(false)}>
              Hủy
            </Button>
            <Button type="button" className="bg-teal-800 text-white hover:bg-teal-900" onClick={handleLeaveSubmit}>
              Gửi đăng kí
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DoctorPortalPage;
