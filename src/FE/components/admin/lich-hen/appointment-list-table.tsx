import type { ReactNode } from "react";
import type { Appointment } from "@/FE/types";
import { APPT_STATUS, PAY_STATUS, formatApiDateTime, formatVND } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import {
  APPOINTMENT_TONE,
  AdminButton,
  DataTable,
  PAYMENT_TONE,
  Pagination,
  StatusPill,
  rowProps,
  tdClass,
  thClass,
  sttThClass,
  SttCell,
  trClass,
  type Paged,
} from "@/FE/components/admin/admin-ui";

/** Bảng lịch hẹn (cách xem "Danh sách") kèm phân trang; bấm dòng để mở chi tiết */
export function AppointmentListTable({
  paged,
  onOpen,
  busy = false,
  empty,
}: {
  paged: Paged<Appointment>;
  onOpen: (id: number) => void;
  /** Đang tải lại theo bộ lọc mới: giữ hàng tên cột, chỉ làm mờ dữ liệu */
  busy?: boolean;
  /** Dòng hiện khi không có lịch nào khớp bộ lọc */
  empty?: ReactNode;
}) {
  return (
    <div className="px-4 md:px-6">
      <DataTable minWidth={900} scrollKey={paged.page} busy={busy}>
        <thead>
          <tr>
            <th className={sttThClass}>STT</th>
            <th className={thClass}>Mã · thời gian</th>
            <th className={thClass}>Bé cưng · chủ nuôi</th>
            <th className={thClass}>Bác sĩ</th>
            <th className={thClass}>Trạng thái</th>
            <th className={thClass}>Thanh toán</th>
            <th className={cn(thClass, "text-right")}>Tổng tiền</th>
            <th className={thClass}>
              <span className="sr-only">Thao tác</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {paged.items.length === 0 && empty}
          {paged.items.map((a, i) => (
            <tr
              key={a.id}
              {...rowProps(() => onOpen(a.id))}
              className={cn(trClass, "cursor-pointer")}
            >
              <SttCell n={paged.offset + i + 1} />
              <td className={cn(tdClass, "whitespace-nowrap tabular-nums")}>
                <span className="font-mono text-xs text-muted-foreground">#{a.id}</span>
                <span className="block">{formatApiDateTime(a.start_at)}</span>
                <span className="block text-xs text-muted-foreground">{a.total_duration} phút</span>
              </td>
              <td className={tdClass}>
                <span className="font-semibold">{a.pet_name}</span>
                <span className="block text-xs text-muted-foreground">
                  {a.customer_name}
                  {a.customer_phone ? ` · ${a.customer_phone}` : ""}
                </span>
              </td>
              <td className={tdClass}>{a.doctor_name}</td>
              <td className={tdClass}>
                <StatusPill tone={APPOINTMENT_TONE[a.status] ?? "neutral"}>
                  {APPT_STATUS[a.status] ?? a.status}
                </StatusPill>
              </td>
              <td className={tdClass}>
                <StatusPill tone={PAYMENT_TONE[a.payment_status] ?? "neutral"}>
                  {PAY_STATUS[a.payment_status] ?? a.payment_status}
                </StatusPill>
              </td>
              <td className={cn(tdClass, "text-right font-semibold tabular-nums")}>
                {formatVND(a.total_amount)}
              </td>
              <td className={cn(tdClass, "text-right")}>
                <AdminButton variant="secondary" onClick={() => onOpen(a.id)}>
                  Chi tiết
                </AdminButton>
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>
      <Pagination {...paged} />
    </div>
  );
}
