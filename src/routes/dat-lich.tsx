import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { DetailNav } from "@/FE/components/detail-nav";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { useBookingDoctors, useBookingSlots, useServices } from "@/FE/hooks/queries/use-public";
import {
  useDiscardUnpaidMutation,
  useCreateAppointmentMutation,
  useMyPets,
  usePaymentQrMutation,
} from "@/FE/hooks/queries/use-customer";
import { ApiError, errorMessage } from "@/FE/lib/errors";
import { todayVN } from "@/FE/lib/format";
import type { AppointmentDetail, PaymentMethod } from "@/FE/types";
import { hhmm, nowMinutesVN, toMinutes } from "@/FE/components/customer/booking/booking-format";
import { BookingNotice } from "@/FE/components/customer/booking/booking-notice";
import { OwnerInfoSection } from "@/FE/components/customer/booking/owner-info-section";
import { AppointmentInfoSection } from "@/FE/components/customer/booking/appointment-info-section";
import {
  BookingReviewDialog,
  BookingSummary,
  type BookingDraft,
} from "@/FE/components/customer/booking/booking-summary";
import {
  BookingQrDialog,
  type HeldBooking,
} from "@/FE/components/customer/booking/booking-qr-dialog";
import { BookingDone, type BookingResult } from "@/FE/components/customer/booking/booking-done";

/** Các mục bắt buộc của form đặt lịch; ô tương ứng có id "field-<key>" */
type FieldKey = "phone" | "address" | "services" | "pet" | "date" | "slot" | "doctor" | "payment";

/** Bản nháp form đặt lịch: giữ lại khi khách sang trang Tài khoản / Thú cưng rồi quay về */
type BookingFormDraft = {
  services: string;
  petId: string;
  date: string;
  slot: string;
  doctorId: string;
  payment: PaymentMethod | "";
  phone: string;
  address: string;
  note: string;
};
const DRAFT_KEY = "petcare-booking-draft";

/** Đọc bản nháp của đúng bộ dịch vụ đang đặt; không có hoặc trình duyệt chặn lưu trữ thì trả về null */
function readDraft(services: string | undefined): BookingFormDraft | null {
  if (!services) return null;
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    const draft = raw ? (JSON.parse(raw) as BookingFormDraft) : null;
    return draft?.services === services ? draft : null;
  } catch {
    return null;
  }
}

