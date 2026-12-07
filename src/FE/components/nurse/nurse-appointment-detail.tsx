import { ArrowLeft, ClipboardList, LogIn, Wallet } from "lucide-react";
import {
  DataTable,
  Panel,
  SttCell,
  TableEmptyRow,
  sttThClass,
  tdClass,
  thClass,
  trClass,
} from "@/FE/components/admin/admin-ui";
import { cn } from "@/FE/lib/utils";
import { AppointmentSummaryCards } from "@/FE/components/doctor/appointment-summary-cards";
import { type AppointmentActions } from "@/FE/components/nurse/appointment-card";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent } from "@/FE/components/ui/card";
import { useStaffAppointment } from "@/FE/hooks/queries/use-staff";
import { formatVND } from "@/FE/lib/format";
import type { StaffAppointmentDetail } from "@/FE/types";

/**
 * Hồ sơ lịch hẹn cho y tá: chỉ xem thông tin (chủ, bé, dịch vụ, thanh toán, bác sĩ phụ trách).
 * Không có ghi chú khám và ô tick hoàn thành. Dưới cùng là check-in và thanh toán như ở danh sách.
 */
export function NurseAppointmentDetail({
  appointmentId,
  actions,
  onBack,
}: {
  appointmentId: number;
  actions: AppointmentActions;
  onBack: () => void;
}) {
  const detailQuery = useStaffAppointment(appointmentId);
  const detail = detailQuery.data;

  return (
    <div className="space-y-6">
      <Button
        type="button"
        variant="secondary"
        onClick={onBack}
        className="min-h-11 rounded-xl border-slate-200 bg-card text-slate-900 hover:bg-muted"
      >
        <ArrowLeft className="mr-2 size-4" />
        Quay lại danh sách
      </Button>

      {detailQuery.isLoading && (
        <p className="py-16 text-center text-sm text-slate-700">Đang tải hồ sơ lịch hẹn…</p>
      )}

      {!detailQuery.isLoading && (detailQuery.isError || !detail) && (
        <Card className="rounded-[24px] border-slate-200 bg-card">
          <CardContent className="p-6 text-center text-sm text-slate-700">
            Chưa tải được hồ sơ lịch hẹn này. Vui lòng thử lại sau.
          </CardContent>
        </Card>
      )}

      {detail && (
        <>
          <AppointmentSummaryCards detail={detail} showDoctorName />

          {/* Hồ sơ khám do bác sĩ ghi: tình trạng sức khỏe, cân nặng và ghi chú */}
          {detail.status === "COMPLETED" && (
            <Card className="rounded-[24px] border-slate-200 bg-card shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
              <CardContent className="space-y-4 p-5 sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Hồ sơ khám (bác sĩ ghi)
                </p>
                {detail.record ? (
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Tình trạng sức khỏe
                      </dt>
                      <dd className="mt-1 text-base text-slate-950">
                        {detail.record.health_status || "Chưa ghi nhận"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Cân nặng
                      </dt>
                      <dd className="mt-1 text-base text-slate-950">
                        {detail.record.weight_kg
                          ? `${Number(detail.record.weight_kg)} kg`
                          : "Chưa ghi nhận"}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Ghi chú khám
                      </dt>
                      <dd className="mt-1 whitespace-pre-line text-base text-slate-950">
                        {detail.record.notes || "Chưa ghi nhận"}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-sm text-slate-700">
                    Bác sĩ chưa ghi hồ sơ khám cho lịch hẹn này.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Danh sách dịch vụ: bảng như trang admin, dòng cuối là tổng cộng */}
          <Panel title="Dịch vụ" bodyClassName="p-0 md:p-0">
            <div className="px-4 md:px-6">
              <DataTable minWidth={560}>
                <thead>
                  <tr>
                    <th className={sttThClass}>STT</th>
                    <th className={thClass}>Dịch vụ</th>
                    <th className={cn(thClass, "text-right")}>Thời lượng</th>
                    <th className={cn(thClass, "text-right")}>Đơn giá</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.services.length === 0 && (
                    <TableEmptyRow
                      colSpan={4}
                      icon={ClipboardList}
                      title="Lịch hẹn chưa có dịch vụ nào"
                    />
                  )}
                  {detail.services.map((service, i) => (
                    <tr key={service.id} className={trClass}>
                      <SttCell n={i + 1} />
                      <td className={cn(tdClass, "font-medium")}>{service.service_name}</td>
                      <td className={cn(tdClass, "text-right tabular-nums")}>
                        {service.duration_minutes} phút
                      </td>
                      <td className={cn(tdClass, "text-right font-semibold tabular-nums")}>
                        {formatVND(service.price)}
                      </td>
                    </tr>
                  ))}
                  {detail.services.length > 0 && (
                    <tr>
                      <td
                        colSpan={2}
                        className={cn(tdClass, "border-b-0 text-right font-semibold")}
                      >
                        Tổng cộng
                      </td>
                      <td
                        className={cn(
                          tdClass,
                          "border-b-0 text-right tabular-nums text-muted-foreground",
                        )}
                      >
                        {detail.services.reduce((sum, sv) => sum + sv.duration_minutes, 0)} phút
                      </td>
                      <td
                        className={cn(
                          tdClass,
                          "border-b-0 text-right font-display text-base font-bold tabular-nums",
                        )}
                      >
                        {formatVND(detail.total_amount)}
                      </td>
                    </tr>
                  )}
                </tbody>
              </DataTable>
            </div>
          </Panel>

          <NurseDetailActions detail={detail} actions={actions} />
        </>
      )}
    </div>
  );
}

function NurseDetailActions({
  detail,
  actions,
}: {
  detail: StaffAppointmentDetail;
  actions: AppointmentActions;
}) {
  const canCheckIn = detail.status === "BOOKED";
  const canPay = detail.payment_status === "UNPAID" && detail.status !== "CANCELLED";
  const busy = actions.checkingInId === detail.id;
  const unpaid = detail.payment_status !== "PAID";

  if (!canCheckIn && !canPay) return null;

  return (
    <div className="flex flex-col items-center gap-3 pt-2">
      <div className="flex w-full flex-col items-stretch gap-6 sm:w-auto sm:flex-row sm:items-center sm:gap-12">
        {canCheckIn && (
          <Button
            type="button"
            variant="secondary"
            disabled={busy || unpaid}
            onClick={() => actions.onCheckIn(detail)}
            className="nurse-cta min-h-12 rounded-2xl bg-primary px-8 text-base font-bold text-primary-foreground shadow-lg ring-2 ring-primary/40 hover:bg-primary/90"
          >
            <LogIn className="mr-2 size-5" />
            {busy ? "Đang check-in..." : "Check-in"}
          </Button>
        )}
        {canPay && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => actions.onPayment(detail)}
            className="nurse-cta min-h-12 rounded-2xl bg-primary px-8 text-base font-bold text-primary-foreground shadow-lg ring-2 ring-primary/40 hover:bg-primary/90"
          >
            <Wallet className="mr-2 size-5" />
            Thanh toán
          </Button>
        )}
      </div>
      {canCheckIn && unpaid && (
        <p className="text-center text-sm italic text-slate-700">
          Cần thanh toán trước khi check-in.
        </p>
      )}
    </div>
  );
}
