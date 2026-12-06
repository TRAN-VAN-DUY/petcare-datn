import { useNavigate } from "@tanstack/react-router";
import { CalendarX2, FileText, SearchX } from "lucide-react";
import { type Dispatch, type SetStateAction } from "react";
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
import {
  defaultDoctorAppointmentFilter,
  type AppointmentFilter,
  type AppointmentView,
} from "@/FE/components/doctor/doctor-portal-model";
import { inRange, presetOf, sortByStart } from "@/FE/components/nurse/nurse-format";
import {
  AppointmentStatusPill,
  DateRangeFilter,
  OwnerCell,
  PaymentStatusPill,
  PetCell,
  TimeCell,
} from "@/FE/components/portal/staff-table";
import { formatVND } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import type { AppointmentRow } from "@/FE/types";

/**
 * Tab Lịch hẹn khám bệnh của bác sĩ: bảng như trang admin (hàng tên cột cố định, cuộn bên trong, phân trang).
 * Mục Sắp tới (chưa hoàn thành) hoặc Đã hoàn thành (mới nhất trước), chọn ở menu bên trái. Mở ra là tuần này.
 */
export function DoctorAppointmentsTab({
  appointments,
  view,
  filter,
  setFilter,
  loading,
  error,
}: {
  appointments: AppointmentRow[];
  view: AppointmentView;
  filter: AppointmentFilter;
  setFilter: Dispatch<SetStateAction<AppointmentFilter>>;
  loading: boolean;
  error: boolean;
}) {
  const navigate = useNavigate();
  const isCompletedView = view === "completed";
  const sorted = sortByStart(appointments.filter((a) => a.status !== "CANCELLED"));
  const viewItems = isCompletedView
    ? sorted.filter((a) => a.status === "COMPLETED").reverse()
    : sorted.filter((a) => a.status !== "COMPLETED");
  const keyword = filter.search.trim().toLowerCase();
  const rows = viewItems.filter(
    (a) =>
      (!keyword ||
        a.pet_name.toLowerCase().includes(keyword) ||
        a.customer_name.toLowerCase().includes(keyword)) &&
      inRange(a.start_at, filter.from, filter.to),
  );
  const isDefault = !keyword && presetOf(filter.from, filter.to) === "week";
  const reset = () => setFilter(defaultDoctorAppointmentFilter());
  const paged = usePaged(rows, 20, `${view}|${JSON.stringify(filter)}`);
  const open = (id: number) =>
    void navigate({
      to: "/bac-si/$appointmentId",
      params: { appointmentId: String(id) },
      search: { tab: "appointments" },
    });

  return (
    <div className="space-y-6">
      <div className="rounded-[24px] border border-slate-200 bg-card p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
        <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">Lịch hẹn khám bệnh</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          {isCompletedView ? "Lịch hẹn đã hoàn thành" : "Lịch hẹn sắp tới"}
        </h2>
      </div>

      <Panel bodyClassName="flex flex-col gap-2 xl:flex-row xl:items-center">
        <SearchBox
          value={filter.search}
          onChange={(search) => setFilter((prev) => ({ ...prev, search }))}
          label="Tìm lịch hẹn"
          placeholder="Tìm theo tên thú cưng hoặc chủ"
          className="min-w-0 flex-1"
        />
        <DateRangeFilter
          idPrefix="doctor-appointment"
          from={filter.from}
          to={filter.to}
          onChange={(range) => setFilter((prev) => ({ ...prev, ...range }))}
        />
        <ClearFiltersButton active={!isDefault} onClear={reset} />
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {loading ? (
          <LoadingBlock label="Đang tải lịch hẹn…" />
        ) : error ? (
          <ErrorBlock />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={900} scrollKey={paged.page} fitViewport>
              <thead>
                <tr>
                  <th className={sttThClass}>STT</th>
                  <th className={thClass}>Thời gian</th>
                  <th className={thClass}>Thú cưng</th>
                  <th className={thClass}>Chủ nuôi</th>
                  <th className={thClass}>Trạng thái</th>
                  <th className={thClass}>Thanh toán</th>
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
                    icon={isDefault ? CalendarX2 : SearchX}
                    title={
                      isDefault
                        ? isCompletedView
                          ? "Tuần này chưa có ca nào hoàn thành"
                          : "Tuần này chưa có lịch hẹn nào"
                        : "Không có lịch hẹn khớp bộ lọc"
                    }
                    onClear={isDefault ? undefined : reset}
                  />
                )}
                {paged.items.map((item, i) => (
                  <tr
                    key={item.id}
                    {...rowProps(() => open(item.id))}
                    className={cn(trClass, "cursor-pointer")}
                  >
                    <SttCell n={paged.offset + i + 1} />
                    <td className={tdClass}>
                      <TimeCell value={item.start_at} />
                    </td>
                    <td className={tdClass}>
                      <PetCell item={item} />
                    </td>
                    <td className={tdClass}>
                      <OwnerCell item={item} />
                    </td>
                    <td className={tdClass}>
                      <AppointmentStatusPill item={item} />
                    </td>
                    <td className={tdClass}>
                      <PaymentStatusPill item={item} />
                    </td>
                    <td className={cn(tdClass, "text-right font-semibold tabular-nums")}>
                      {formatVND(item.total_amount)}
                    </td>
                    <td className={cn(tdClass, "text-right")}>
                      <button
                        type="button"
                        onClick={() => open(item.id)}
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <FileText className="size-4" aria-hidden />
                        Mở hồ sơ
                      </button>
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