export const Route = createFileRoute("/dat-lich")({
  // ?services=3,7 (bắt buộc) &petId=12 (Đặt lại lịch hẹn: chọn sẵn bé của lịch cũ)
  validateSearch: (search: Record<string, unknown>): { services?: string; petId?: number } => {
    const value = search["services"];
    const services =
      typeof value === "number" ? String(value) : typeof value === "string" && value ? value : "";
    const petId = Number(search["petId"]);
    return {
      ...(services ? { services } : {}),
      ...(Number.isInteger(petId) && petId > 0 ? { petId } : {}),
    };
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

function BookingPage() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const { services: preselected, petId: rebookPetId } = Route.useSearch();
  // Nút Quay lại (DetailNav) về trang trước: Dịch vụ đã chọn vẫn còn tick vì lựa chọn nằm trên URL,
  // hoặc trang chi tiết dịch vụ. Mở thẳng link thì về Dịch vụ đã chọn, tick sẵn các dịch vụ đang đặt.
  const goBackFallback = () =>
    void navigate({ to: "/yeu-thich", search: preselected ? { selected: preselected } : {} });

  // Khôi phục bản nháp (nếu vừa sang trang Tài khoản / Thú cưng rồi quay lại)
  // Đặt lại lịch hẹn (có ?petId): bỏ qua bản nháp để ngày, giờ, bác sĩ trống cho khách chọn lại
  const [initial] = useState(() => (rebookPetId ? null : readDraft(preselected)));
  const [petId, setPetId] = useState(initial?.petId ?? (rebookPetId ? String(rebookPetId) : ""));
  const [date, setDate] = useState(initial?.date ?? "");
  const [slot, setSlot] = useState(initial?.slot ?? "");
  const [doctorId, setDoctorId] = useState(initial?.doctorId ?? "");
  const [payment, setPayment] = useState<PaymentMethod | "">(initial?.payment ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [submitting, setSubmitting] = useState(false);
  // Đã bấm Xác nhận khi còn thiếu thông tin: từ đó đánh dấu đỏ các ô bắt buộc chưa điền
  const [showErrors, setShowErrors] = useState(false);
  // Bước kiểm tra lại trước khi tạo lịch; hỏi lại khi đóng mã QR
  const [reviewOpen, setReviewOpen] = useState(false);
  const [qr, setQr] = useState<HeldBooking | null>(null);
  const [done, setDone] = useState<BookingResult | null>(null);

  // Lưu bản nháp mỗi khi đổi; đặt xong thì xoá
  useEffect(() => {
    if (!preselected) return;
    try {
      if (done) {
        sessionStorage.removeItem(DRAFT_KEY);
        return;
      }
      const draft: BookingFormDraft = {
        services: preselected,
        petId,
        date,
        slot,
        doctorId,
        payment,
        phone,
        address,
        note,
      };
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Trình duyệt chặn lưu trữ: form vẫn dùng bình thường, chỉ không giữ được khi rời trang
    }
  }, [preselected, petId, date, slot, doctorId, payment, phone, address, note, done]);

  const createAppointment = useCreateAppointmentMutation();
  const createQr = usePaymentQrMutation();
  const discardUnpaid = useDiscardUnpaidMutation();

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

  const { data: pets, isLoading: petsLoading } = useMyPets();
  // Chỉ có một bé (ví dụ vừa thêm bé đầu tiên rồi quay lại): chọn sẵn bé đó.
  // Bé trong bản nháp đã bị bỏ khỏi danh sách thì xoá lựa chọn cũ.
  useEffect(() => {
    if (!pets) return;
    if (petId && !pets.some((p) => String(p.id) === petId)) setPetId("");
    else if (!petId && pets.length === 1 && pets[0]) setPetId(String(pets[0].id));
  }, [pets, petId]);

  const { data: catalog, isLoading: catalogLoading } = useServices();
  const chosen = useMemo(
    () => (catalog ?? []).filter((s) => chosenIds.includes(s.id) && s.status !== "INACTIVE"),
    [catalog, chosenIds],
  );
  // Dịch vụ trên URL đã ngừng cung cấp hoặc không còn: bỏ đi, báo ngắn ở mục Dịch vụ sử dụng
  const droppedCount = catalog ? new Set(chosenIds).size - chosen.length : 0;
  const listedPrice = chosen.reduce((sum, s) => sum + s.price, 0);
  const listedMinutes = chosen.reduce((sum, s) => sum + s.duration_minutes, 0);

  // Các giờ còn bác sĩ rảnh đủ lâu cho tổng thời lượng dịch vụ: GET /booking/slots
  const slotsQuery = useBookingSlots(date, serviceIds, !!date && chosen.length > 0);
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
  const doctorsQuery = useBookingDoctors(
    date,
    slot,
    serviceIds,
    !!date && !!slot && chosen.length > 0,
  );
  const freeDoctors = doctorsQuery.data ?? [];

  // Đổi ngày thì chọn lại giờ; đổi giờ thì chọn lại bác sĩ nếu bác sĩ cũ không còn rảnh
  useEffect(() => setSlot(""), [date]);
  useEffect(() => {
    if (doctorId && doctorsQuery.data && !doctorsQuery.data.some((d) => String(d.id) === doctorId))
      setDoctorId("");
  }, [doctorId, doctorsQuery.data]);

  // Có tiền vào khi đang hiện mã QR: sang màn hình thành công
  const handlePaid = useCallback((appointment: AppointmentDetail) => {
    setDone({ appointment, paid: true });
    setQr(null);
    window.scrollTo({ top: 0 });
  }, []);

  if (noService) return <BookingNotice kind="redirecting" returnTo={returnTo} />;
  if (loading) return <BookingNotice kind="checking" returnTo={returnTo} />;
  if (!user) return <BookingNotice kind="login" returnTo={returnTo} />;
  if (!isCustomer) return <BookingNotice kind="not-customer" returnTo={returnTo} />;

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

  // Các mục bắt buộc còn thiếu, theo đúng thứ tự trên trang (mục đầu tiên là chỗ cuộn tới)
  const missing: { key: FieldKey; label: string; message: string }[] = [];
  if (needPhone && phone.trim().length < 9)
    missing.push({
      key: "phone",
      label: "Số điện thoại",
      message: phone.trim()
        ? "Số điện thoại cần ít nhất 9 chữ số."
        : "Bạn nhập số điện thoại để chúng tôi liên hệ.",
    });
  if (needAddress && !address.trim())
    missing.push({ key: "address", label: "Địa chỉ", message: "Bạn nhập địa chỉ liên hệ." });
  if (chosen.length === 0)
    missing.push({ key: "services", label: "Dịch vụ", message: "Bạn chưa chọn dịch vụ nào." });
  if (!petId) missing.push({ key: "pet", label: "Bé cưng", message: "Bạn chọn bé cưng cần khám." });
  if (!date) missing.push({ key: "date", label: "Ngày hẹn", message: "Bạn chọn ngày hẹn." });
  if (!slot)
    missing.push({
      key: "slot",
      label: "Giờ hẹn",
      message: date ? "Bạn chọn giờ hẹn." : "Chọn ngày trước, rồi chọn giờ hẹn.",
    });
  if (slot && !doctorId)
    missing.push({ key: "doctor", label: "Bác sĩ", message: "Bạn chọn bác sĩ khám cho bé." });
  if (!payment)
    missing.push({
      key: "payment",
      label: "Phương thức thanh toán",
      message: "Bạn chọn cách thanh toán.",
    });
  const errors: Partial<Record<FieldKey, string>> = showErrors
    ? Object.fromEntries(missing.map((m) => [m.key, m.message]))
    : {};

  // Bấm Xác nhận: đủ thông tin thì mở bước kiểm tra lại; thiếu thì đánh dấu đỏ, cuộn tới ô đầu tiên còn thiếu và đặt con trỏ vào đó
  const confirm = () => {
    const first = missing[0];
    if (ready || !first) {
      setReviewOpen(true);
      return;
    }
    // Không hiện thông báo: các ô thiếu đã được viền đỏ kèm lời nhắc ngay dưới ô
    setShowErrors(true);
    const box = document.getElementById(`field-${first.key}`);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    const control =
      document.getElementById(first.key) ??
      box?.querySelector<HTMLElement>("input, button, a[href], [tabindex]");
    control?.focus({ preventScroll: true });
  };

  const submit = async () => {
    if (!ready || !payment) return;
    setSubmitting(true);
    let appointment: AppointmentDetail;
    try {
      // Hook tự làm mới giờ trống, thông báo và lịch hẹn; trùng giờ (409) thì làm mới cả bác sĩ rảnh
      appointment = await createAppointment.mutateAsync({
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
      } else {
        toast.error(errorMessage(error));
      }
      return;
    }

    if (needPhone || needAddress) void refreshProfile();

    if (payment === "ONLINE") {
      try {
        const data = await createQr.mutateAsync(appointment.id);
        setQr({ appointment, data });
      } catch (error) {
        toast.error(`Chưa tạo được mã QR nên lịch hẹn chưa được đặt: ${errorMessage(error)}`);
        void discardUnpaid.mutateAsync(appointment.id).catch(() => undefined);
      }
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    toast.success("Đặt lịch thành công");
    setDone({ appointment, paid: false });
    window.scrollTo({ top: 0 });
  };

  if (done) {
    return <BookingDone done={done} email={profile?.email ?? user.email} />;
  }

  const draft: BookingDraft = {
    chosen,
    petName: pet?.name,
    date,
    slot,
    slotEnd,
    doctorName: doctor?.full_name,
    payment,
    note,
    totalMinutes,
    totalPrice,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      {/* Đường dẫn: Trang chủ > Dịch vụ đã chọn > Đặt lịch hẹn */}
      <DetailNav
        onFallback={goBackFallback}
        crumbs={[{ label: "Dịch vụ đã chọn", to: "/yeu-thich" }, { label: "Đặt lịch hẹn" }]}
      />
      <p className="mt-6 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">
        Đặt lịch hẹn
      </p>
      <h1 className="mt-2 text-balance font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
        Đặt lịch cho bé cưng
      </h1>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-6">
          <OwnerInfoSection
            profile={profile}
            needPhone={needPhone}
            needAddress={needAddress}
            phone={phone}
            onPhoneChange={setPhone}
            address={address}
            onAddressChange={setAddress}
            errors={errors}
            returnTo={returnTo}
          />
          <AppointmentInfoSection
            chosen={chosen}
            catalogLoading={catalogLoading}
            droppedCount={droppedCount}
            totalMinutes={totalMinutes}
            totalPrice={totalPrice}
            pets={pets ?? []}
            petsLoading={petsLoading}
            petId={petId}
            onPetChange={setPetId}
            date={date}
            onDateChange={setDate}
            slot={slot}
            onSlotChange={setSlot}
            slots={slots}
            slotsQuery={slotsQuery}
            doctorsQuery={doctorsQuery}
            freeDoctors={freeDoctors}
            doctorId={doctorId}
            onDoctorChange={setDoctorId}
            payment={payment}
            onPaymentChange={setPayment}
            note={note}
            onNoteChange={setNote}
            errors={errors}
            returnTo={returnTo}
          />
        </div>

        <BookingSummary
          draft={draft}
          ready={ready}
          missingCount={missing.length}
          submitting={submitting}
          onConfirm={confirm}
        />
      </div>

      <BookingReviewDialog
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        draft={draft}
        submitting={submitting}
        onSubmit={() => {
          setReviewOpen(false);
          void submit();
        }}
      />

      <BookingQrDialog qr={qr} onPaid={handlePaid} onClosed={() => setQr(null)} />
    </div>
  );
}
