import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { useBookingDoctors, useBookingSlots, useServices } from "@/FE/hooks/queries/use-public";
import {
  useCancelAppointmentMutation,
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

function BookingPage() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();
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
  const [qr, setQr] = useState<HeldBooking | null>(null);
  const [done, setDone] = useState<BookingResult | null>(null);

  const createAppointment = useCreateAppointmentMutation();
  const createQr = usePaymentQrMutation();
  const cancelAppointment = useCancelAppointmentMutation();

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

  const { data: catalog, isLoading: catalogLoading } = useServices();
  const chosen = useMemo(
    () => (catalog ?? []).filter((s) => chosenIds.includes(s.id) && s.status !== "INACTIVE"),
    [catalog, chosenIds],
  );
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
        void cancelAppointment.mutateAsync({ id: appointment.id }).catch(() => undefined);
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
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 md:pt-14">
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">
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
          />
          <AppointmentInfoSection
            chosen={chosen}
            catalogLoading={catalogLoading}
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
          />
        </div>

        <BookingSummary
          draft={draft}
          ready={ready}
          submitting={submitting}
          onConfirm={() => setReviewOpen(true)}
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
