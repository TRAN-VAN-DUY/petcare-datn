import { X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
import { useConfirmPaymentMutation } from "@/FE/hooks/queries/use-staff";
import { formatVND } from "@/FE/lib/format";
import { formatDateTimeVi } from "@/FE/lib/staff-format";
import type { AppointmentRow } from "@/FE/types";
import { AppointmentCardList, type AppointmentActions } from "./appointment-card";
import { sortByStart, unpaidOf } from "./nurse-format";
import { NurseTabHeading } from "./tab-heading";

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
  const unpaidAppointments = unpaidOf(sortByStart(appointments));
  const unpaidTotal = unpaidAppointments.reduce((sum, item) => sum + item.total_amount, 0);
  const keyword = search.trim().toLowerCase();
  const filteredUnpaid = unpaidAppointments.filter(
    (item) =>
      !keyword ||
      item.pet_name.toLowerCase().includes(keyword) ||
      item.customer_name.toLowerCase().includes(keyword),
  );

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

      <AppointmentCardList items={filteredUnpaid} actions={actions} />
    </div>
  );
}

/** Hộp xác nhận khách đã trả tiền tại quầy; target null là đóng */
export function CounterPaymentDialog({
  target,
  onClose,
}: {
  target: AppointmentRow | null;
  onClose: () => void;
}) {
  const confirmPayment = useConfirmPaymentMutation({
    onSuccess: () => {
      onClose();
      toast.success("Đã ghi nhận thanh toán tại quầy.");
    },
    onError: (error) =>
      toast.error(
        error instanceof Error
          ? error.message
          : "Không cập nhật được thanh toán, vui lòng thử lại.",
      ),
  });

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-200 bg-white text-slate-900 sm:max-w-md">
        {target && (
          <CounterPaymentForm
            target={target}
            pending={confirmPayment.isPending}
            onConfirm={() => confirmPayment.mutate(target)}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

// Tách riêng để ô "đã nhận đủ tiền" tự bỏ chọn mỗi lần mở hộp thoại.
function CounterPaymentForm({
  target,
  pending,
  onConfirm,
  onClose,
}: {
  target: AppointmentRow;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const [confirmed, setConfirmed] = useState(false);

  return (
    <>
      <DialogHeader>
        <DialogTitle>Xác nhận thanh toán tại quầy</DialogTitle>
        <DialogDescription className="text-slate-700">
          Chỉ xác nhận khi khách đã thanh toán đủ số tiền tại quầy.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 py-2">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">
          <p className="text-lg font-semibold text-slate-950">{target.pet_name}</p>
          <p className="mt-1">Chủ: {target.customer_name}</p>
          <p className="mt-1">Thời gian: {formatDateTimeVi(target.start_at)}</p>
          <p className="mt-3 text-2xl font-bold text-slate-950">{formatVND(target.total_amount)}</p>
        </div>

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
          Khách đã thanh toán đủ {formatVND(target.total_amount)} tại quầy.
        </label>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
          className="min-h-11 border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200"
        >
          Hủy
        </Button>
        <Button
          type="button"
          disabled={!confirmed || pending}
          onClick={onConfirm}
          className="min-h-11 bg-teal-800 text-white hover:bg-teal-900 disabled:bg-slate-300 disabled:text-slate-600 disabled:opacity-100"
        >
          {pending ? "Đang lưu..." : "Xác nhận đã thanh toán"}
        </Button>
      </DialogFooter>
    </>
  );
}
