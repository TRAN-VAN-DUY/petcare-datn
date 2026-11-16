import { Clock3, FileText, LogIn, Wallet } from "lucide-react";
import { Badge } from "@/FE/components/ui/badge";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent } from "@/FE/components/ui/card";
import {
  CHECK_IN_LABEL,
  EXAM_STATUS_LABEL,
  formatDateTimeVi,
  PAYMENT_STATUS_LABEL,
} from "@/FE/lib/staff-format";
import { formatVND } from "@/FE/lib/format";
import type { AppointmentRow, AppointmentStatus } from "@/FE/types";
import { paymentTone, statusTone } from "./nurse-format";

const CHECK_IN_TONE = (status: AppointmentStatus) =>
  CHECK_IN_LABEL(status) === "Đã check-in"
    ? "border-sky-200 bg-sky-50 text-sky-900"
    : "border-slate-300 bg-muted text-slate-700";

/** Thao tác trên thẻ lịch hẹn, dùng chung cho các tab */
export type AppointmentActions = {
  checkingInId: number | null;
  onCheckIn: (appointment: AppointmentRow) => void;
  onPayment: (appointment: AppointmentRow) => void;
};

/** Thẻ một lịch hẹn: thú cưng, trạng thái, nút check-in và thanh toán; onOpenRecord thay hai nút bằng nút mở hồ sơ */
export function AppointmentCard({
  appointment,
  busy,
  onCheckIn,
  onPayment,
  onOpenRecord,
}: {
  appointment: AppointmentRow;
  busy: boolean;
  onCheckIn: (appointment: AppointmentRow) => void;
  onPayment: (appointment: AppointmentRow) => void;
  onOpenRecord?: ((appointment: AppointmentRow) => void) | undefined;
}) {
  const canCheckIn = appointment.status === "BOOKED";
  const canPay = appointment.payment_status === "UNPAID" && appointment.status !== "CANCELLED";

  return (
    <Card className="rounded-[24px] border-slate-200 bg-card shadow-[0_8px_24px_rgba(15,23,42,0.03)]">
      <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-lg font-semibold text-slate-950">{appointment.pet_name}</p>
            <Badge variant="outline" className={CHECK_IN_TONE(appointment.status)}>
              {CHECK_IN_LABEL(appointment.status)}
            </Badge>
            <Badge variant="outline" className={statusTone[appointment.status]}>
              {EXAM_STATUS_LABEL[appointment.status]}
            </Badge>
            <Badge variant="outline" className={paymentTone[appointment.payment_status]}>
              {PAYMENT_STATUS_LABEL[appointment.payment_status]}
            </Badge>
          </div>
          <p className="text-sm text-slate-700">
            {appointment.customer_name} · BS. {appointment.doctor_name}
          </p>
          <p className="flex items-center gap-2 text-xs text-slate-700">
            <Clock3 className="size-3.5 text-teal-700" />
            {formatDateTimeVi(appointment.start_at)} · Tổng tiền:{" "}
            {formatVND(appointment.total_amount)}
          </p>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          {onOpenRecord && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenRecord(appointment)}
              className="min-h-11 rounded-xl border-teal-200 bg-accent text-teal-900 hover:bg-primary/15"
            >
              <FileText className="mr-2 size-4" />
              Mở hồ sơ
            </Button>
          )}
          {!onOpenRecord && canCheckIn && (
            <Button
              type="button"
              variant="secondary"
              disabled={busy || appointment.payment_status !== "PAID"}
              title={
                appointment.payment_status !== "PAID"
                  ? "Cần thanh toán trước khi check-in"
                  : undefined
              }
              onClick={() => onCheckIn(appointment)}
              className="min-h-11 rounded-xl border-teal-200 bg-accent text-teal-900 hover:bg-primary/15"
            >
              <LogIn className="mr-2 size-4" />
              {busy ? "Đang check-in..." : "Check-in"}
            </Button>
          )}
          {!onOpenRecord && canPay && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => onPayment(appointment)}
              className="min-h-11 rounded-xl border-slate-200 bg-card text-slate-800 hover:bg-muted"
            >
              <Wallet className="mr-2 size-4" />
              Thanh toán
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/** Danh sách thẻ lịch hẹn, gắn sẵn thao tác */
export function AppointmentCardList({
  items,
  actions,
  onOpenRecord,
}: {
  items: AppointmentRow[];
  actions: AppointmentActions;
  onOpenRecord?: ((appointment: AppointmentRow) => void) | undefined;
}) {
  return (
    <>
      {items.map((item) => (
        <AppointmentCard
          key={item.id}
          appointment={item}
          busy={actions.checkingInId === item.id}
          onCheckIn={actions.onCheckIn}
          onPayment={actions.onPayment}
          onOpenRecord={onOpenRecord}
        />
      ))}
    </>
  );
}
