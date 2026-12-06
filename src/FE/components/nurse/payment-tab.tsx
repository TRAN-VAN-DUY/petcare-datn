import { SearchX, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  ClearFiltersButton,
  DataTable,
  ErrorBlock,
  LoadingBlock,
  Pagination,
  Panel,
  SearchBox,
  SttCell,
  TableEmptyRow,
  rowProps,
  sttThClass,
  tdClass,
  thClass,
  trClass,
  usePaged,
} from "@/FE/components/admin/admin-ui";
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
import { cn } from "@/FE/lib/utils";
import type { AppointmentRow } from "@/FE/types";
import { type AppointmentActions } from "./appointment-card";
import { inRange, sortByStart, unpaidOf, doctorsOf } from "./nurse-format";
import { NurseAppointmentDetail } from "./nurse-appointment-detail";
import {
  AppointmentStatusPill,
  DateRangeFilter,
  DoctorFilter,
  OwnerCell,
  PetCell,
  RowActions,
  TimeCell,
} from "@/FE/components/portal/staff-table";
import { NurseTabHeading } from "./tab-heading";

// Hỏi lại trạng thái thanh toán mỗi 4 giây khi đang hiện mã QR (giống khung thanh toán online của khách)
const PAYMENT_POLL_MS = 4000;

/**
 * Tab Thanh toán tại quầy: bảng lịch hẹn chưa thanh toán như trang admin.
 * Lọc theo tên, bác sĩ, khoảng thời gian; "Tổng cần thu" tính theo đúng các dòng đang lọc.
 */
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
  const [range, setRange] = useState({ from: "", to: "" });
  const [doctor, setDoctor] = useState("all");

  const unpaid = unpaidOf(sortByStart(appointments));
  const keyword = search.trim().toLowerCase();
  const rows = unpaid.filter(
    (item) =>
      (!keyword ||
        item.pet_name.toLowerCase().includes(keyword) ||
        item.customer_name.toLowerCase().includes(keyword)) &&
      (doctor === "all" || String(item.doctor_id) === doctor) &&
      inRange(item.start_at, range.from, range.to),
  );
  const total = rows.reduce((sum, item) => sum + item.total_amount, 0);
  const filtered = !!(keyword || doctor !== "all" || range.from || range.to);
  const clear = () => {
    onSearchChange("");
    setDoctor("all");
    setRange({ from: "", to: "" });
  };
  const paged = usePaged(rows, 20, `${keyword}|${doctor}|${range.from}|${range.to}`);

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

      <Panel bodyClassName="flex flex-col gap-2 xl:flex-row xl:flex-wrap xl:items-center">
        <SearchBox
          value={search}
          onChange={onSearchChange}
          label="Tìm lịch chờ thanh toán"
          placeholder="Tìm theo tên thú cưng hoặc chủ"
          className="min-w-0 flex-1"
        />
        {/* Tổng tiền theo bộ lọc đang chọn */}
        <p
          aria-live="polite"
          className="flex min-h-11 shrink-0 items-center justify-between gap-2 rounded-xl bg-warning/10 px-4 text-sm ring-1 ring-warning/30"
        >
          <span className="text-muted-foreground">
            Cần thu <span className="tabular-nums">({rows.length})</span>
          </span>
          <span className="font-display text-base font-bold tabular-nums">{formatVND(total)}</span>
        </p>
        <ClearFiltersButton active={filtered} onClear={clear} />
        <div className="hidden basis-full xl:block" aria-hidden />
        <DoctorFilter
          id="nurse-payment-doctor"
          value={doctor}
          onChange={setDoctor}
          doctors={doctorsOf(unpaid)}
        />
        <DateRangeFilter
          idPrefix="nurse-payment"
          from={range.from}
          to={range.to}
          onChange={setRange}
        />
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {loading ? (
          <LoadingBlock label="Đang tải danh sách thanh toán…" />
        ) : error ? (
          <ErrorBlock />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={980} scrollKey={paged.page}>
              <thead>
                <tr>
                  <th className={sttThClass}>STT</th>
                  <th className={thClass}>Thú cưng</th>
                  <th className={thClass}>Chủ nuôi</th>
                  <th className={thClass}>Bác sĩ</th>
                  <th className={thClass}>Thời gian</th>
                  <th className={thClass}>Trạng thái</th>
                  <th className={cn(thClass, "text-right")}>Tổng tiền</th>
                  <th className={thClass}>
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.items.length === 0 && (
                  <TableEmptyRow
                    colSpan={8}
                    icon={filtered ? SearchX : Wallet}
                    title={
                      filtered
                        ? "Không có lịch khớp bộ lọc"
                        : "Không có lịch hẹn nào chờ thanh toán"
                    }
                    onClear={filtered ? clear : undefined}
                  />
                )}
                {paged.items.map((item, i) => (
                  <tr
                    key={item.id}
                    {...rowProps(() => setOpenedId(item.id))}
                    className={cn(trClass, "cursor-pointer")}
                  >
                    <SttCell n={paged.offset + i + 1} />
                    <td className={tdClass}>
                      <PetCell item={item} />
                    </td>
                    <td className={tdClass}>
                      <OwnerCell item={item} />
                    </td>
                    <td className={cn(tdClass, "whitespace-nowrap")}>BS. {item.doctor_name}</td>
                    <td className={tdClass}>
                      <TimeCell value={item.start_at} />
                    </td>
                    <td className={tdClass}>
                      <AppointmentStatusPill item={item} />
                    </td>
                    <td className={cn(tdClass, "text-right font-semibold tabular-nums")}>
                      {formatVND(item.total_amount)}
                    </td>
                    <td className={tdClass}>
                      <RowActions
                        item={item}
                        actions={actions}
                        showCheckIn={false}
                        onOpen={() => setOpenedId(item.id)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination {...paged} />
          </div>
        )}
      </Panel>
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
