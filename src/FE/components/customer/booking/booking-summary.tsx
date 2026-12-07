import { CalendarCheck, CreditCard } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/FE/components/ui/dialog";
import { SummaryRow } from "@/FE/components/customer/booking/booking-parts";
import { formatDuration, longDate } from "@/FE/components/customer/booking/booking-format";
import { formatVND } from "@/FE/lib/format";
import type { PaymentMethod, Service } from "@/FE/types";

/** Thông tin đã chọn, dùng chung cho thẻ tóm tắt và hộp kiểm tra lại */
export type BookingDraft = {
  chosen: Service[];
  petName: string | undefined;
  date: string;
  slot: string;
  slotEnd: string;
  doctorName: string | undefined;
  payment: PaymentMethod | "";
  note: string;
  totalMinutes: number;
  totalPrice: number;
};

/** Xác nhận: hiển thị lại thông tin lịch hẹn và tổng tiền trước khi đặt */
export function BookingSummary({
  draft,
  ready,
  missingCount,
  submitting,
  onConfirm,
}: {
  draft: BookingDraft;
  ready: boolean;
  /** Số mục bắt buộc chưa điền */
  missingCount: number;
  submitting: boolean;
  onConfirm: () => void;
}) {
  const { chosen, date, slot, slotEnd, payment, totalMinutes, totalPrice } = draft;
  return (
    <aside className="h-fit rounded-3xl bg-card p-6 shadow-[0_24px_56px_-36px_rgb(0_0_0/0.55)] ring-1 ring-border lg:sticky lg:top-24">
      <h2 className="font-display text-lg font-bold tracking-[-0.01em]">Tóm tắt lịch hẹn</h2>

      <dl className="mt-4 space-y-2 text-sm">
        <SummaryRow
          label="Dịch vụ"
          value={chosen.length ? `${chosen.length} dịch vụ` : undefined}
        />
        <SummaryRow label="Bé cưng" value={draft.petName} />
        <SummaryRow label="Ngày" value={date ? longDate(date) : undefined} />
        <SummaryRow label="Giờ" value={slot ? `${slot} – ${slotEnd}` : undefined} />
        <SummaryRow label="Bác sĩ" value={draft.doctorName} />
        <SummaryRow
          label="Thanh toán"
          value={
            payment === "ONLINE" ? "Online (QR)" : payment === "COUNTER" ? "Tại quầy" : undefined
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
        disabled={submitting}
        onClick={onConfirm}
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
          Còn {missingCount} mục bắt buộc chưa điền. Bấm nút để xem chỗ cần điền.
        </p>
      )}
    </aside>
  );
}

/** Kiểm tra lại trước khi tạo lịch: đóng ở bước này không lưu gì */
export function BookingReviewDialog({
  open,
  onOpenChange,
  draft,
  submitting,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: BookingDraft;
  submitting: boolean;
  onSubmit: () => void;
}) {
  const { chosen, date, slot, slotEnd, payment, note, totalMinutes, totalPrice } = draft;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-32px)] max-w-md overflow-y-auto rounded-3xl">
        <DialogTitle className="font-display text-xl font-bold">Kiểm tra lại lịch hẹn</DialogTitle>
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
          <SummaryRow label="Bé cưng" value={draft.petName} />
          <SummaryRow label="Ngày" value={date ? longDate(date) : undefined} />
          <SummaryRow label="Giờ" value={slot ? `${slot} – ${slotEnd}` : undefined} />
          <SummaryRow label="Bác sĩ" value={draft.doctorName} />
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
          <Button variant="outline" className="h-11 rounded-xl" onClick={() => onOpenChange(false)}>
            Quay lại sửa
          </Button>
          <Button className="h-11 gap-2 rounded-xl" disabled={submitting} onClick={onSubmit}>
            <CalendarCheck className="size-4" />
            {payment === "ONLINE" ? "Lấy mã QR thanh toán" : "Đặt lịch"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
