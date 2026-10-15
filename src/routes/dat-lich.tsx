import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertCircle,
  CalendarCheck,
  CalendarDays,
  Check,
  Clock,
  CreditCard,
  Mail,
  MapPin,
  PawPrint,
  Phone,
  Plus,
  QrCode,
  Store,
  UserRound,
} from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Label } from "@/FE/components/ui/label";
import { Textarea } from "@/FE/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/FE/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/FE/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/FE/components/ui/popover";
import { Calendar } from "@/FE/components/ui/calendar";
import { vi } from "react-day-picker/locale";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/FE/hooks/useAuth";
import { formatVND, SPECIES } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import { serviceCatalogQuery } from "@/FE/lib/service-catalog-api";
import { sendBookingEmail } from "@/BE/lib/booking-email.functions";

export const Route = createFileRoute("/dat-lich")({
  validateSearch: (search: Record<string, unknown>): { services?: string } => {
    const value = search["services"];
    return typeof value === "string" && value ? { services: value } : {};
  },
  head: () => ({
    meta: [
      { title: "Đặt lịch hẹn khám thú cưng — PetCare Clinic" },
      {
        name: "description",
        content: "Chọn bé cưng, ngày giờ, bác sĩ và cách thanh toán để đặt lịch khám online.",
      },
      { property: "og:title", content: "Đặt lịch hẹn — PetCare Clinic" },
      { property: "og:description", content: "Đặt lịch khám thú cưng chỉ trong vài bước." },
    ],
  }),
  component: BookingPage,
});

// Giờ làm việc của phòng khám (giờ Hà Nội): 08:00 – 20:00 mỗi ngày, mỗi khung bắt đầu cách nhau 30 phút
const OPEN_MINUTE = 8 * 60;
const CLOSE_MINUTE = 20 * 60;
const SLOT_STEP = 30;
// Cho đặt trước tối đa 30 ngày
const BOOKING_DAYS = 30;

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const pad = (n: number) => String(n).padStart(2, "0");
const hhmm = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
// Mốc thời gian theo giờ Hà Nội, ví dụ ("2026-10-15", 540) -> 09:00 ngày 15/10 (+07:00)
const vnTime = (date: string, minutes: number) => new Date(`${date}T${hhmm(minutes)}:00+07:00`);

// Ngày hôm nay theo giờ Hà Nội dạng YYYY-MM-DD
const vnToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

// "2026-10-15" <-> Date (nửa đêm theo giờ máy, dùng cho lịch chọn ngày)
const isoToDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
};
const dateToIso = (day: Date) => `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
const lastBookableDay = () => {
  const day = isoToDate(vnToday());
  day.setDate(day.getDate() + BOOKING_DAYS - 1);
  return dateToIso(day);
};
// "Thứ Năm, 15/10/2026"
const longDate = (iso: string) => {
  const text = new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" }).format(isoToDate(iso));
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} phút`;
  return rest ? `${hours} giờ ${rest} phút` : `${hours} giờ`;
};

type Done = { appointmentId: string; method: "online" | "counter"; paid: boolean; emailSent: boolean | null };

