import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/FE/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/FE/components/ui/dialog";
import { SummaryRow } from "@/FE/components/customer/booking/booking-parts";
import {
  useBookingPaymentStatus,
  useCancelAppointmentMutation,
  useRefreshNotifications,
} from "@/FE/hooks/queries/use-customer";
import { ApiError, errorMessage } from "@/FE/lib/errors";
import { formatVND } from "@/FE/lib/format";
import type { AppointmentDetail, PaymentQr } from "@/FE/types";

// Hỏi lại trạng thái thanh toán mỗi 4 giây khi đang hiện mã QR
const PAYMENT_POLL_MS = 4000;

export type HeldBooking = { appointment: AppointmentDetail; data: PaymentQr };

/**
 * Mã QR chuyển khoản: tiền vào là hệ thống tự đánh dấu đã thanh toán.
 * Chọn thanh toán online thì phải trả xong mới tính là đặt lịch; đóng mã (dấu X) là hủy lịch giữ chỗ
 */
export function BookingQrDialog({
  qr,
  onPaid,
  onClosed,
}: {
  qr: HeldBooking | null;
  /** Đã nhận tiền: chuyển sang màn hình thành công */
  onPaid: (appointment: AppointmentDetail) => void;
  /** Đã hủy lịch giữ chỗ (hoặc hủy không được): quay về form, thông tin vẫn giữ nguyên */
  onClosed: () => void;
}) {
  const [cancelling, setCancelling] = useState(false);
  const cancelAppointment = useCancelAppointmentMutation();
  const refreshNotifications = useRefreshNotifications();

  // Đang hiện mã QR: hỏi trạng thái thanh toán, có tiền vào thì sang màn hình thành công
  const paymentQuery = useBookingPaymentStatus(qr?.appointment.id, PAYMENT_POLL_MS);
  useEffect(() => {
    if (!qr || paymentQuery.data?.paymentStatus !== "PAID") return;
    toast.success("Đã nhận thanh toán");
    refreshNotifications();
    onPaid(qr.appointment);
  }, [paymentQuery.data, qr, refreshNotifications, onPaid]);

  // Đóng mã QR khi chưa trả tiền: hủy lịch giữ chỗ, quay về form (thông tin vẫn giữ nguyên)
  // để bạn sửa lại hoặc chọn trả tại quầy
  const cancelHeld = async () => {
    if (!qr) return;
    setCancelling(true);
    try {
      await cancelAppointment.mutateAsync({ id: qr.appointment.id });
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
      onClosed();
    }
  };

  return (
    <Dialog open={!!qr} onOpenChange={(open) => !open && !cancelling && void cancelHeld()}>
      <DialogContent className="max-h-[calc(100dvh-32px)] max-w-sm overflow-y-auto rounded-3xl">
        <DialogTitle className="font-display text-xl font-bold">Quét mã để thanh toán</DialogTitle>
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
  );
}
