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
  PawPrint,
  Stethoscope,
  Wallet,
} from "lucide-react";
import { useState } from "react";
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
import { useAuth } from "@/FE/hooks/useAuth";
import { APPOINTMENT_STATUS, PAYMENT_STATUS, formatDateTime, formatVND } from "@/FE/lib/format";
import { supabase } from "@/integrations/supabase/client";

type TabKey = "home" | "appointments" | "schedule" | "payment" | "records";

type NurseAppointment = {
  id: string;
  scheduled_at: string;
  status: string;
  payment_status: string;
  total_amount: number;
  note: string | null;
  doctor_id: string | null;
  pet_id: string;
  pets: { name: string; species: string } | null;
  doctors: { full_name: string } | null;
  profiles: { full_name: string; phone: string | null; email: string } | null;
  appointment_services: Array<{
    id: string;
    is_done: boolean;
    price: number;
    services: { name: string } | null;
  }>;
};

type NurseRecord = {
  id: string;
  appointment_id: string;
  doctor_id: string | null;
  diagnosis: string;
  prescription: string;
  doctor_note: string;
  is_completed: boolean;
  created_at: string;
  pets: { name: string; species: string } | null;
  doctors: { full_name: string } | null;
  appointments: { scheduled_at: string } | null;
};

type DoctorRow = { id: string; full_name: string; is_active: boolean };

const UNASSIGNED_ROW = "unassigned";

// TODO: dữ liệu giả chỉ để test giao diện. Đặt false để quay lại dữ liệu Supabase thật.
const USE_FAKE_DATA = true;

const buildFakeTime = (dayOffset: number, hour: number, minute: number) => {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

const fakeDoctors: DoctorRow[] = [
  { id: "fake-doc-1", full_name: "Minh Anh", is_active: true },
  { id: "fake-doc-2", full_name: "Quốc Huy", is_active: true },
  { id: "fake-doc-3", full_name: "Thu Hà", is_active: true },
];

const buildFakeAppointment = (
  id: string,
  dayOffset: number,
  hour: number,
  minute: number,
  status: string,
  paymentStatus: string,
  pet: { name: string; species: string },
  doctor: DoctorRow | null | undefined,
  ownerName: string,
  serviceName: string,
  price: number,
): NurseAppointment => ({
  id,
  scheduled_at: buildFakeTime(dayOffset, hour, minute),
  status,
  payment_status: paymentStatus,
  total_amount: price,
  note: null,
  doctor_id: doctor?.id ?? null,
  pet_id: `${id}-pet`,
  pets: pet,
  doctors: doctor ? { full_name: doctor.full_name } : null,
  profiles: {
    full_name: ownerName,
    phone: "0900000000",
    email: `${id}@example.com`,
  },
  appointment_services: [
    { id: `${id}-svc`, is_done: status === "completed", price, services: { name: serviceName } },
  ],
});

const fakeAppointments: NurseAppointment[] = [
  buildFakeAppointment(
    "fake-apt-1",
    0,
    9,
    0,
    "confirmed",
    "unpaid",
    { name: "Milo", species: "Chó" },
    fakeDoctors[0],
    "Lan Anh",
    "Khám tổng quát",
    250000,
  ),
  buildFakeAppointment(
    "fake-apt-2",
    0,
    10,
    30,
    "pending",
    "unpaid",
    { name: "Bánh Bao", species: "Mèo" },
    fakeDoctors[1],
    "Minh Tú",
    "Tiêm phòng",
    180000,
  ),
  buildFakeAppointment(
    "fake-apt-3",
    0,
    11,
    0,
    "in_progress",
    "unpaid",
    { name: "Coco", species: "Chó" },
    fakeDoctors[0],
    "Phúc Anh",
    "Tái khám",
    120000,
  ),
  buildFakeAppointment(
    "fake-apt-4",
    0,
    14,
    0,
    "completed",
    "paid",
    { name: "Cún Mít", species: "Chó" },
    fakeDoctors[2],
    "Hồng Nhung",
    "Spa & vệ sinh",
    350000,
  ),
  buildFakeAppointment(
    "fake-apt-5",
    1,
    8,
    30,
    "confirmed",
    "unpaid",
    { name: "Mochi", species: "Chó" },
    null,
    "Hoàng Nam",
    "Tiêm phòng",
    180000,
  ),
  buildFakeAppointment(
    "fake-apt-6",
    1,
    15,
    0,
    "confirmed",
    "paid",
    { name: "Pudding", species: "Mèo" },
    fakeDoctors[1],
    "Đức Huy",
    "Khám da",
    200000,
  ),
  buildFakeAppointment(
    "fake-apt-7",
    -2,
    9,
    30,
    "completed",
    "unpaid",
    { name: "Daisy", species: "Mèo" },
    fakeDoctors[2],
    "Thảo Vy",
    "Khám tổng quát",
    250000,
  ),
  buildFakeAppointment(
    "fake-apt-8",
    2,
    10,
    0,
    "confirmed",
    "unpaid",
    { name: "Bông", species: "Chó" },
    fakeDoctors[0],
    "Thu Trang",
    "Phẫu thuật nhỏ",
    300000,
  ),
];

const fakeRecords: NurseRecord[] = [
  {
    id: "fake-rec-1",
    appointment_id: "fake-apt-4",
    doctor_id: "fake-doc-3",
    diagnosis: "Viêm da nhẹ",
    prescription: "Thuốc bôi ngoài da, 7 ngày",
    doctor_note: "Tái khám sau 1 tuần để kiểm tra vùng da.",
    is_completed: true,
    created_at: buildFakeTime(0, 15, 0),
    pets: { name: "Cún Mít", species: "Chó" },
    doctors: { full_name: "Thu Hà" },
    appointments: { scheduled_at: buildFakeTime(0, 14, 0) },
  },
  {
    id: "fake-rec-2",
    appointment_id: "fake-apt-7",
    doctor_id: "fake-doc-3",
    diagnosis: "Dị ứng thức ăn, theo dõi tiêu hóa",
    prescription: "Thức ăn chuyên biệt, 14 ngày",
    doctor_note: "Theo dõi thêm 2 tuần trước khi đổi thực đơn.",
    is_completed: false,
    created_at: buildFakeTime(-2, 10, 0),
    pets: { name: "Daisy", species: "Mèo" },
    doctors: { full_name: "Thu Hà" },
    appointments: { scheduled_at: buildFakeTime(-2, 9, 30) },
  },
];

const navItems: { key: TabKey; label: string; icon: typeof House }[] = [
  { key: "home", label: "Trang chủ", icon: House },
  { key: "appointments", label: "Lịch hẹn khám bệnh", icon: BriefcaseMedical },
  { key: "schedule", label: "Lịch làm việc bác sĩ", icon: CalendarDays },
  { key: "payment", label: "Thanh toán tại quầy", icon: Wallet },
  { key: "records", label: "Hồ sơ bệnh án", icon: PawPrint },
];

const weekdayLabels = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ Nhật"];

const statusTone: Record<string, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-900",
  confirmed: "border-teal-200 bg-teal-50 text-teal-900",
  in_progress: "border-sky-200 bg-sky-50 text-sky-900",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-900",
  cancelled: "border-slate-300 bg-slate-100 text-slate-700",
};

