import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { AdminButton, Panel, SearchBox } from "@/FE/components/admin/admin-ui";
import { Button } from "@/FE/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/FE/components/ui/dialog";
import {
  staffKeys,
  useConfirmPaymentMutation,
  useCreateCounterQrMutation,
  useStaffAppointment,
} from "@/FE/hooks/queries/use-staff";
import { errorMessage } from "@/FE/lib/errors";
import { formatVND } from "@/FE/lib/format";
import { formatDateTimeVi } from "@/FE/lib/staff-format";
import type { AppointmentRow } from "@/FE/types";
import { AppointmentCardList, type AppointmentActions } from "./appointment-card";
import { sortByStart, unpaidOf } from "./nurse-format";
import { NurseAppointmentDetail } from "./nurse-appointment-detail";
import { NurseTabHeading } from "./tab-heading";

// Hỏi lại trạng thái thanh toán mỗi 4 giây khi đang hiện mã QR (giống khung thanh toán online của khách)
const PAYMENT_POLL_MS = 4000;

/** Tab Thanh toán tại quầy: lịch hẹn chưa thanh toán và tổng tiền cần thu */
export function NursePaymentTab({
  appointments,
  loading,
  error,
  search,
  onSearchChange,
  actions,
}: {
  appointments: AppointmentRow[];
  loading: boolean;
  error: boolean;
  search: string;
  onSearchChange: (search: string) => void;
  actions: AppointmentActions;
}) {
  // Lịch đang mở hồ sơ; khi có thì thay cả danh sách bằng hồ sơ (có nút thanh toán và check-in)
  const [openedId, setOpenedId] = useState<number | null>(null);
  const unpaidAppointments = unpaidOf(sortByStart(appointments));
  const unpaidTotal = unpaidAppointments.reduce((sum, item) => sum + item.total_amount, 0);
  const keyword = search.trim().toLowerCase();
  const filteredUnpaid = unpaidAppointments.filter(
    (item) =>
      !keyword ||
      item.pet_name.toLowerCase().includes(keyword) ||
      item.customer_name.toLowerCase().includes(keyword),
  );

  if (openedId !== null) {
    return (
      <NurseAppointmentDetail
        appointmentId={openedId}
        actions={actions}
        onBack={() => setOpenedId(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <NurseTabHeading eyebrow="Thanh toán tại quầy" title="Chờ thanh toán" />

      {/* Thanh lọc cùng kiểu trang admin */}
      <Panel bodyClassName="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="flex-1">
          <SearchBox
            value={search}
            onChange={onSearchChange}
            label="Tìm lịch chờ thanh toán"
            placeholder="Tìm theo tên thú cưng hoặc chủ"
          />
        </div>
        <p className="flex min-h-11 items-center gap-2 rounded-xl bg-surface-2 px-4 text-sm">
          <span className="text-muted-foreground">Tổng cần thu</span>
          <span className="font-display font-bold tabular-nums">{formatVND(unpaidTotal)}</span>
        </p>
        {search && (
          <AdminButton variant="ghost" icon={X} onClick={() => onSearchChange("")}>
            Bỏ lọc
          </AdminButton>
        )}
      </Panel>

      {loading && (
        <p className="py-10 text-center text-sm text-slate-700">Đang tải danh sách thanh toán…</p>
      )}

      {!loading && error && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
          Không tải được danh sách thanh toán. Vui lòng thử lại sau.
        </p>
      )}

      {!loading && !error && filteredUnpaid.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
          Không có lịch hẹn nào đang chờ thanh toán.
        </p>
      )}

      <AppointmentCardList
        items={filteredUnpaid}
        actions={actions}
        onOpenRecord={(appointment) => setOpenedId(appointment.id)}
      />
    </div>
  );
}

/** Hộp thu tiền tại quầy: hiện mã QR ngay, tự đóng khi tiền vào; target null là đóng */
export function CounterPaymentDialog({
  target,
  onClose,
}: {
  target: AppointmentRow | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-200 bg-card text-slate-900 sm:max-w-md">
        {target && <CounterPaymentForm target={target} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

// Tách riêng để mỗi lần mở đều tạo mã QR mới và ô "đã nhận tiền mặt" tự bỏ chọn.
function CounterPaymentForm({ target, onClose }: { target: AppointmentRow; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [confirmed, setConfirmed] = useState(false);
  const { mutate: createQr, data: qr, isPending, isError, error } = useCreateCounterQrMutation();
  const detail = useStaffAppointment(target.id, PAYMENT_POLL_MS);
  const paid = detail.data?.payment_status === "PAID";

  const confirmPayment = useConfirmPaymentMutation({
    onSuccess: () => {
      onClose();
      toast.success("Đã ghi nhận thanh toán tại quầy.");
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  // Mở hộp thoại là tạo mã QR cho lịch hẹn này (backend dùng lại mã còn hiệu lực nếu có)
  useEffect(() => {
    createQr(target.id);
  }, [createQr, target.id]);

  // Tiền vào thì hệ thống đánh dấu đã thanh toán: làm mới danh sách và đóng hộp thoại
  useEffect(() => {
    if (!paid) return;
    toast.success("Đã nhận thanh toán tại quầy.");
    void queryClient.invalidateQueries({ queryKey: staffKeys.appointments });
    void queryClient.invalidateQueries({ queryKey: ["staff", "appointment"] });
    onClose();
  }, [paid, onClose, queryClient]);

  return (
    <>
      <DialogHeader>
        <DialogTitle>Thu tiền tại quầy</DialogTitle>
        <DialogDescription className="text-slate-700">
          Khách chuyển khoản thì quét mã QR, hệ thống tự ghi nhận khi tiền vào. Khách trả tiền mặt
          thì xác nhận ở dưới.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 py-2">
        <div className="rounded-2xl border border-slate-200 bg-secondary p-4 text-sm text-slate-800">
          <p className="text-lg font-semibold text-slate-950">{target.pet_name}</p>
          <p className="mt-1">Chủ: {target.customer_name}</p>
          <p className="mt-1">Thời gian: {formatDateTimeVi(target.start_at)}</p>
          <p className="mt-3 text-2xl font-bold text-slate-950">{formatVND(target.total_amount)}</p>
        </div>

        {isPending && <p className="py-6 text-center text-sm text-slate-700">Đang tạo mã QR…</p>}

        {isError && (
          <p className="rounded-xl border border-dashed border-slate-300 p-3 text-center text-sm text-slate-700">
            {errorMessage(error)}
          </p>
        )}

        {qr && (
          <div className="flex flex-col items-center gap-3">
            <div className="rounded-2xl bg-white p-4 ring-1 ring-border">
              <img
                src={qr.qrImageUrl}
                alt={`Mã QR chuyển khoản ${formatVND(qr.amount)} cho lịch hẹn số ${target.id}`}
                width={224}
                height={224}
                className="size-56 object-contain"
              />
            </div>
            {qr.bank && (
              <dl className="w-full space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-600">Ngân hàng</dt>
                  <dd className="text-right font-medium text-slate-950">{qr.bank.name}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-600">Số tài khoản</dt>
                  <dd className="text-right font-medium text-slate-950">{qr.bank.accountNumber}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-600">Chủ tài khoản</dt>
                  <dd className="text-right font-medium text-slate-950">{qr.bank.accountName}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-600">Nội dung</dt>
                  <dd className="text-right font-medium text-slate-950">{qr.bank.content}</dd>
                </div>
              </dl>
            )}
            <p
              role="status"
              className="flex items-center gap-2 rounded-xl bg-surface-2/60 p-3 text-xs leading-[1.6] text-muted-foreground"
            >
              <span
                className="size-2 shrink-0 animate-pulse rounded-full bg-primary motion-reduce:animate-none"
                aria-hidden="true"
              />
              Đang chờ ngân hàng báo tiền vào…
            </p>
          </div>
        )}

        <label
          htmlFor="nurse-payment-confirm"
          className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-slate-800"
        >
          <input
            id="nurse-payment-confirm"
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="mt-1 size-5 shrink-0 cursor-pointer accent-teal-700"
          />
          Khách trả tiền mặt đủ {formatVND(target.total_amount)} tại quầy.
        </label>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
          className="min-h-11 border-slate-200 bg-muted text-slate-900 hover:bg-border"
        >
          Hủy
        </Button>
        <Button
          type="button"
          disabled={!confirmed || confirmPayment.isPending}
          onClick={() => confirmPayment.mutate(target)}
          className="min-h-11 bg-primary text-white hover:bg-primary/90 disabled:bg-border disabled:text-slate-600 disabled:opacity-100"
        >
          {confirmPayment.isPending ? "Đang lưu..." : "Xác nhận đã nhận tiền mặt"}
        </Button>
      </DialogFooter>
    </>
  );
}
