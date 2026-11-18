import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BadgeCheck, CircleDollarSign, Hourglass, ReceiptText, SearchX } from "lucide-react";
import type { Appointment } from "@/FE/types";
import { PAY_METHOD, PAY_STATUS, formatApiDateTime, formatVND } from "@/FE/lib/format";
import { useAdminAppointments } from "@/FE/hooks/queries/use-admin";
import { useDebounced } from "@/FE/hooks/use-debounced";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  DataTable,
  Pagination,
  usePaged,
  EmptyState,
  ErrorBlock,
  FilterSelect,
  LoadingBlock,
  PAYMENT_TONE,
  PageHeader,
  Panel,
  SearchBox,
  StatCard,
  StatusPill,
  tdClass,
  thClass,
  TableEmptyRow,
  ClearFiltersButton,
  sttThClass,
  SttCell,
  trClass,
  rowProps,
} from "@/FE/components/admin/admin-ui";
import { CounterPaymentDialog } from "@/FE/components/admin/counter-payment";
import { AppointmentDialog } from "@/FE/components/admin/appointment-dialog";

export const Route = createFileRoute("/admin/thanh-toan")({
  component: PaymentsPage,
});

type PayFilter = "all" | "UNPAID" | "PAID";
type MethodFilter = "all" | "ONLINE" | "COUNTER";

function PaymentsPage() {
  const [status, setStatus] = useState<PayFilter>("UNPAID");
  const [method, setMethod] = useState<MethodFilter>("all");
  const [keyword, setKeyword] = useState("");
  const [paying, setPaying] = useState<Appointment | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);

  const { data, isLoading, isError, refetch, isPlaceholderData } = useAdminAppointments({
    keyword: useDebounced(keyword),
  });

  // Lịch đã huỷ không tính vào khoản phải thu
  const list = (data ?? []).filter((a) => a.status !== "CANCELLED");
  const base = list.filter((a) => method === "all" || a.payment_method === method);
  const rows = base.filter((a) => status === "all" || a.payment_status === status);
  const filtered = !!(keyword || status !== "all" || method !== "all");
  /** Xoá hết bộ lọc một lần để xem tất cả */
  const clearFilters = () => {
    setKeyword("");
    setStatus("all");
    setMethod("all");
  };
  const paged = usePaged(rows);

  const sum = (items: Appointment[]) => items.reduce((s, a) => s + a.total_amount, 0);
  const paid = list.filter((a) => a.payment_status === "PAID");
  const unpaid = list.filter((a) => a.payment_status === "UNPAID");

  return (
    <div className="space-y-6">
      <PageHeader title="Thanh toán" />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Tổng tiền đã thu"
          value={formatVND(sum(paid))}
          hint={`${paid.length} lịch hẹn`}
          icon={BadgeCheck}
        />
        <StatCard
          label="Tổng tiền chờ thu"
          value={formatVND(sum(unpaid))}
          hint={`${unpaid.length} lịch hẹn`}
          icon={Hourglass}
          tone="warn"
        />
        <StatCard
          label="Lịch chọn thanh toán online"
          value={list.filter((a) => a.payment_method === "ONLINE").length}
          hint={`${list.filter((a) => a.payment_method === "COUNTER").length} lịch trả tại quầy`}
          icon={CircleDollarSign}
          tone="neutral"
        />
      </div>

      <Panel bodyClassName="flex flex-wrap items-center gap-4">
        <SearchBox
          value={keyword}
          onChange={setKeyword}
          label="Tìm giao dịch"
          placeholder="Tên khách, tên bé"
          className="lg:max-w-sm"
        />
        <div className="contents">
          <FilterSelect
            label="Trạng thái"
            className="min-w-[240px]"
            value={status}
            onChange={setStatus}
            options={[
              {
                value: "UNPAID",
                label: "Chờ thu",
                count: base.filter((a) => a.payment_status === "UNPAID").length,
              },
              {
                value: "PAID",
                label: "Đã thu",
                count: base.filter((a) => a.payment_status === "PAID").length,
              },
              { value: "all", label: "Tất cả", count: base.length },
            ]}
          />
          <FilterSelect
            label="Phương thức"
            className="min-w-[240px]"
            value={method}
            onChange={setMethod}
            options={[
              { value: "all", label: "Mọi phương thức" },
              { value: "COUNTER", label: "Tại quầy" },
              { value: "ONLINE", label: "Online" },
            ]}
          />
        </div>
        <ClearFiltersButton active={filtered} onClear={clearFilters} />
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {isLoading ? (
          <LoadingBlock />
        ) : isError ? (
          <ErrorBlock onRetry={() => void refetch()} />
        ) : list.length === 0 && !filtered ? (
          <EmptyState icon={ReceiptText} title="Chưa có giao dịch nào" />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={860} scrollKey={paged.page} busy={isPlaceholderData}>
              <thead>
                <tr>
                  <th className={sttThClass}>STT</th>
                  <th className={thClass}>Mã lịch</th>
                  <th className={thClass}>Bé cưng · chủ nuôi</th>
                  <th className={thClass}>Ngày khám</th>
                  <th className={thClass}>Phương thức</th>
                  <th className={thClass}>Trạng thái</th>
                  <th className={cn(thClass, "text-right")}>Số tiền</th>
                  <th className={thClass}>
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.items.length === 0 && (
                  <TableEmptyRow
                    colSpan={8}
                    icon={SearchX}
                    title={
                      status === "UNPAID" && !keyword && method === "all"
                        ? "Không còn khoản nào chờ thu"
                        : "Không có giao dịch khớp bộ lọc"
                    }
                    onClear={filtered ? clearFilters : undefined}
                  />
                )}
                {paged.items.map((a, i) => (
                  <tr
                    key={a.id}
                    {...rowProps(() => setOpenId(a.id))}
                    className={cn(trClass, "cursor-pointer")}
                  >
                    <SttCell n={paged.offset + i + 1} />
                    <td className={cn(tdClass, "font-mono text-xs")}>#{a.id}</td>
                    <td className={tdClass}>
                      <span className="font-semibold">{a.pet_name}</span>
                      <span className="block text-xs text-muted-foreground">{a.customer_name}</span>
                    </td>
                    <td className={cn(tdClass, "whitespace-nowrap tabular-nums")}>
                      {formatApiDateTime(a.start_at)}
                    </td>
                    <td className={tdClass}>{PAY_METHOD[a.payment_method] ?? a.payment_method}</td>
                    <td className={tdClass}>
                      <StatusPill tone={PAYMENT_TONE[a.payment_status] ?? "neutral"}>
                        {PAY_STATUS[a.payment_status] ?? a.payment_status}
                      </StatusPill>
                    </td>
                    <td className={cn(tdClass, "text-right font-semibold tabular-nums")}>
                      {formatVND(a.total_amount)}
                    </td>
                    <td className={cn(tdClass, "text-right")}>
                      {a.payment_status === "UNPAID" && (
                        <AdminButton variant="secondary" onClick={() => setPaying(a)}>
                          Thu tiền
                        </AdminButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination {...paged} />
          </div>
        )}
      </Panel>

      {openId !== null && <AppointmentDialog id={openId} onClose={() => setOpenId(null)} />}
      {paying && <CounterPaymentDialog appt={paying} onClose={() => setPaying(null)} />}
    </div>
  );
}