function BookingPage() {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { services: preselected } = Route.useSearch();

  const [petId, setPetId] = useState("");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState<number | null>(null);
  const [doctorId, setDoctorId] = useState("");
  const [payment, setPayment] = useState<"online" | "counter" | "">("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [qrFor, setQrFor] = useState<string | null>(null);
  const [confirmingPay, setConfirmingPay] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  // Đăng nhập xong quay lại đúng form đặt lịch, giữ các dịch vụ đã chọn sẵn
  const returnTo = preselected ? `/dat-lich?services=${encodeURIComponent(preselected)}` : "/dat-lich";
  const redirectedRef = useRef(false);

  // Form đặt lịch chỉ mở khi đã chọn ít nhất một dịch vụ (từ trang Dịch vụ, Chi tiết hoặc Yêu thích)
  const noService = !preselected;
  useEffect(() => {
    if (!noService || redirectedRef.current) return;
    redirectedRef.current = true;
    toast.info("Bạn chọn ít nhất một dịch vụ rồi bấm Đặt lịch nhé.", { id: "booking-need-service" });
    void navigate({ to: "/dich-vu", replace: true });
  }, [noService, navigate]);

  useEffect(() => {
    if (noService || loading || user || redirectedRef.current) return;
    redirectedRef.current = true;
    toast.info("Bạn cần đăng nhập để đặt lịch cho bé cưng.", { id: "booking-login-required" });
    void navigate({ to: "/dang-nhap", search: { returnTo } });
  }, [noService, loading, navigate, user, returnTo]);

  const chosenIds = useMemo(() => (preselected ?? "").split(",").filter(Boolean), [preselected]);

  const { data: pets, isLoading: petsLoading } = useQuery({
    queryKey: ["my-pets", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("pets").select("id,name,species,breed").order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const { data: catalog } = useQuery({ ...serviceCatalogQuery });
  const chosen = useMemo(() => (catalog ?? []).filter((s) => chosenIds.includes(s.id)), [catalog, chosenIds]);
  const totalPrice = chosen.reduce((sum, s) => sum + s.price, 0);
  const totalMinutes = chosen.reduce((sum, s) => sum + s.duration_minutes, 0);
  // Dịch vụ mẫu (id "mock-...") chưa có trong CSDL nên chưa đặt lịch được
  const servicesReady = chosen.length > 0 && chosen.every((s) => UUID.test(s.id));

  const { data: doctors = [] } = useQuery({
    queryKey: ["doctors-active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("doctors")
        .select("id,full_name,photo_url,years_experience")
        .eq("is_active", true)
        .order("full_name");
      if (error) throw error;
      return data;
    },
  });

  // Lịch bận của các bác sĩ trong ngày đã chọn (hàm doctor_busy_slots, không lộ thông tin khách khác)
  const { data: busy = [], isFetching: busyLoading, isError: busyError } = useQuery({
    queryKey: ["doctor-busy", date],
    retry: 1,
    enabled: !!date,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("doctor_busy_slots", {
        p_from: vnTime(date, 0).toISOString(),
        p_to: vnTime(date, 24 * 60 - 1).toISOString(),
      });
      if (error) throw error;
      return data.map((row) => ({
        doctorId: row.doctor_id,
        start: new Date(row.starts_at).getTime(),
        end: new Date(row.ends_at).getTime(),
      }));
    },
  });

  const freeDoctorsAt = (startMinute: number) => {
    const start = vnTime(date, startMinute).getTime();
    const end = start + totalMinutes * 60_000;
    return doctors.filter((d) => !busy.some((b) => b.doctorId === d.id && b.start < end && b.end > start));
  };

  // Các khung giờ trong ngày: bắt đầu mỗi 30 phút, đủ thời gian làm hết dịch vụ trước 20:00, chưa qua giờ hiện tại
  const slots = useMemo(() => {
    if (!date || totalMinutes === 0) return [];
    const now = Date.now();
    const list: { start: number; free: number }[] = [];
    for (let m = OPEN_MINUTE; m + totalMinutes <= CLOSE_MINUTE; m += SLOT_STEP) {
      if (vnTime(date, m).getTime() <= now) continue;
      list.push({ start: m, free: freeDoctorsAt(m).length });
    }
    return list;
    // freeDoctorsAt chỉ phụ thuộc date, totalMinutes, doctors, busy
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, totalMinutes, doctors, busy]);

  const freeDoctors = slot === null ? [] : freeDoctorsAt(slot);

  // Đổi ngày thì chọn lại giờ; đổi giờ thì chọn lại bác sĩ nếu bác sĩ cũ không còn rảnh
  useEffect(() => setSlot(null), [date]);
  useEffect(() => {
    if (doctorId && !freeDoctors.some((d) => d.id === doctorId)) setDoctorId("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot, busy]);

  if (noService) {
    return <div className="px-4 py-24 text-center text-muted-foreground">Đang chuyển sang trang Dịch vụ…</div>;
  }

  // Đang kiểm tra đăng nhập: chưa hiện form để khách chưa đăng nhập không thấy form rồi bị chuyển đi
  if (loading) {
    return <div className="px-4 py-24 text-center text-muted-foreground">Đang kiểm tra đăng nhập…</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để đặt lịch</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Chúng tôi cần thông tin của bạn để xác nhận lịch hẹn cho bé cưng.
        </p>
        <Button asChild className="mt-6">
          <Link to="/dang-nhap" search={{ returnTo }}>
            Đăng nhập / Đăng ký
          </Link>
        </Button>
      </div>
    );
  }

  const pet = pets?.find((p) => p.id === petId);
  const doctor = doctors.find((d) => d.id === doctorId);
  const ready = servicesReady && !!petId && !!date && slot !== null && !!doctorId && !!payment;

  const emailBooking = async (appointmentId: string) => {
    const { data: session } = await supabase.auth.getSession();
    const accessToken = session.session?.access_token;
    if (!accessToken) return false;
    try {
      const result = await sendBookingEmail({ data: { appointmentId, accessToken } });
      if (!result.sent) console.warn(result.reason);
      return result.sent;
    } catch {
      return false;
    }
  };

  const finish = async (appointmentId: string, method: "online" | "counter", paid: boolean) => {
    void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    void queryClient.invalidateQueries({ queryKey: ["doctor-busy"] });
    setDone({ appointmentId, method, paid, emailSent: null });
    window.scrollTo({ top: 0 });
    const sent = await emailBooking(appointmentId);
    setDone((current) => (current ? { ...current, emailSent: sent } : current));
  };

  const submit = async () => {
    if (!ready || slot === null || !payment) return;
    setSubmitting(true);
    const { data: appointmentId, error } = await supabase.rpc("book_appointment", {
      p_pet_id: petId,
      p_doctor_id: doctorId,
      p_scheduled_at: vnTime(date, slot).toISOString(),
      p_service_ids: chosen.map((s) => s.id),
      p_payment_method: payment,
      p_note: note,
    });
    setSubmitting(false);

    if (error || !appointmentId) {
      // Lỗi từ hàm book_appointment đã viết sẵn bằng tiếng Việt (bác sĩ vừa có lịch, ngoài giờ…)
      toast.error(error?.message ?? "Đặt lịch thất bại, vui lòng thử lại.");
      void queryClient.invalidateQueries({ queryKey: ["doctor-busy"] });
      return;
    }

    if (payment === "online") {
      setQrFor(appointmentId);
      return;
    }
    toast.success("Đặt lịch thành công!");
    void finish(appointmentId, "counter", false);
  };

  const confirmPaid = async () => {
    if (!qrFor) return;
    setConfirmingPay(true);
    const { error } = await supabase.rpc("confirm_demo_payment", { p_appointment_id: qrFor });
    setConfirmingPay(false);
    if (error) {
      toast.error("Chưa ghi nhận được thanh toán, vui lòng thử lại.");
      return;
    }
    const id = qrFor;
    setQrFor(null);
    toast.success("Thanh toán thành công!");
    void finish(id, "online", true);
  };

  // Đóng mã QR mà chưa thanh toán: lịch hẹn vẫn giữ, trạng thái "Chưa thanh toán"
  const payLater = () => {
    const id = qrFor;
    setQrFor(null);
    if (id) {
      setDone({ appointmentId: id, method: "online", paid: false, emailSent: false });
      window.scrollTo({ top: 0 });
    }
  };

  if (done) {
    return (
      <BookingDone
        done={done}
        petName={pet?.name ?? ""}
        doctorName={doctor?.full_name ?? ""}
        when={slot !== null && date ? `${hhmm(slot)} – ${hhmm(slot + totalMinutes)}, ${longDate(date)}` : ""}
        total={totalPrice}
        email={profile?.email || user.email || ""}
      />
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 md:pt-14">
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">Đặt lịch hẹn</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">Đặt lịch cho bé cưng</h1>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-5">
          {/* Thông tin chủ nuôi: lấy từ tài khoản đang đăng nhập */}
          <section data-reveal className="rounded-3xl bg-card p-5 shadow-[0_16px_40px_-34px_rgb(0_0_0/0.5)] ring-1 ring-border sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold tracking-[-0.01em]">Thông tin chủ nuôi</h2>
              <Link to="/tai-khoan" className={`inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-primary hover:underline ${focusRing}`}>
                Sửa thông tin
              </Link>
            </div>
            <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <InfoItem icon={UserRound} label="Họ và tên" value={profile?.full_name} />
              <InfoItem icon={Mail} label="Email" value={profile?.email || user.email} />
              <InfoItem icon={Phone} label="Số điện thoại" value={profile?.phone} />
              <InfoItem icon={MapPin} label="Địa chỉ" value={profile?.address} />
            </dl>
          </section>

          {/* Thông tin lịch hẹn: bé cưng, ngày, giờ, bác sĩ, thanh toán trong cùng một form */}
          <section data-reveal className="rounded-3xl bg-card p-5 shadow-[0_16px_40px_-34px_rgb(0_0_0/0.5)] ring-1 ring-border sm:p-6">
            <h2 className="font-display text-lg font-bold tracking-[-0.01em]">Thông tin lịch hẹn</h2>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {/* Dịch vụ sử dụng: các dịch vụ đã chọn từ trang Dịch vụ / Chi tiết / Yêu thích */}
              <div className="space-y-2 sm:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">Dịch vụ sử dụng ({chosen.length})</span>
                  <Link to="/dich-vu" className={`inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-primary hover:underline ${focusRing}`}>
                    Đổi dịch vụ
                  </Link>
                </div>
                {chosen.length === 0 ? (
                  <Hint warn>Không tìm thấy dịch vụ đã chọn. Bạn chọn lại ở trang Dịch vụ nhé.</Hint>
                ) : (
                  <div className="overflow-hidden rounded-2xl ring-1 ring-border">
                    <ul className="divide-y divide-border">
                      {chosen.map((s) => (
                        <li key={s.id} className="flex items-center gap-3 bg-card p-3">
                          {s.image_url ? (
                            <img
                              src={s.image_url}
                              alt=""
                              width={1200}
                              height={900}
                              loading="lazy"
                              className="aspect-[4/3] w-16 shrink-0 rounded-lg object-cover sm:w-20"
                            />
                          ) : (
                            <span className="aspect-[4/3] w-16 shrink-0 rounded-lg bg-surface-2 sm:w-20" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-primary">{s.category}</p>
                            <p className="font-semibold leading-snug">{s.name}</p>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="size-3.5" aria-hidden="true" />
                              {s.duration_minutes} phút
                            </p>
                          </div>
                          <span className="shrink-0 font-display font-extrabold">{formatVND(s.price)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex items-center justify-between gap-3 bg-surface-2/60 px-3 py-2.5 text-sm">
                      <span className="text-muted-foreground">
                        Tổng thời gian <b className="text-foreground">{formatDuration(totalMinutes)}</b>
                      </span>
                      <span className="text-muted-foreground">
                        Tạm tính <b className="font-display text-base text-primary">{formatVND(totalPrice)}</b>
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Bé cưng: danh sách thú cưng của tài khoản */}
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="pet">Bé cưng</Label>
                {petsLoading ? (
                  <div className="h-12 animate-pulse rounded-xl bg-surface-2" />
                ) : (pets ?? []).length === 0 ? (
                  <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border bg-surface-2/40 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="flex items-start gap-2.5 text-sm">
                      <PawPrint className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>
                        <span className="block font-semibold">Bạn chưa có bé cưng nào trong danh sách</span>
                        <span className="text-muted-foreground">Thêm bé ở mục Thú cưng của tôi rồi quay lại đặt lịch nhé.</span>
                      </span>
                    </p>
                    <Button asChild className="h-11 shrink-0 gap-2 rounded-xl">
                      <Link to="/thu-cung">
                        <Plus className="size-4" />
                        Thêm thú cưng
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <Select value={petId} onValueChange={setPetId}>
                    <SelectTrigger id="pet" className="h-12 rounded-xl">
                      <SelectValue placeholder="Chọn bé cưng của bạn" />
                    </SelectTrigger>
                    <SelectContent>
                      {(pets ?? []).map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name} · {SPECIES[p.species] ?? p.species}
                          {p.breed ? ` · ${p.breed}` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Ngày: chọn trên lịch, từ hôm nay tới hết khoảng cho phép đặt trước */}
              <div className="space-y-2">
                <Label htmlFor="date">Ngày hẹn</Label>
                <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                  <PopoverTrigger asChild>
                    <button
                      id="date"
                      type="button"
                      className={cn(
                        `flex h-12 w-full items-center gap-2.5 rounded-xl border border-input bg-background px-3 text-left text-sm transition-colors hover:border-primary/50 ${quick} ${focusRing}`,
                        !date && "text-muted-foreground",
                      )}
                    >
                      <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden="true" />
                      <span className="flex-1 truncate">{date ? longDate(date) : "Chọn ngày"}</span>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-auto p-0">
                    <Calendar
                      mode="single"
                      locale={vi}
                      selected={date ? isoToDate(date) : undefined}
                      onSelect={(day) => {
                        if (!day) return;
                        setDate(dateToIso(day));
                        setCalendarOpen(false);
                      }}
                      disabled={[{ before: isoToDate(vnToday()) }, { after: isoToDate(lastBookableDay()) }]}
                      defaultMonth={date ? isoToDate(date) : isoToDate(vnToday())}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Giờ: bắt đầu từ 08:00, cách nhau 30 phút, mỗi khung đủ dài cho tổng thời gian dịch vụ */}
              <div className="space-y-2">
                <Label htmlFor="slot">Giờ hẹn</Label>
                <Select
                  value={slot === null ? "" : String(slot)}
                  onValueChange={(value) => setSlot(Number(value))}
                  disabled={!date || busyLoading || busyError || slots.length === 0}
                >
                  <SelectTrigger id="slot" className="h-12 rounded-xl">
                    <SelectValue
                      placeholder={
                        !date
                          ? "Chọn ngày trước"
                          : busyError
                            ? "Chưa tải được khung giờ"
                          : busyLoading
                            ? "Đang tải khung giờ…"
                            : slots.length === 0
                              ? "Hết khung giờ trống"
                              : "Chọn giờ"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {slots.map((item) => (
                      <SelectItem key={item.start} value={String(item.start)} disabled={item.free === 0}>
                        <span className="tabular-nums">
                          {hhmm(item.start)} – {hhmm(item.start + totalMinutes)}
                        </span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          {item.free === 0 ? "Hết bác sĩ" : `${item.free} bác sĩ rảnh`}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {date && totalMinutes > 0 && (
                  <p className="text-xs text-muted-foreground">Mỗi khung dài {formatDuration(totalMinutes)} theo các dịch vụ đã chọn.</p>
                )}
              </div>

              {date && busyError && (
                <div className="sm:col-span-2">
                  <Hint warn>Chưa tải được lịch của bác sĩ. Bạn thử tải lại trang nhé.</Hint>
                </div>
              )}
              {date && !busyLoading && !busyError && slots.length === 0 && (
                <div className="sm:col-span-2">
                  <Hint warn>Ngày này không còn khung giờ trống. Bạn chọn ngày khác nhé.</Hint>
                </div>
              )}

              {/* Bác sĩ: chỉ hiện sau khi chọn giờ, gồm các bác sĩ rảnh trong khung giờ đó */}
              {slot !== null && (
                <div className="care-card-in space-y-2 sm:col-span-2">
                  <Label htmlFor="doctor">Bác sĩ</Label>
                  {freeDoctors.length === 0 ? (
                    <Hint warn>Không còn bác sĩ rảnh vào giờ này. Bạn chọn giờ hoặc ngày khác nhé.</Hint>
                  ) : (
                    <Select value={doctorId} onValueChange={setDoctorId}>
                      <SelectTrigger id="doctor" className="h-12 rounded-xl">
                        <SelectValue placeholder={`Chọn bác sĩ (${freeDoctors.length} bác sĩ rảnh)`} />
                      </SelectTrigger>
                      <SelectContent>
                        {freeDoctors.map((d) => (
                          <SelectItem key={d.id} value={d.id}>
                            <span className="flex items-center gap-2.5">
                              <span className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/12 text-xs font-bold text-primary">
                                {d.photo_url ? (
                                  <img src={d.photo_url} alt="" width={56} height={56} loading="lazy" className="size-full object-cover object-top" />
                                ) : (
                                  d.full_name.split(" ").at(-1)?.[0]
                                )}
                              </span>
                              {d.full_name}
                              {d.years_experience > 0 && (
                                <span className="text-xs text-muted-foreground">· {d.years_experience} năm kinh nghiệm</span>
                              )}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              )}

              {/* Phương thức thanh toán */}
              <fieldset className="sm:col-span-2">
                <legend className="mb-2 text-sm font-medium">Phương thức thanh toán</legend>
                <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Phương thức thanh toán">
                  {(
                    [
                      { id: "online", icon: QrCode, title: "Thanh toán online", text: "Quét mã QR ngay sau khi bấm Đặt lịch." },
                      { id: "counter", icon: Store, title: "Thanh toán tại quầy", text: "Trả tiền khi đưa bé đến phòng khám." },
                    ] as const
                  ).map((option) => {
                    const active = payment === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setPayment(option.id)}
                        className={cn(
                          `flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors ${quick} ${focusRing}`,
                          active ? "border-primary bg-primary/[0.08]" : "border-border bg-card hover:border-primary/50",
                        )}
                      >
                        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", active ? "bg-primary text-primary-foreground" : "bg-primary/12 text-primary")}>
                          <option.icon className="size-5" />
                        </span>
                        <span>
                          <span className="block font-semibold">{option.title}</span>
                          <span className="text-sm text-muted-foreground">{option.text}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="note">Ghi chú cho bác sĩ (không bắt buộc)</Label>
                <Textarea
                  id="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Triệu chứng, lưu ý về tính cách của bé…"
                  className="rounded-xl"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Tóm tắt + nút đặt lịch */}
        <aside className="h-fit rounded-3xl bg-card p-6 shadow-[0_24px_56px_-36px_rgb(0_0_0/0.55)] ring-1 ring-border lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold tracking-[-0.01em]">Tóm tắt lịch hẹn</h2>

          <dl className="mt-4 space-y-2 text-sm">
            <SummaryRow label="Dịch vụ" value={chosen.length ? `${chosen.length} dịch vụ` : undefined} />
            <SummaryRow label="Bé cưng" value={pet?.name} />
            <SummaryRow label="Ngày" value={date ? longDate(date) : undefined} />
            <SummaryRow label="Giờ" value={slot !== null ? `${hhmm(slot)} – ${hhmm(slot + totalMinutes)}` : undefined} />
            <SummaryRow label="Bác sĩ" value={doctor?.full_name} />
            <SummaryRow label="Thanh toán" value={payment === "online" ? "Online (QR)" : payment === "counter" ? "Tại quầy" : undefined} />
          </dl>

          <div className="mt-4 flex items-end justify-between border-t border-border pt-4">
            <div>
              <p className="text-sm text-muted-foreground">Tổng · {formatDuration(totalMinutes)}</p>
              <p className="font-display text-2xl font-extrabold tracking-[-0.02em] text-primary">{formatVND(totalPrice)}</p>
            </div>
          </div>

          {!servicesReady && chosen.length > 0 && (
            <p className="mt-4 flex gap-2 rounded-xl bg-warning/10 p-3 text-xs leading-[1.6] text-warning">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Dịch vụ đang là dữ liệu mẫu, chưa có trong cơ sở dữ liệu nên chưa đặt lịch được.
            </p>
          )}

          <Button
            size="lg"
            className="mt-5 h-12 w-full gap-2 rounded-xl"
            disabled={!ready || submitting}
            onClick={() => void submit()}
          >
            {payment === "online" ? <CreditCard className="size-4" /> : <CalendarCheck className="size-4" />}
            {submitting ? "Đang đặt lịch…" : payment === "online" ? "Đặt lịch và thanh toán" : "Đặt lịch"}
          </Button>
          {!ready && servicesReady && (
            <p className="mt-2 text-center text-xs text-muted-foreground">Điền đủ thông tin bên trái để đặt lịch.</p>
          )}
        </aside>
      </div>

      {/* Mã QR thanh toán (bản demo) */}
      <Dialog open={!!qrFor} onOpenChange={(open) => !open && payLater()}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogTitle className="font-display text-xl font-bold">Quét mã để thanh toán</DialogTitle>
          <DialogDescription>
            Lịch hẹn đã được giữ chỗ. Thanh toán xong, chúng tôi gửi email xác nhận cho bạn.
          </DialogDescription>
          <div className="mx-auto mt-2 rounded-2xl bg-white p-4 ring-1 ring-border">
            <DemoQr seed={qrFor ?? ""} />
          </div>
          <dl className="space-y-1.5 text-sm">
            <SummaryRow label="Số tiền" value={formatVND(totalPrice)} />
            <SummaryRow label="Nội dung" value={qrFor ? `PETCARE ${qrFor.slice(0, 8).toUpperCase()}` : undefined} />
          </dl>
          {/* TODO: thay bằng mã VietQR của tài khoản ngân hàng phòng khám khi có thông tin */}
          <p className="rounded-xl bg-warning/10 p-3 text-xs leading-[1.6] text-warning">
            Mã QR minh hoạ cho bản demo, không chuyển được tiền thật.
          </p>
          <Button className="h-12 w-full rounded-xl" disabled={confirmingPay} onClick={() => void confirmPaid()}>
            {confirmingPay ? "Đang ghi nhận…" : "Tôi đã thanh toán"}
          </Button>
          <Button variant="ghost" className="h-11 w-full rounded-xl" onClick={payLater}>
            Thanh toán sau
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InfoItem({ icon: Icon, label, value }: { icon: typeof UserRound; label: string; value?: string | null | undefined }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className={cn("break-words font-medium", !value && "text-muted-foreground")}>{value || "Chưa cập nhật"}</dd>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value?: string | undefined }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("text-right font-medium", !value && "text-muted-foreground")}>{value || "—"}</dd>
    </div>
  );
}

function Hint({ children, warn }: { children: React.ReactNode; warn?: boolean }) {
  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-xl p-3 text-sm",
        warn ? "bg-warning/10 text-warning" : "bg-surface-2/60 text-muted-foreground",
      )}
    >
      {warn ? <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
      {children}
    </p>
  );
}

// Mã QR minh hoạ: lưới ô vuông tạo từ mã lịch hẹn, có ba ô định vị như QR thật. Không quét được.
function DemoQr({ seed }: { seed: string }) {
  const size = 25;
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const cells: { x: number; y: number }[] = [];
  const inFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (inFinder(x, y)) continue;
      hash = (hash * 1103515245 + 12345) >>> 0;
      if (hash % 100 < 48) cells.push({ x, y });
    }
  }
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={7} height={7} fill="currentColor" />
      <rect x={x + 1} y={y + 1} width={5} height={5} fill="white" />
      <rect x={x + 2} y={y + 2} width={3} height={3} fill="currentColor" />
    </g>
  );
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={200} height={200} className="text-foreground dark:text-background" role="img" aria-label="Mã QR minh hoạ">
      <rect width={size} height={size} fill="white" />
      {cells.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width={1} height={1} fill="currentColor" />
      ))}
      {finder(0, 0)}
      {finder(size - 7, 0)}
      {finder(0, size - 7)}
    </svg>
  );
}

function BookingDone({
  done,
  petName,
  doctorName,
  when,
  total,
  email,
}: {
  done: Done;
  petName: string;
  doctorName: string;
  when: string;
  total: number;
  email: string;
}) {
  const paymentText = done.paid ? "Đã thanh toán online" : done.method === "online" ? "Chưa thanh toán" : "Thanh toán tại quầy";
  return (
    <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
      <div className="rounded-3xl bg-card p-6 text-center shadow-[0_24px_56px_-36px_rgb(0_0_0/0.55)] ring-1 ring-border sm:p-8">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary/12 text-primary">
          <Check className="size-8" strokeWidth={3} />
        </span>
        <h1 className="mt-5 font-display text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">
          {done.method === "online" && !done.paid ? "Đã giữ lịch hẹn" : "Đặt lịch thành công"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Mã lịch hẹn <b className="text-foreground">{done.appointmentId.slice(0, 8).toUpperCase()}</b>
        </p>

        <dl className="mt-6 space-y-2 rounded-2xl bg-surface-2/50 p-4 text-left text-sm">
          <SummaryRow label="Bé cưng" value={petName} />
          <SummaryRow label="Bác sĩ" value={doctorName} />
          <SummaryRow label="Thời gian" value={when} />
          <SummaryRow label="Tổng" value={formatVND(total)} />
          <SummaryRow label="Thanh toán" value={paymentText} />
        </dl>

        <p className="mt-4 flex items-start justify-center gap-2 text-sm text-muted-foreground">
          <Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {done.method === "online" && !done.paid
            ? "Email xác nhận sẽ được gửi sau khi bạn thanh toán."
            : done.emailSent === null
              ? "Đang gửi email xác nhận…"
              : done.emailSent
                ? `Đã gửi email xác nhận tới ${email}.`
                : "Chưa gửi được email xác nhận. Bạn vẫn xem lịch hẹn trong mục Hồ sơ khám."}
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild className="h-11 rounded-xl px-6">
            <Link to="/ho-so-kham">Xem lịch hẹn</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 rounded-xl px-6">
            <Link to="/">Về trang chủ</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
