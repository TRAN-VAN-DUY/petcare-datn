import { useState } from "react";
import { toast } from "sonner";
import { QrCode } from "lucide-react";
import {
  useConfirmPaymentMutation,
  useCreatePaymentQrMutation,
} from "@/FE/hooks/queries/use-admin";
import { errorMessage } from "@/FE/lib/errors";
import type { Appointment, PaymentQr } from "@/FE/types";
import { formatVND } from "@/FE/lib/format";
import { AdminButton, AdminDialog, InfoRow, LoadingBlock } from "@/FE/components/admin/admin-ui";

/**
 * Thu tiền tại quầy: tạo QR chuyển khoản (POST /staff/appointments/{id}/payment-qr)
 * hoặc xác nhận đã nhận tiền mặt / chuyển sai nội dung (POST .../confirm-payment).
 */
export function CounterPaymentDialog({
  appt,
  onClose,
  onPaid,
}: {
  appt: Pick<Appointment, "id" | "pet_name" | "customer_name" | "total_amount">;
  onClose: () => void;
  /** Gọi thêm sau khi thu xong (hook đã tự làm mới danh sách và chi tiết lịch hẹn) */
  onPaid?: () => void;
}) {
  const [qr, setQr] = useState<PaymentQr | null>(null);
  const createQrMutation = useCreatePaymentQrMutation();
  const confirmMutation = useConfirmPaymentMutation();

  const createQr = async () => {
    try {
      setQr(await createQrMutation.mutateAsync(appt.id));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const confirm = async () => {
    try {
      await confirmMutation.mutateAsync(appt.id);
      toast.success("Đã ghi nhận thanh toán");
      onPaid?.();
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <AdminDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Thu tiền tại quầy"
      description={`Lịch hẹn #${appt.id} · bé ${appt.pet_name} · ${appt.customer_name ?? ""}`}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>
            Đóng
          </AdminButton>
          <AdminButton loading={confirmMutation.isPending} onClick={() => void confirm()}>
            Đã nhận {formatVND(appt.total_amount)}
          </AdminButton>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-muted-foreground">
          Khách chuyển khoản thì bạn tạo mã QR, hệ thống tự ghi nhận khi tiền vào. Khách trả tiền
          mặt thì bấm “Đã nhận”.
        </p>
        {createQrMutation.isPending ? (
          <LoadingBlock label="Đang tạo mã QR…" />
        ) : qr ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-border p-4">
            <img
              src={qr.qrImageUrl}
              alt={`Mã QR chuyển khoản ${formatVND(qr.amount)} cho lịch hẹn #${appt.id}`}
              width={240}
              height={240}
              className="size-60 rounded-xl bg-card"
            />
            {qr.bank && (
              <dl className="w-full">
                <InfoRow label="Ngân hàng">{qr.bank.name}</InfoRow>
                <InfoRow label="Số tài khoản">{qr.bank.accountNumber}</InfoRow>
                <InfoRow label="Chủ tài khoản">{qr.bank.accountName}</InfoRow>
                <InfoRow label="Nội dung">{qr.bank.content}</InfoRow>
                <InfoRow label="Số tiền">{formatVND(qr.amount)}</InfoRow>
              </dl>
            )}
          </div>
        ) : (
          <AdminButton
            variant="secondary"
            icon={QrCode}
            className="w-full"
            onClick={() => void createQr()}
          >
            Tạo mã QR chuyển khoản
          </AdminButton>
        )}
      </div>
    </AdminDialog>
  );
}
