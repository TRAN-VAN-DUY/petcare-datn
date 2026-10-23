import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseMedical,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  House,
  Mail,
  MapPin,
  MoonStar,
  Pencil,
  Phone,
  PlaneTakeoff,
  ShieldCheck,
  Stethoscope,
  SunMedium,
  UserRoundCheck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import defaultDoctorAvatar from "@/FE/assets/doctor-minh-anh.jpg";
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
import { Input } from "@/FE/components/ui/input";
import { Textarea } from "@/FE/components/ui/textarea";
import { useAuth } from "@/FE/hooks/useAuth";
import { formatDateTime } from "@/FE/lib/format";

type QueueItem = {
  id: string;
  petName: string;
  ownerName: string;
  scheduledAt: string;
  status: "confirmed" | "waiting" | "in-consultation" | "done";
  service: string;
  priority: string;
};

type TabKey = "home" | "schedule" | "appointments";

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

const weekdayLabels = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

const navItems: { key: TabKey; label: string; icon: typeof House }[] = [
  { key: "home", label: "Trang chủ", icon: House },
  { key: "schedule", label: "Lịch làm việc", icon: CalendarDays },
  { key: "appointments", label: "Lịch hẹn khám bệnh", icon: BriefcaseMedical },
];

const createDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getCalendarDays = (year: number, monthIndex: number) => {
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<Date | null> = [];

  for (let i = 0; i < startOffset; i += 1) {
    cells.push(null);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, monthIndex, day));
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return cells;
};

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
  const { user, profile, loading, hasRole } = useAuth();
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
  const [displayedMonth, setDisplayedMonth] = useState(() => new Date(2026, 9, 1));
  const [selectedScheduleDate, setSelectedScheduleDate] = useState<string>("2026-10-08");
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState<LeaveFormState>({
    date: "2026-10-14",
    shift: "sang",
    reason: "",
  });
  const [leaveRequests, setLeaveRequests] = useState([
    { date: "2026-10-14", shift: "sang", reason: "Điều trị cá nhân" },
  ]);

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

  if (isAppointmentDetail) {
    return <Outlet />;
  }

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

  const monthDays = getCalendarDays(displayedMonth.getFullYear(), displayedMonth.getMonth());
  const monthLabel = `Tháng ${displayedMonth.getMonth() + 1}/${displayedMonth.getFullYear()}`;
  const selectedDateLabel = selectedScheduleDate
    ? new Intl.DateTimeFormat("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(new Date(`${selectedScheduleDate}T12:00:00`))
    : "";

  const changeCalendarMonth = (offset: number) => {
    const nextMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + offset, 1);
    setDisplayedMonth(nextMonth);
    setSelectedScheduleDate(createDateKey(nextMonth));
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
      // API không cho bác sĩ tự sửa hồ sơ (chỉ Admin sửa qua PUT /admin/staff/{id}).
      // TODO: thêm endpoint cho bác sĩ tự cập nhật thông tin rồi gọi ở đây.
      if (user) {
        toast.info("Thông tin bác sĩ do quản trị viên cập nhật. Thay đổi này chỉ hiện trên máy bạn.");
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
      <div className="mx-auto flex max-w-7xl gap-5 px-4 py-6 sm:px-6 lg:gap-5 lg:px-8">
        <aside className="flex w-full max-w-[270px] shrink-0 flex-col self-stretch rounded-[28px] border border-slate-200 bg-white p-4 shadow-[0_18px_45px_rgba(15,23,42,0.07)] lg:sticky lg:top-6 lg:h-[min(45.5rem,calc(100vh-3rem))]">
          <div className="mb-5 flex items-center gap-3 rounded-2xl bg-slate-900 px-3 py-3 text-white shadow-sm">
            <div className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-emerald-300">
              <Stethoscope className="size-4" />
            </div>
            <div>
              <p className="font-display text-base font-semibold leading-none tracking-tight">PetCare Clinic</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-slate-300">Doctor portal</p>
            </div>
          </div>

          <nav className="space-y-2">
            {navItems.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setActiveTab(key);
                  setIsProfilePage(false);
                }}
                className={[
                  "flex w-full items-center justify-between rounded-2xl border px-3 py-3 text-left text-sm font-medium transition-all duration-200",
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
                <ArrowRight className="size-4 opacity-70" />
              </button>
            ))}
          </nav>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 lg:mt-auto">
            <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">Chăm sóc bệnh nhân</p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              Tiếp nhận, theo dõi và cập nhật hồ sơ bệnh án theo đúng quy trình.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsProfilePage(true)}
            aria-label="Mở thông tin cá nhân bác sĩ"
            className="mt-6 flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 lg:mt-4"
          >
            <img src={doctorAvatar} alt="" className="size-11 shrink-0 rounded-full object-cover shadow-sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">BS. {doctorFullName}</p>
              <p className="flex items-center gap-1.5 truncate text-xs text-slate-700">
                <span className={`size-1.5 rounded-full ${user ? "bg-emerald-500" : "bg-slate-400"}`} />
                {user ? "Đang hoạt động" : "Chế độ xem thử"}
              </p>
            </div>
          </button>
        </aside>

        <main className="flex-1 space-y-6">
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
                <CardContent className="p-6 sm:p-8">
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
              <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
                <Badge variant="secondary" className="mb-3 inline-flex items-center gap-2 bg-teal-50 text-teal-800 ring-1 ring-teal-200">
                  <ShieldCheck className="size-3.5" />
                  Workspace bác sĩ
                </Badge>
                <h1 className="text-4xl font-bold tracking-tight text-slate-950">Trang chủ bác sĩ</h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-700 sm:text-base">
                  Đây là nơi bạn theo dõi ca làm, quản lý lịch hẹn và kiểm tra tiến độ điều trị. Mỗi ngày, hệ thống giúp bạn tập trung vào các nhiệm vụ quan trọng nhất.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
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
            </div>
          )}

          {!isProfilePage && activeTab === "schedule" && (
            <div className="space-y-6">
              <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">Lịch làm việc</p>
                    <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Thời khóa biểu</h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button onClick={() => setLeaveDialogOpen(true)} className="rounded-xl bg-teal-800 text-white hover:bg-teal-900">
                      <PlaneTakeoff className="mr-2 size-4" />
                      Đăng kí lịch nghỉ
                    </Button>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
                <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                  <CardHeader className="flex flex-row items-center justify-between gap-3 pb-4">
                    <CardTitle className="text-xl text-slate-950">{monthLabel}</CardTitle>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        aria-label="Tháng trước"
                        onClick={() => changeCalendarMonth(-1)}
                        className="size-9 border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      >
                        <ChevronLeft className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        aria-label="Tháng sau"
                        onClick={() => changeCalendarMonth(1)}
                        className="size-9 border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      >
                        <ChevronRight className="size-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-700">
                      {weekdayLabels.map((label) => (
                        <div key={label} className="py-2">
                          {label}
                        </div>
                      ))}
                    </div>

                    <div className="mt-2 grid grid-cols-7 gap-2">
                      {monthDays.map((cell, index) => {
                        if (!cell) {
                          return <div key={`empty-${index}`} className="h-24 rounded-2xl border border-dashed border-border/50 bg-transparent" />;
                        }

                        const dateKey = createDateKey(cell);
                        const isWorkDay = Object.hasOwn(workDayMap, dateKey);
                        const isLeaveDay = leaveDaySet.has(dateKey);
                        const isSelected = selectedScheduleDate === dateKey;
                        const count = workDayMap[dateKey] ?? 0;
                        const dayColor = isLeaveDay
                          ? "border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800"
                          : isWorkDay
                            ? "border-red-700 bg-red-700 text-white hover:bg-red-800"
                            : "border-slate-200 bg-white text-slate-800 hover:border-slate-300";

                        return (
                          <button
                            key={dateKey}
                            type="button"
                            onClick={() => setSelectedScheduleDate(dateKey)}
                            className={[
                              "flex h-24 flex-col justify-between rounded-2xl border p-2 text-left transition-all duration-200",
                              dayColor,
                              isSelected && "ring-2 ring-slate-900 ring-offset-1",
                            ].join(" ")}
                          >
                            <span className="text-sm font-semibold">{cell.getDate()}</span>
                            <div className="flex items-center justify-between text-[10px] font-medium">
                              {isLeaveDay && <span>Nghỉ phép</span>}
                              {isWorkDay && <span>{count} buổi</span>}
                              {!isLeaveDay && !isWorkDay && <span className="text-slate-600">Thường</span>}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
                      <CalendarDays className="size-5 text-teal-700" />
                      <span className="text-slate-950">Chi tiết ngày</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-sm text-slate-700">Ngày được chọn</p>
                      <p className="mt-1 text-lg font-semibold text-slate-950">{selectedDateLabel}</p>
                    </div>

                    {Object.hasOwn(workDayMap, selectedScheduleDate) ? (
                      <div className="space-y-3 rounded-2xl border border-red-200 bg-red-50 p-4">
                        <p className="text-sm font-semibold text-red-900">
                          Có {workDayMap[selectedScheduleDate]} buổi khám trong ngày này.
                        </p>
                        <ul className="space-y-2 text-sm text-red-900">
                          <li>• 08:30 · Khám tổng quát - Milo</li>
                          <li>• 10:15 · Tiêm phòng - Bánh Bao</li>
                          <li>• 14:00 · Tái khám - Coco</li>
                        </ul>
                      </div>
                    ) : leaveDaySet.has(selectedScheduleDate) ? (
                      <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                        <p className="text-sm font-semibold text-emerald-900">Ngày nghỉ phép.</p>
                        <p className="text-sm text-emerald-900">Bác sĩ đang nghỉ theo lịch đã đăng ký.</p>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                        Không có lịch làm hoặc nghỉ phép trong ngày này.
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {!isProfilePage && activeTab === "appointments" && (
            <div className="space-y-6">
              <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">Lịch hẹn khám bệnh</p>
                    <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Danh sách bệnh nhân</h2>
                  </div>
                  <Button asChild variant="secondary" className="rounded-xl border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200">
                    <Link to="/quan-tri">Quản lý lịch hẹn</Link>
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                {fallbackQueue.map((item) => (
                  <Card key={item.id} className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                    <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-semibold text-slate-950">{item.petName}</span>
                          <Badge
                            variant="outline"
                            className={
                              item.status === "done"
                                ? "border-slate-300 bg-slate-100 text-slate-900"
                                : item.status === "in-consultation"
                                  ? "border-teal-300 bg-teal-100 text-teal-950"
                                  : item.status === "waiting"
                                    ? "border-amber-300 bg-amber-100 text-amber-950"
                                    : "border-sky-300 bg-sky-100 text-sky-950"
                            }
                          >
                            {item.status === "confirmed"
                              ? "Đã xác nhận"
                              : item.status === "waiting"
                                ? "Chờ khám"
                                : item.status === "in-consultation"
                                  ? "Đang khám"
                                  : "Hoàn tất"}
                          </Badge>
                        </div>
                        <p className="mt-2 text-sm text-slate-700">
                          {item.ownerName} · {item.service}
                        </p>
                        <div className="mt-2 flex items-center gap-2 text-xs text-slate-700">
                          <Clock3 className="size-3.5 text-teal-700" />
                          {formatDateTime(item.scheduledAt)}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right text-sm text-slate-700">
                          <p className="font-semibold text-slate-900">Mức ưu tiên: {item.priority}</p>
                          <p>#{item.id}</p>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="rounded-xl border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100"
                          onClick={() =>
                            navigate({
                              to: "/bac-si/$appointmentId",
                              params: { appointmentId: item.id },
                            })
                          }
                        >
                          Mở hồ sơ
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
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

      <Dialog open={leaveDialogOpen} onOpenChange={setLeaveDialogOpen}>
        <DialogContent className="border-slate-200 bg-white text-slate-900 sm:max-w-xl">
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
                  className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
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