const paymentTone: Record<string, string> = {
  unpaid: "border-amber-200 bg-amber-50 text-amber-900",
  paid: "border-emerald-200 bg-emerald-50 text-emerald-900",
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

const formatClock = (value: string) => {
  const date = new Date(value);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
};

const getServiceNames = (item: NurseAppointment) => {
  const names = item.appointment_services.map((service) => service.services?.name).filter(Boolean);
  return names.length > 0 ? names.join(", ") : "Chưa có dịch vụ";
};

// Gom các lịch hẹn đã sắp xếp theo thời gian thành nhóm theo ngày.
const groupByDate = <T extends { scheduled_at: string }>(items: T[]) =>
  items.reduce<Array<{ key: string; items: T[] }>>((groups, item) => {
    const key = createDateKey(new Date(item.scheduled_at));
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
  checkingIn,
  onCheckIn,
  onPayment,
}: {
  appointment: NurseAppointment;
  checkingIn: boolean;
  onCheckIn: (appointment: NurseAppointment) => void;
  onPayment: (appointment: NurseAppointment) => void;
}) {
  const canCheckIn = appointment.status === "confirmed";
  const canPay = appointment.payment_status === "unpaid";

  return (
    <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
      <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-lg font-semibold text-slate-950">
              {appointment.pets?.name ?? "Chưa có tên"}
            </p>
            <Badge
              variant="outline"
              className={statusTone[appointment.status] ?? "border-slate-300 text-slate-800"}
            >
              {APPOINTMENT_STATUS[appointment.status] ?? appointment.status}
            </Badge>
            <Badge
              variant="outline"
              className={
                paymentTone[appointment.payment_status] ?? "border-slate-300 text-slate-800"
              }
            >
              {PAYMENT_STATUS[appointment.payment_status] ?? appointment.payment_status}
            </Badge>
          </div>
          <p className="text-sm text-slate-700">
            {appointment.profiles?.full_name ?? "Chưa cập nhật"} · BS.{" "}
            {appointment.doctors?.full_name ?? "Chưa phân công"}
          </p>
          <p className="text-sm text-slate-800">{getServiceNames(appointment)}</p>
          <p className="flex items-center gap-2 text-xs text-slate-700">
            <Clock3 className="size-3.5 text-teal-700" />
            {formatDateTime(appointment.scheduled_at)} · Tổng tiền:{" "}
            {formatVND(appointment.total_amount)}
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
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [appointmentSearch, setAppointmentSearch] = useState("");
  const [appointmentFrom, setAppointmentFrom] = useState("");
  const [appointmentTo, setAppointmentTo] = useState("");
  const [appointmentStatus, setAppointmentStatus] = useState("all");
  const [paymentSearch, setPaymentSearch] = useState("");
  const [recordSearch, setRecordSearch] = useState("");
  const [recordDoctor, setRecordDoctor] = useState("all");
  const [selectedWeekDate, setSelectedWeekDate] = useState(() => createDateKey(new Date()));
  const [checkingInId, setCheckingInId] = useState<string | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<NurseAppointment | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [paymentSaving, setPaymentSaving] = useState(false);

  const {
    data: appointments = [],
    isLoading: appointmentsLoading,
    isError: appointmentsError,
  } = useQuery({
    queryKey: ["nurse-appointments"],
    enabled: USE_FAKE_DATA || Boolean(user),
    staleTime: USE_FAKE_DATA ? Number.POSITIVE_INFINITY : 0,
    queryFn: async () => {
      if (USE_FAKE_DATA) return fakeAppointments;
      const { data, error } = await supabase
        .from("appointments")
        .select(
          "id,scheduled_at,status,payment_status,total_amount,note,doctor_id,pet_id,pets(name,species),doctors(full_name),profiles:owner_id(full_name,phone,email),appointment_services(id,is_done,price,services(name))",
        )
        .neq("status", "cancelled")
        .order("scheduled_at", { ascending: true });
      if (error) throw error;
      return data as unknown as NurseAppointment[];
    },
  });

  const { data: doctors = [], isError: doctorsError } = useQuery({
    queryKey: ["nurse-doctors"],
    enabled: USE_FAKE_DATA || Boolean(user),
    staleTime: USE_FAKE_DATA ? Number.POSITIVE_INFINITY : 0,
    queryFn: async () => {
      if (USE_FAKE_DATA) return fakeDoctors;
      const { data, error } = await supabase
        .from("doctors")
        .select("id,full_name,is_active")
        .eq("is_active", true)
        .order("full_name", { ascending: true });
      if (error) throw error;
      return data as DoctorRow[];
    },
  });

  const {
    data: records = [],
    isLoading: recordsLoading,
    isError: recordsError,
  } = useQuery({
    queryKey: ["nurse-medical-records"],
    enabled: USE_FAKE_DATA || Boolean(user),
    staleTime: USE_FAKE_DATA ? Number.POSITIVE_INFINITY : 0,
    queryFn: async () => {
      if (USE_FAKE_DATA) return fakeRecords;
      const { data, error } = await supabase
        .from("medical_records")
        .select(
          "id,appointment_id,doctor_id,diagnosis,prescription,doctor_note,is_completed,created_at,pets(name,species),doctors(full_name),appointments(scheduled_at)",
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as NurseRecord[];
    },
  });

  if (loading && user) {
    return <div className="px-4 py-24 text-center text-slate-700">Đang tải workspace y tá…</div>;
  }

  const canPreview = !user || hasRole("nurse") || hasRole("admin");

  if (user && !canPreview) {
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
            asChild
            variant="secondary"
            className="min-h-11 border-slate-200 bg-white text-slate-900 hover:bg-slate-100"
          >
            <Link to="/quan-tri">Khu vực nhân viên</Link>
          </Button>
        </div>
      </div>
    );
  }

  const todayKey = createDateKey(new Date());
  const tomorrowKey = createDateKey(addDays(parseDateKey(todayKey), 1));
  const dateKeyOf = (value: string) => createDateKey(new Date(value));

  const formatGroupLabel = (key: string) => {
    if (key === todayKey) return "Hôm nay";
    if (key === tomorrowKey) return "Ngày mai";
    const date = parseDateKey(key);
    return `${weekdayLabels[(date.getDay() + 6) % 7]}, ${formatDayMonth(date)}/${date.getFullYear()}`;
  };

  const todayAppointments = appointments.filter(
    (item) => dateKeyOf(item.scheduled_at) === todayKey,
  );
  const waitingCheckInCount = todayAppointments.filter(
    (item) => item.status === "confirmed",
  ).length;
  const unpaidAppointments = appointments.filter((item) => item.payment_status === "unpaid");
  const unpaidTotal = unpaidAppointments.reduce((sum, item) => sum + item.total_amount, 0);

  const appointmentKeyword = appointmentSearch.trim().toLowerCase();
  const filteredAppointments = appointments.filter((item) => {
    const matchesKeyword =
      !appointmentKeyword ||
      (item.pets?.name ?? "").toLowerCase().includes(appointmentKeyword) ||
      (item.profiles?.full_name ?? "").toLowerCase().includes(appointmentKeyword);
    const dateKey = dateKeyOf(item.scheduled_at);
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
      (item.pets?.name ?? "").toLowerCase().includes(paymentKeyword) ||
      (item.profiles?.full_name ?? "").toLowerCase().includes(paymentKeyword),
  );

  const recordKeyword = recordSearch.trim().toLowerCase();
  const filteredRecords = records.filter((record) => {
    const matchesName =
      !recordKeyword || (record.pets?.name ?? "").toLowerCase().includes(recordKeyword);
    const matchesDoctor = recordDoctor === "all" || record.doctor_id === recordDoctor;
    return matchesName && matchesDoctor;
  });

  const weekStart = getWeekStart(selectedWeekDate);
  const weekDates = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const weekKeys = weekDates.map((date) => createDateKey(date));
  const weekRangeLabel = `${formatDayMonth(weekStart)} - ${formatDayMonth(addDays(weekStart, 6))}`;
  const weekAppointments = appointments.filter((item) =>
    weekKeys.includes(dateKeyOf(item.scheduled_at)),
  );
  const hasUnassignedInWeek = weekAppointments.some((item) => !item.doctor_id);
  const scheduleRows = [
    ...doctors.map((doctor) => ({ id: doctor.id, name: doctor.full_name })),
    ...(hasUnassignedInWeek ? [{ id: UNASSIGNED_ROW, name: "Chưa phân công" }] : []),
  ];

  const shiftWeek = (weeks: number) => {
    setSelectedWeekDate(createDateKey(addDays(weekStart, weeks * 7)));
  };

  const handleCheckIn = async (appointment: NurseAppointment) => {
    if (USE_FAKE_DATA) {
      queryClient.setQueryData<NurseAppointment[]>(["nurse-appointments"], (previous = []) =>
        previous.map((item) =>
          item.id === appointment.id && item.status === "confirmed"
            ? { ...item, status: "in_progress" }
            : item,
        ),
      );
      toast.success(`Đã check-in cho ${appointment.pets?.name ?? "bé cưng"}.`);
      return;
    }
    setCheckingInId(appointment.id);
    // TODO: thay bằng trạng thái check-in riêng (hoặc cột checked_in_at) khi có quyết định về schema. Hiện tạm dùng in_progress.
    const { data, error } = await supabase
      .from("appointments")
      .update({ status: "in_progress" })
      .eq("id", appointment.id)
      .eq("status", "confirmed")
      .select("id");
    setCheckingInId(null);
    if (error || !data?.length) {
      toast.error("Check-in thất bại, vui lòng thử lại.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["nurse-appointments"] });
    toast.success(`Đã check-in cho ${appointment.pets?.name ?? "bé cưng"}.`);
  };

  const openPayment = (appointment: NurseAppointment) => {
    setPaymentConfirmed(false);
    setPaymentTarget(appointment);
  };

  const confirmPayment = async () => {
    if (!paymentTarget) return;
    if (USE_FAKE_DATA) {
      const paidId = paymentTarget.id;
      queryClient.setQueryData<NurseAppointment[]>(["nurse-appointments"], (previous = []) =>
        previous.map((item) => (item.id === paidId ? { ...item, payment_status: "paid" } : item)),
      );
      setPaymentTarget(null);
      toast.success("Đã ghi nhận thanh toán tại quầy.");
      return;
    }
    setPaymentSaving(true);
    const { data, error } = await supabase
      .from("appointments")
      .update({ payment_status: "paid" })
      .eq("id", paymentTarget.id)
      .eq("payment_status", "unpaid")
      .select("id");
    setPaymentSaving(false);
    if (error || !data?.length) {
      toast.error("Không cập nhật được thanh toán, vui lòng thử lại.");
      return;
    }
    // TODO: gửi email thông tin lịch hẹn cho khách sau khi thanh toán. Repo chưa có hạ tầng gửi email; cần Edge Function hoặc trigger trên appointments.payment_status.
    await queryClient.invalidateQueries({ queryKey: ["nurse-appointments"] });
    setPaymentTarget(null);
    toast.success("Đã ghi nhận thanh toán tại quầy.");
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

  const paymentTargetServices = paymentTarget ? getServiceNames(paymentTarget) : "";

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
            {/* TODO: nối thông báo thật (lịch hẹn mới, thanh toán) khi có API. Hiện chưa có dữ liệu nên danh sách rỗng. */}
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
                    className="cursor-pointer"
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
                    <p className="text-3xl font-bold text-teal-800">{waitingCheckInCount}</p>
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
                    <CardTitle className="text-sm text-slate-700">Hồ sơ bệnh án</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-slate-950">{records.length}</p>
                  </CardContent>
                </Card>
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
                    {!appointmentsLoading && todayAppointments.length === 0 && (
                      <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                        Hôm nay chưa có lịch hẹn nào.
                      </p>
                    )}
                    {todayAppointments.map((item) => (
                      <AppointmentCard
                        key={item.id}
                        appointment={item}
                        checkingIn={checkingInId === item.id}
                        onCheckIn={(target) => void handleCheckIn(target)}
                        onPayment={openPayment}
                      />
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
                      Xem lịch làm việc bác sĩ
                    </Button>
                    <Button
                      variant="secondary"
                      className="min-h-11 justify-start rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                      onClick={() => setActiveTab("payment")}
                    >
                      <Wallet className="mr-2 size-4 text-teal-700" />
                      Thanh toán tại quầy
                    </Button>
                    <Button
                      variant="secondary"
                      className="min-h-11 justify-start rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                      onClick={() => setActiveTab("records")}
                    >
                      <PawPrint className="mr-2 size-4 text-teal-700" />
                      Xem hồ sơ bệnh án
                    </Button>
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
                    <Input
                      id="nurse-appointment-from"
                      type="date"
                      value={appointmentFrom}
                      onChange={(event) => setAppointmentFrom(event.target.value)}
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
                    <Input
                      id="nurse-appointment-to"
                      type="date"
                      value={appointmentTo}
                      onChange={(event) => setAppointmentTo(event.target.value)}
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
                      {Object.entries(APPOINTMENT_STATUS)
                        .filter(([key]) => key !== "cancelled")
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

              {!appointmentsLoading && appointmentsError && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Không tải được lịch hẹn. Vui lòng thử lại sau.
                </p>
              )}

              {!appointmentsLoading && !appointmentsError && appointmentGroups.length === 0 && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  {user
                    ? "Không có lịch hẹn nào phù hợp."
                    : "Đăng nhập bằng tài khoản y tá để xem lịch hẹn."}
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
                      checkingIn={checkingInId === item.id}
                      onCheckIn={(target) => void handleCheckIn(target)}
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
                      onClick={() => setSelectedWeekDate(createDateKey(new Date()))}
                      className="min-h-11 rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                    >
                      Tuần này
                    </Button>
                  </div>
                </div>

                {/* TODO: hiển thị ca làm việc và ngày nghỉ của từng bác sĩ khi có bảng lịch làm việc. Hiện chỉ có lịch hẹn đã phân công. */}
              </div>

              <Card className="overflow-hidden rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <div className="grid min-w-[880px] grid-cols-[160px_repeat(7,minmax(0,1fr))] text-sm">
                      <div className="flex items-center justify-center bg-teal-800 p-3 text-xs font-semibold uppercase tracking-wide text-white">
                        Bác sĩ
                      </div>
                      {weekDates.map((date) => (
                        <div
                          key={createDateKey(date)}
                          className="border-b border-l border-slate-200 bg-slate-50 p-3 text-center"
                        >
                          <p className="font-semibold text-slate-950">
                            {weekdayLabels[(date.getDay() + 6) % 7]}
                          </p>
                          <p className="text-xs text-slate-700">{formatDayMonth(date)}</p>
                        </div>
                      ))}

                      {scheduleRows.map((row) => (
                        <div key={row.id} className="contents">
                          <div className="flex items-center border-b border-slate-200 bg-white p-3 font-medium text-slate-950">
                            {row.name}
                          </div>
                          {weekDates.map((date) => {
                            const dateKey = createDateKey(date);
                            const items = weekAppointments.filter(
                              (item) =>
                                dateKeyOf(item.scheduled_at) === dateKey &&
                                (row.id === UNASSIGNED_ROW
                                  ? !item.doctor_id
                                  : item.doctor_id === row.id),
                            );

                            return (
                              <div
                                key={`${row.id}-${dateKey}`}
                                className="min-h-16 space-y-1 border-b border-l border-slate-200 p-1.5"
                              >
                                {items.map((item) => (
                                  <div
                                    key={item.id}
                                    className="rounded-lg border border-teal-200 bg-teal-50 p-2 text-xs text-teal-950"
                                  >
                                    <p className="font-semibold">
                                      {formatClock(item.scheduled_at)} ·{" "}
                                      {item.pets?.name ?? "Chưa có tên"}
                                    </p>
                                    <p className="mt-0.5 truncate">{getServiceNames(item)}</p>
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

              {doctorsError && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Không tải được danh sách bác sĩ. Vui lòng thử lại sau.
                </p>
              )}

              {!doctorsError && scheduleRows.length === 0 && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Chưa có bác sĩ đang hoạt động.
                </p>
              )}

              {scheduleRows.length > 0 && weekAppointments.length === 0 && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Tuần này chưa có lịch hẹn nào.
                </p>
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
                  checkingIn={checkingInId === item.id}
                  onCheckIn={(target) => void handleCheckIn(target)}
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

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="nurse-record-search"
                      className="mb-2 block text-sm font-medium text-slate-800"
                    >
                      Tìm theo tên thú cưng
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

              {recordsLoading && (
                <p className="py-10 text-center text-sm text-slate-700">Đang tải hồ sơ bệnh án…</p>
              )}

              {!recordsLoading && recordsError && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  Không tải được hồ sơ bệnh án. Vui lòng thử lại sau.
                </p>
              )}

              {!recordsLoading && !recordsError && filteredRecords.length === 0 && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
                  {user
                    ? "Không có hồ sơ bệnh án nào phù hợp."
                    : "Đăng nhập bằng tài khoản y tá để xem hồ sơ bệnh án."}
                </p>
              )}

              {filteredRecords.map((record) => (
                <Card
                  key={record.id}
                  className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]"
                >
                  <CardContent className="space-y-3 p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-lg font-semibold text-slate-950">
                        {record.pets?.name ?? "Chưa có tên"}
                      </p>
                      {record.pets?.species && (
                        <span className="text-sm text-slate-700">{record.pets.species}</span>
                      )}
                      <Badge variant="outline" className="border-slate-300 bg-white text-slate-800">
                        {record.is_completed ? "Hoàn tất" : "Đang theo dõi"}
                      </Badge>
                    </div>
                    <p className="flex items-center gap-2 text-xs text-slate-700">
                      <Clock3 className="size-3.5 text-teal-700" />
                      {record.appointments
                        ? formatDateTime(record.appointments.scheduled_at)
                        : "Không rõ ngày khám"}
                      {" · "}BS. {record.doctors?.full_name ?? "Chưa phân công"}
                    </p>
                    <div className="grid gap-3 text-sm text-slate-800 sm:grid-cols-2">
                      <p>
                        <span className="font-medium">Chẩn đoán:</span>{" "}
                        {record.diagnosis || "Chưa ghi"}
                      </p>
                      <p>
                        <span className="font-medium">Kê đơn:</span>{" "}
                        {record.prescription || "Chưa ghi"}
                      </p>
                      <p className="sm:col-span-2">
                        <span className="font-medium">Ghi chú bác sĩ:</span>{" "}
                        {record.doctor_note || "Chưa ghi"}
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
                  <p className="text-lg font-semibold text-slate-950">
                    {paymentTarget.pets?.name ?? "Chưa có tên"}
                  </p>
                  <p className="mt-1">
                    Chủ: {paymentTarget.profiles?.full_name ?? "Chưa cập nhật"}
                  </p>
                  <p className="mt-1">Dịch vụ: {paymentTargetServices}</p>
                  <p className="mt-1">Thời gian: {formatDateTime(paymentTarget.scheduled_at)}</p>
                  <p className="mt-3 text-2xl font-bold text-slate-950">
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
