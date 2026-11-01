import { Link } from "@tanstack/react-router";
import { Check, Mail } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { SummaryRow } from "@/FE/components/customer/booking/booking-parts";
import { longDate } from "@/FE/components/customer/booking/booking-format";
import { formatApiTime, formatVND } from "@/FE/lib/format";
import type { AppointmentDetail } from "@/FE/types";

export type BookingResult = { appointment: AppointmentDetail; paid: boolean };

/** Màn hình thành công (token "story" 600ms qua lớp care-card-in) */
export function BookingDone({ done, email }: { done: BookingResult; email: string }) {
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
