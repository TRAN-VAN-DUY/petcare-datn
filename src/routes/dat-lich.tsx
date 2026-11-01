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
import { Input } from "@/FE/components/ui/input";
import { Label } from "@/FE/components/ui/label";
import { Textarea } from "@/FE/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/FE/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/FE/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/FE/components/ui/popover";
import { Calendar } from "@/FE/components/ui/calendar";
import { vi } from "react-day-picker/locale";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { ApiError, errorMessage } from "@/FE/lib/errors";
import { http } from "@/FE/services/http-client";
import type {
  AppointmentDetail,
  Doctor,
  PaymentMethod,
  PaymentQr,
  PaymentStatus,
  Pet,
} from "@/FE/types";
import { formatApiTime, formatVND, todayVN } from "@/FE/lib/format";
import { useServices } from "@/FE/hooks/queries/use-public";
import { cn } from "@/FE/lib/utils";

export const Route = createFileRoute("/dat-lich")({
  validateSearch: (search: Record<string, unknown>): { services?: string } => {
    const value = search["services"];
    if (typeof value === "number") return { services: String(value) };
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

// Cho đặt trước tối đa 30 ngày. Phòng khám làm Thứ 2 – Thứ 7, Chủ nhật nghỉ.
const BOOKING_DAYS = 30;
// Hỏi lại trạng thái thanh toán mỗi 4 giây khi đang hiện mã QR
const PAYMENT_POLL_MS = 4000;

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const pad = (n: number) => String(n).padStart(2, "0");
const toMinutes = (time: string) => {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h * 60 + m;
};
const hhmm = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

// "2026-10-15" <-> Date (nửa đêm theo giờ máy, dùng cho lịch chọn ngày)
const isoToDate = (iso: string) => {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dateToIso = (day: Date) =>
  `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
const lastBookableDay = () => {
  const day = isoToDate(todayVN());
  day.setDate(day.getDate() + BOOKING_DAYS - 1);
  return day;
};
// "Thứ Năm, 15/10/2026"
const longDate = (iso: string) => {
  const text = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(isoToDate(iso));
  return text.charAt(0).toUpperCase() + text.slice(1);
};
// Giờ hiện tại theo giờ Hà Nội, tính bằng phút trong ngày
const nowMinutesVN = () => {
  const [h = "0", m = "0"] = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(new Date())
    .split(":");
  return Number(h) * 60 + Number(m);
};

const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} phút`;
  return rest ? `${hours} giờ ${rest} phút` : `${hours} giờ`;
};

type SlotData = {
  totalDuration: number;
  totalAmount: number;
  slots: { time: string; doctorCount?: number }[];
};

type Done = { appointment: AppointmentDetail; paid: boolean };

function BookingPage() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { services: preselected } = Route.useSearch();

  const [petId, setPetId] = useState("");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [payment, setPayment] = useState<PaymentMethod | "">("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Bước kiểm tra lại trước khi tạo lịch; hỏi lại khi đóng mã QR
  const [reviewOpen, setReviewOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [qr, setQr] = useState<{ appointment: AppointmentDetail; data: PaymentQr } | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  // Đăng nhập xong quay lại đúng form đặt lịch, giữ các dịch vụ đã chọn sẵn
  const returnTo = preselected
    ? `/dat-lich?services=${encodeURIComponent(preselected)}`
    : "/dat-lich";
  const redirectedRef = useRef(false);

  // Form đặt lịch chỉ mở khi đã chọn ít nhất một dịch vụ (từ trang Dịch vụ, Chi tiết hoặc Dịch vụ đã chọn)
  const noService = !preselected;
  useEffect(() => {
    if (!noService || redirectedRef.current) return;
    redirectedRef.current = true;
    toast.info("Bạn chọn ít nhất một dịch vụ rồi bấm Đặt lịch nhé.", {
      id: "booking-need-service",
    });
    void navigate({ to: "/dich-vu", replace: true });
  }, [noService, navigate]);

  useEffect(() => {
    if (noService || loading || user || redirectedRef.current) return;
    redirectedRef.current = true;
    toast.info("Bạn cần đăng nhập để đặt lịch cho bé cưng.", { id: "booking-login-required" });
    void navigate({ to: "/dang-nhap", search: { returnTo } });
  }, [noService, loading, navigate, user, returnTo]);

  const isCustomer = canUseCustomerPages(user);

  const chosenIds = useMemo(
    () =>
      (preselected ?? "")
        .split(",")
        .map(Number)
        .filter((id) => Number.isInteger(id) && id > 0),
    [preselected],
  );
  const serviceIds = chosenIds.join(",");

  const { data: pets, isLoading: petsLoading } = useQuery({
    queryKey: ["my-pets", user?.id],
    enabled: isCustomer,
    queryFn: () => http.get<Pet[]>("/me/pets"),
  });

  const { data: catalog, isLoading: catalogLoading } = useServices();
  const chosen = useMemo(
    () => (catalog ?? []).filter((s) => chosenIds.includes(s.id) && s.status !== "INACTIVE"),
    [catalog, chosenIds],
  );
  const listedPrice = chosen.reduce((sum, s) => sum + s.price, 0);
  const listedMinutes = chosen.reduce((sum, s) => sum + s.duration_minutes, 0);

  // Các giờ còn bác sĩ rảnh đủ lâu cho tổng thời lượng dịch vụ: GET /booking/slots
  const slotsQuery = useQuery({
    queryKey: ["booking-slots", date, serviceIds],
    enabled: !!date && chosen.length > 0,
    retry: 1,
    queryFn: () => http.get<SlotData>("/booking/slots", { date, serviceIds }),
  });
  const totalMinutes = slotsQuery.data?.totalDuration ?? listedMinutes;
  const totalPrice = slotsQuery.data?.totalAmount ?? listedPrice;
  const slots = useMemo(() => {
    const list = slotsQuery.data?.slots ?? [];
    // Hôm nay: bỏ các giờ đã qua
    if (date !== todayVN()) return list;
    const now = nowMinutesVN();
    return list.filter((s) => toMinutes(s.time) > now);
  }, [slotsQuery.data, date]);

  // Bác sĩ nhận được toàn bộ khoảng thời gian đã chọn: GET /booking/doctors
  const doctorsQuery = useQuery({
    queryKey: ["booking-doctors", date, slot, serviceIds],
    enabled: !!date && !!slot && chosen.length > 0,
    retry: 1,
    queryFn: () => http.get<Doctor[]>("/booking/doctors", { date, startTime: slot, serviceIds }),
  });
  const freeDoctors = doctorsQuery.data ?? [];

  // Đổi ngày thì chọn lại giờ; đổi giờ thì chọn lại bác sĩ nếu bác sĩ cũ không còn rảnh
  useEffect(() => setSlot(""), [date]);
  useEffect(() => {
    if (doctorId && doctorsQuery.data && !doctorsQuery.data.some((d) => String(d.id) === doctorId))
      setDoctorId("");
  }, [doctorId, doctorsQuery.data]);

  // Đang hiện mã QR: hỏi trạng thái thanh toán mỗi 4 giây, có tiền vào thì sang màn hình thành công
  const paymentQuery = useQuery({
    queryKey: ["payment-status", qr?.appointment.id],
    enabled: !!qr,
    refetchInterval: PAYMENT_POLL_MS,
    queryFn: () =>
      http.get<{ paymentStatus: PaymentStatus }>(
        `/me/appointments/${qr!.appointment.id}/payment-status`,
      ),
  });
  useEffect(() => {
    if (!qr || paymentQuery.data?.paymentStatus !== "PAID") return;
    toast.success("Đã nhận thanh toán");
    void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    setDone({ appointment: qr.appointment, paid: true });
    setQr(null);
    window.scrollTo({ top: 0 });
  }, [paymentQuery.data, qr, queryClient]);

  if (noService) {
    return (
      <div className="px-4 py-24 text-center text-muted-foreground">
        Đang chuyển sang trang Dịch vụ…
      </div>
    );
  }

  // Đang kiểm tra đăng nhập: chưa hiện form để khách chưa đăng nhập không thấy form rồi bị chuyển đi
  if (loading) {
    return (
      <div role="status" className="px-4 py-24 text-center text-muted-foreground">
        Đang kiểm tra đăng nhập…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để đặt lịch</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Chúng tôi cần thông tin của bạn để xác nhận lịch hẹn cho bé cưng.
        </p>
        <Button asChild className="mt-6 h-11">
          <Link to="/dang-nhap" search={{ returnTo }}>
            Đăng nhập
          </Link>
        </Button>
      </div>
    );
  }

  if (!isCustomer) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Chỉ tài khoản khách đặt được lịch</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Tài khoản nhân viên không đặt lịch cho bé cưng. Bạn đăng nhập bằng tài khoản khách nhé.
        </p>
        <Button asChild className="mt-6 h-11">
          <Link to="/dich-vu">Xem dịch vụ</Link>
        </Button>
      </div>
    );
  }

  // Lần đầu đặt lịch phải gửi số điện thoại và địa chỉ (backend lưu vào tài khoản)
  const needPhone = !profile?.phone;
  const needAddress = !profile?.address;
  const contactReady =
    (!needPhone || phone.trim().length >= 9) && (!needAddress || address.trim().length > 0);

  const pet = pets?.find((p) => String(p.id) === petId);
  const doctor = freeDoctors.find((d) => String(d.id) === doctorId);
  const ready =
    chosen.length > 0 && !!petId && !!date && !!slot && !!doctorId && !!payment && contactReady;
  const slotEnd = slot ? hhmm(toMinutes(slot) + totalMinutes) : "";

  const submit = async () => {
    if (!ready || !payment) return;
    setSubmitting(true);
    let appointment: AppointmentDetail;
    try {
      appointment = await http.post<AppointmentDetail>("/me/appointments", {
        petId: Number(petId),
        serviceIds: chosen.map((s) => s.id),
        date,
        startTime: slot,
        doctorId: Number(doctorId),
        paymentMethod: payment,
        ...(needPhone ? { phone: phone.trim() } : {}),
        ...(needAddress ? { address: address.trim() } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
    } catch (error) {
      setSubmitting(false);
      if (error instanceof ApiError && error.status === 409) {
        // Khung giờ vừa có người khác đặt: tải lại giờ trống và bác sĩ rảnh
        toast.error(error.message || "Bác sĩ vừa có lịch vào giờ này, bạn chọn giờ khác nhé.");
        setSlot("");
        setDoctorId("");
        void queryClient.invalidateQueries({ queryKey: ["booking-slots"] });
        void queryClient.invalidateQueries({ queryKey: ["booking-doctors"] });
      } else {
        toast.error(errorMessage(error));
      }
      return;
    }

    void queryClient.invalidateQueries({ queryKey: ["booking-slots"] });
    void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    void queryClient.invalidateQueries({ queryKey: ["my-appointments"] });
    if (needPhone || needAddress) void refreshProfile();

    if (payment === "ONLINE") {
      try {
        const data = await http.post<PaymentQr>(`/me/appointments/${appointment.id}/payment-qr`);
        setQr({ appointment, data });
      } catch (error) {
        toast.error(`Chưa tạo được mã QR nên lịch hẹn chưa được đặt: ${errorMessage(error)}`);
        void http.post(`/me/appointments/${appointment.id}/cancel`).catch(() => undefined);
      }
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    toast.success("Đặt lịch thành công");
    setDone({ appointment, paid: false });
    window.scrollTo({ top: 0 });
  };

  // Đóng mã QR khi chưa trả tiền: hủy lịch giữ chỗ, quay về form (thông tin vẫn giữ nguyên)
  // để bạn sửa lại hoặc chọn trả tại quầy
  const cancelHeld = async () => {
    if (!qr) return;
    setCancelling(true);
    try {
      await http.post(`/me/appointments/${qr.appointment.id}/cancel`);
      toast.info(
        "Chưa thanh toán nên lịch hẹn chưa được đặt. Bạn có thể sửa lại hoặc chọn trả tại quầy.",
      );
    } catch (error) {
      toast.error(
        error instanceof ApiError && error.status === 404
          ? `Hệ thống chưa tự hủy được lịch giữ chỗ #${qr.appointment.id}. Bạn gọi phòng khám để hủy giúp nhé.`
          : errorMessage(error),
      );
    } finally {
      setCancelling(false);
      setQr(null);
      void queryClient.invalidateQueries({ queryKey: ["booking-slots"] });
      void queryClient.invalidateQueries({ queryKey: ["booking-doctors"] });
      void queryClient.invalidateQueries({ queryKey: ["my-appointments"] });
    }
  };
  if (done) {
    return <BookingDone done={done} email={profile?.email ?? user.email} />;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 md:pt-14">
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">
        Đặt lịch hẹn
      </p>
      <h1 className="mt-2 text-balance font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
        Đặt lịch cho bé cưng
      </h1>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-6">
          {/* Thông tin chủ nuôi: lấy từ tài khoản đang đăng nhập */}
          <section
            data-reveal
            className="rounded-3xl bg-card p-5 shadow-[0_16px_40px_-34px_rgb(0_0_0/0.5)] ring-1 ring-border sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold tracking-[-0.01em]">
                Thông tin chủ nuôi
              </h2>
              <Link
                to="/tai-khoan"
                className={`inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-primary hover:underline ${focusRing}`}
              >
                Sửa thông tin
              </Link>
            </div>
            <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <InfoItem icon={UserRound} label="Họ và tên" value={profile?.full_name} />
              <InfoItem icon={Mail} label="Email" value={profile?.email} />
              {!needPhone && <InfoItem icon={Phone} label="Số điện thoại" value={profile?.phone} />}
              {!needAddress && <InfoItem icon={MapPin} label="Địa chỉ" value={profile?.address} />}
            </dl>
            {(needPhone || needAddress) && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <p className="text-sm text-muted-foreground sm:col-span-2">
                  Lần đầu đặt lịch, bạn điền thêm thông tin liên hệ. Chúng tôi lưu lại cho các lần
                  sau.
                </p>
                {needPhone && (
                  <div className="space-y-2">
                    <Label htmlFor="phone">Số điện thoại</Label>
                    <Input
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Ví dụ: 0912 345 678"
                      className="h-12 rounded-xl"
                    />
                  </div>
                )}
                {needAddress && (
                  <div className={cn("space-y-2", !needPhone && "sm:col-span-2")}>
                    <Label htmlFor="address">Địa chỉ</Label>
                    <Input
                      id="address"
                      autoComplete="street-address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Số nhà, đường, quận"
                      className="h-12 rounded-xl"
                    />
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Thông tin lịch hẹn: dịch vụ → bé cưng → ngày → giờ → bác sĩ → thanh toán */}
          <section
            data-reveal
            className="rounded-3xl bg-card p-5 shadow-[0_16px_40px_-34px_rgb(0_0_0/0.5)] ring-1 ring-border sm:p-6"
          >
            <h2 className="font-display text-lg font-bold tracking-[-0.01em]">
              Thông tin lịch hẹn
            </h2>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {/* Dịch vụ sử dụng */}
              <div className="space-y-2 sm:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">Dịch vụ sử dụng ({chosen.length})</span>
                  <Link
                    to="/yeu-thich"
                    className={`inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-primary hover:underline ${focusRing}`}
                  >
                    Đổi dịch vụ
                  </Link>
                </div>
                {catalogLoading ? (
                  <div className="h-24 animate-pulse rounded-2xl bg-surface-2 motion-reduce:animate-none" />
                ) : chosen.length === 0 ? (
                  <Hint warn>
                    Không tìm thấy dịch vụ đã chọn, có thể dịch vụ đã ngừng cung cấp. Bạn chọn lại ở
                    trang Dịch vụ nhé.
                  </Hint>
                ) : (
                  <div className="overflow-hidden rounded-2xl ring-1 ring-border">
                    <ul className="divide-y divide-border">
                      {chosen.map((s) => (
                        <li key={s.id} className="flex items-center gap-3 bg-card p-3">
                          {s.image_url ? (
                            <img
                              src={s.image_url}
                              alt={`Ảnh minh hoạ dịch vụ ${s.name}`}
                              width={160}
                              height={120}
                              loading="lazy"
                              className="aspect-[4/3] w-16 shrink-0 rounded-lg object-cover sm:w-20"
                            />
                          ) : (
                            <span className="aspect-[4/3] w-16 shrink-0 rounded-lg bg-surface-2 sm:w-20" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-primary">
                              {s.category_name}
                            </p>
                            <p className="font-semibold leading-snug">{s.name}</p>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="size-3.5" aria-hidden="true" />
                              {s.duration_minutes} phút
                            </p>
                          </div>
                          <span className="shrink-0 font-display font-extrabold">
                            {formatVND(s.price)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-2/60 px-3 py-2.5 text-sm">
                      <span className="text-muted-foreground">
                        Tổng thời gian{" "}
                        <b className="text-foreground">{formatDuration(totalMinutes)}</b>
                      </span>
                      <span className="text-muted-foreground">
                        Tạm tính{" "}
                        <b className="font-display text-base text-primary">
                          {formatVND(totalPrice)}
                        </b>
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Bé cưng: danh sách Thú cưng của tôi */}
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="pet">Bé cưng</Label>
                {petsLoading ? (
                  <div className="h-12 animate-pulse rounded-xl bg-surface-2 motion-reduce:animate-none" />
                ) : (pets ?? []).length === 0 ? (
                  <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border bg-surface-2/40 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="flex items-start gap-2.5 text-sm">
                      <PawPrint
                        className="mt-0.5 size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>
                        <span className="block font-semibold">
                          Bạn chưa có bé cưng nào trong danh sách
                        </span>
                        <span className="text-muted-foreground">
                          Thêm bé ở mục Thú cưng của tôi rồi quay lại đặt lịch nhé.
                        </span>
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
                        <SelectItem key={p.id} value={String(p.id)} className="min-h-11">
                          {p.name} · {p.species}
                          {p.breed ? ` · ${p.breed}` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Ngày: từ hôm nay tới hết 30 ngày, trừ Chủ nhật */}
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
                      disabled={[
                        { before: isoToDate(todayVN()) },
                        { after: lastBookableDay() },
                        { dayOfWeek: [0] },
                      ]}
                      defaultMonth={date ? isoToDate(date) : isoToDate(todayVN())}
                    />
                  </PopoverContent>
                </Popover>
                <p className="text-xs text-muted-foreground">Chủ nhật phòng khám nghỉ.</p>
              </div>

              {/* Giờ: các giờ còn ít nhất một bác sĩ rảnh suốt tổng thời gian dịch vụ */}
              <div className="space-y-2">
                <Label htmlFor="slot">Giờ hẹn</Label>
                <Select
                  value={slot}
                  onValueChange={setSlot}
                  disabled={
                    !date || slotsQuery.isFetching || slotsQuery.isError || slots.length === 0
                  }
                >
                  <SelectTrigger id="slot" className="h-12 rounded-xl">
                    <SelectValue
                      placeholder={
                        !date
                          ? "Chọn ngày trước"
                          : slotsQuery.isError
                            ? "Chưa tải được khung giờ"
                            : slotsQuery.isFetching
                              ? "Đang tải khung giờ…"
                              : slots.length === 0
                                ? "Hết khung giờ trống"
                                : "Chọn giờ"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {slots.map((item) => (
                      <SelectItem key={item.time} value={item.time} className="min-h-11">
                        <span className="tabular-nums">
                          {item.time} – {hhmm(toMinutes(item.time) + totalMinutes)}
                        </span>
                        {item.doctorCount !== undefined && (
                          <span className="ml-2 text-xs text-muted-foreground">
                            {item.doctorCount} bác sĩ rảnh
                          </span>
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {date && totalMinutes > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Mỗi khung dài {formatDuration(totalMinutes)} theo các dịch vụ đã chọn.
                  </p>
                )}
              </div>

              {date && slotsQuery.isError && (
                <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                  <Hint warn>{errorMessage(slotsQuery.error)}</Hint>
                  <Button
                    variant="outline"
                    className="h-11"
                    onClick={() => void slotsQuery.refetch()}
                  >
                    Thử lại
                  </Button>
                </div>
              )}
              {date && slotsQuery.isSuccess && !slotsQuery.isFetching && slots.length === 0 && (
                <div className="sm:col-span-2">
                  <Hint warn>Ngày này không còn khung giờ trống. Bạn chọn ngày khác nhé.</Hint>
                </div>
              )}

              {/* Bác sĩ: hiện sau khi chọn giờ, gồm các bác sĩ rảnh trong toàn bộ khoảng thời gian.
                  Token "base" 300ms cho bước mới hiện ra (lớp admin-enter dùng chung trong styles.css). */}
              {slot && (
                <div className="admin-enter space-y-2 sm:col-span-2">
                  <Label htmlFor="doctor">Bác sĩ</Label>
                  {doctorsQuery.isLoading ? (
                    <div className="h-12 animate-pulse rounded-xl bg-surface-2 motion-reduce:animate-none" />
                  ) : doctorsQuery.isError ? (
                    <Hint warn>{errorMessage(doctorsQuery.error)}</Hint>
                  ) : freeDoctors.length === 0 ? (
                    <Hint warn>
                      Không còn bác sĩ rảnh vào giờ này. Bạn chọn giờ hoặc ngày khác nhé.
                    </Hint>
                  ) : (
                    <Select value={doctorId} onValueChange={setDoctorId}>
                      <SelectTrigger id="doctor" className="h-12 rounded-xl">
                        <SelectValue
                          placeholder={`Chọn bác sĩ (${freeDoctors.length} bác sĩ rảnh)`}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {freeDoctors.map((d) => (
                          <SelectItem key={d.id} value={String(d.id)} className="min-h-11">
                            <span className="flex items-center gap-2.5">
                              <span className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/12 text-xs font-bold text-primary">
                                {d.avatar_url ? (
                                  <img
                                    src={d.avatar_url}
                                    alt={`Ảnh chân dung ${d.full_name}`}
                                    width={56}
                                    height={56}
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                    className="size-full object-cover object-top"
                                  />
                                ) : (
                                  d.full_name.trim().split(" ").at(-1)?.[0]
                                )}
                              </span>
                              {d.full_name}
                              {!!d.experience_years && (
                                <span className="text-xs text-muted-foreground">
                                  · {d.experience_years} năm kinh nghiệm
                                </span>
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
                <div
                  className="grid gap-3 sm:grid-cols-2"
                  role="radiogroup"
                  aria-label="Phương thức thanh toán"
                >
                  {(
                    [
                      {
                        id: "ONLINE",
                        icon: QrCode,
                        title: "Thanh toán online",
                        text: "Quét mã QR chuyển khoản ngay sau khi bấm Đặt lịch.",
                      },
                      {
                        id: "COUNTER",
                        icon: Store,
                        title: "Thanh toán tại quầy",
                        text: "Trả tiền khi đưa bé đến phòng khám.",
                      },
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
                          active
                            ? "border-primary bg-primary/[0.08]"
                            : "border-border bg-card hover:border-primary/50",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-10 shrink-0 items-center justify-center rounded-xl",
                            active
                              ? "bg-primary text-primary-foreground"
                              : "bg-primary/12 text-primary",
                          )}
                        >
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

        {/* Xác nhận: hiển thị lại thông tin lịch hẹn và tổng tiền trước khi đặt */}
        <aside className="h-fit rounded-3xl bg-card p-6 shadow-[0_24px_56px_-36px_rgb(0_0_0/0.55)] ring-1 ring-border lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold tracking-[-0.01em]">Tóm tắt lịch hẹn</h2>

          <dl className="mt-4 space-y-2 text-sm">
            <SummaryRow
              label="Dịch vụ"
              value={chosen.length ? `${chosen.length} dịch vụ` : undefined}
            />
            <SummaryRow label="Bé cưng" value={pet?.name} />
            <SummaryRow label="Ngày" value={date ? longDate(date) : undefined} />
            <SummaryRow label="Giờ" value={slot ? `${slot} – ${slotEnd}` : undefined} />
            <SummaryRow label="Bác sĩ" value={doctor?.full_name} />
            <SummaryRow
              label="Thanh toán"
              value={
                payment === "ONLINE"
                  ? "Online (QR)"
                  : payment === "COUNTER"
                    ? "Tại quầy"
                    : undefined
              }
            />
          </dl>

          <div className="mt-4 flex items-end justify-between border-t border-border pt-4">
            <div>
              <p className="text-sm text-muted-foreground">Tổng · {formatDuration(totalMinutes)}</p>
              <p className="font-display text-2xl font-extrabold tracking-[-0.02em] text-primary">
                {formatVND(totalPrice)}
              </p>
            </div>
          </div>

          <Button
            size="lg"
            className="mt-5 h-12 w-full gap-2 rounded-xl"
            disabled={!ready || submitting}
            onClick={() => setReviewOpen(true)}
          >
            {payment === "ONLINE" ? (
              <CreditCard className="size-4" />
            ) : (
              <CalendarCheck className="size-4" />
            )}
            {submitting
              ? "Đang đặt lịch…"
              : payment === "ONLINE"
                ? "Xác nhận và thanh toán"
                : "Xác nhận đặt lịch"}
          </Button>
          {!ready && (
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Điền đủ thông tin bên trái để đặt lịch.
            </p>
          )}
        </aside>
      </div>

      {/* Kiểm tra lại trước khi tạo lịch: đóng ở bước này không lưu gì */}
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="max-h-[calc(100dvh-32px)] max-w-md overflow-y-auto rounded-3xl">
          <DialogTitle className="font-display text-xl font-bold">
            Kiểm tra lại lịch hẹn
          </DialogTitle>
          <DialogDescription>
            {payment === "ONLINE"
              ? "Bạn xem lại thông tin bên dưới. Lịch hẹn được đặt khi bạn quét mã và thanh toán xong."
              : "Bạn xem lại thông tin bên dưới. Bấm đặt lịch thì chúng tôi mới giữ chỗ và gửi email xác nhận."}
          </DialogDescription>
          <ul className="space-y-1 rounded-2xl bg-surface-2 p-4 text-sm">
            {chosen.map((s) => (
              <li key={s.id} className="flex justify-between gap-3">
                <span className="font-medium">{s.name}</span>
                <span className="shrink-0 text-muted-foreground">{formatVND(s.price)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 text-sm">
            <SummaryRow label="Bé cưng" value={pet?.name} />
            <SummaryRow label="Ngày" value={date ? longDate(date) : undefined} />
            <SummaryRow label="Giờ" value={slot ? `${slot} – ${slotEnd}` : undefined} />
            <SummaryRow label="Bác sĩ" value={doctor?.full_name} />
            <SummaryRow
              label="Thanh toán"
              value={payment === "ONLINE" ? "Online (QR)" : "Tại quầy"}
            />
            {note.trim() && <SummaryRow label="Ghi chú" value={note.trim()} />}
          </dl>
          <div className="flex items-end justify-between border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">Tổng · {formatDuration(totalMinutes)}</p>
            <p className="font-display text-2xl font-extrabold tracking-[-0.02em] text-primary">
              {formatVND(totalPrice)}
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              variant="outline"
              className="h-11 rounded-xl"
              onClick={() => setReviewOpen(false)}
            >
              Quay lại sửa
            </Button>
            <Button
              className="h-11 gap-2 rounded-xl"
              disabled={submitting}
              onClick={() => {
                setReviewOpen(false);
                void submit();
              }}
            >
              <CalendarCheck className="size-4" />
              {payment === "ONLINE" ? "Lấy mã QR thanh toán" : "Đặt lịch"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Mã QR chuyển khoản: tiền vào là hệ thống tự đánh dấu đã thanh toán.
          Chọn thanh toán online thì phải trả xong mới tính là đặt lịch; đóng mã (dấu X) là hủy lịch giữ chỗ */}
      <Dialog open={!!qr} onOpenChange={(open) => !open && !cancelling && void cancelHeld()}>
        <DialogContent className="max-h-[calc(100dvh-32px)] max-w-sm overflow-y-auto rounded-3xl">
          <DialogTitle className="font-display text-xl font-bold">
            Quét mã để thanh toán
          </DialogTitle>
          <DialogDescription>
            Bạn mở ứng dụng ngân hàng và quét mã, chúng tôi tự xác nhận khi tiền vào. Lịch hẹn chỉ
            được đặt khi thanh toán xong. Muốn đổi sang trả tại quầy thì bấm dấu X và chọn lại.
          </DialogDescription>
          {qr && (
            <>
              <div className="mx-auto mt-2 rounded-2xl bg-white p-4 ring-1 ring-border">
                <img
                  src={qr.data.qrImageUrl}
                  alt={`Mã QR chuyển khoản ${formatVND(qr.data.amount)} cho lịch hẹn số ${qr.appointment.id}`}
                  width={224}
                  height={224}
                  className="size-56 object-contain"
                />
              </div>
              <dl className="space-y-2 text-sm">
                <SummaryRow label="Số tiền" value={formatVND(qr.data.amount)} />
                {qr.data.bank && (
                  <>
                    <SummaryRow label="Ngân hàng" value={qr.data.bank.name} />
                    <SummaryRow label="Số tài khoản" value={qr.data.bank.accountNumber} />
                    <SummaryRow label="Chủ tài khoản" value={qr.data.bank.accountName} />
                    <SummaryRow label="Nội dung" value={qr.data.bank.content} />
                  </>
                )}
              </dl>
              <p
                role="status"
                className="flex items-center gap-2 rounded-xl bg-surface-2/60 p-3 text-xs leading-[1.6] text-muted-foreground"
              >
                <span
                  className="size-2 shrink-0 animate-pulse rounded-full bg-primary motion-reduce:animate-none"
                  aria-hidden="true"
                />
                {cancelling ? "Đang hủy lịch giữ chỗ…" : "Đang chờ ngân hàng báo tiền vào…"}
              </p>
              {qr.data.checkoutUrl && (
                <Button asChild variant="outline" className="h-11 w-full rounded-xl">
                  <a href={qr.data.checkoutUrl} target="_blank" rel="noreferrer">
                    Mở trang thanh toán
                  </a>
                </Button>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof UserRound;
  label: string;
  value?: string | null | undefined;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className={cn("break-words font-medium", !value && "text-muted-foreground")}>
          {value || "Chưa cập nhật"}
        </dd>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value?: string | undefined }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("break-words text-right font-medium", !value && "text-muted-foreground")}>
        {value || "—"}
      </dd>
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
      {warn ? (
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      ) : (
        <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      )}
      {children}
    </p>
  );
}

/** Màn hình thành công (token "story" 600ms qua lớp care-card-in) */
function BookingDone({ done, email }: { done: Done; email: string }) {
  const a = done.appointment;
  const online = a.payment_method === "ONLINE";
  const paymentText = done.paid
    ? "Đã thanh toán online"
    : online
      ? "Chưa thanh toán"
      : "Thanh toán tại quầy";
  const day = a.start_at.slice(0, 10);
  return (
    <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
      <div className="care-card-in rounded-3xl bg-card p-6 text-center shadow-[0_24px_56px_-36px_rgb(0_0_0/0.55)] ring-1 ring-border sm:p-8">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary/12 text-primary">
          <Check className="size-8" strokeWidth={3} />
        </span>
        <h1 className="mt-5 text-balance font-display text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">
          {online && !done.paid ? "Đã giữ lịch hẹn" : "Đặt lịch thành công"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Mã lịch hẹn <b className="text-foreground">#{a.id}</b>
        </p>

        <dl className="mt-6 space-y-2 rounded-2xl bg-surface-2/50 p-4 text-left text-sm">
          <SummaryRow label="Bé cưng" value={a.pet_name} />
          <SummaryRow label="Bác sĩ" value={a.doctor_name} />
          <SummaryRow
            label="Thời gian"
            value={`${formatApiTime(a.start_at)} – ${formatApiTime(a.end_at)}, ${longDate(day)}`}
          />
          {a.services?.length > 0 && (
            <SummaryRow label="Dịch vụ" value={a.services.map((s) => s.service_name).join(", ")} />
          )}
          <SummaryRow label="Tổng" value={formatVND(a.total_amount)} />
          <SummaryRow label="Thanh toán" value={paymentText} />
        </dl>

        <p className="mt-4 flex items-start justify-center gap-2 text-sm text-muted-foreground">
          <Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {online && !done.paid
            ? `Chúng tôi đã gửi email xác nhận lịch hẹn tới ${email}. Bạn thanh toán online trong mục Lịch hẹn của tôi trước giờ hẹn nhé.`
            : `Chúng tôi đã gửi email xác nhận tới ${email}.`}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Danh sách dịch vụ đã chọn vẫn được giữ để bạn đặt tiếp cho bé cưng khác.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild className="h-11 rounded-xl px-6">
            <Link to="/lich-hen">Xem lịch hẹn</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 rounded-xl px-6">
            <Link to="/yeu-thich">Đặt cho bé khác</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
