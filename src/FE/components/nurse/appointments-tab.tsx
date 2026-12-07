import { type Dispatch, type SetStateAction } from "react";
import { CalendarX2, SearchX } from "lucide-react";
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
import { formatVND } from "@/FE/lib/format";
import { APPOINTMENT_STATUS_LABEL } from "@/FE/lib/staff-format";
import { cn } from "@/FE/lib/utils";
import type { AppointmentRow, AppointmentStatus } from "@/FE/types";
import { type AppointmentActions } from "./appointment-card";
import { NurseAppointmentDetail } from "./nurse-appointment-detail";
import {
  defaultAppointmentFilters,
  inRange,
  presetOf,
  sortByStart,
  type AppointmentFilters,
  doctorsOf,
} from "./nurse-format";
import {
  AppointmentStatusPill,
  DateRangeFilter,
  DoctorFilter,
  NurseSelect,
  OwnerCell,
  PaymentStatusPill,
  PetCell,
  RowActions,
  TimeCell,
} from "@/FE/components/portal/staff-table";
import { NurseTabHeading } from "./tab-heading";

/**
 * Tab Lịch hẹn khám bệnh: bảng như trang admin, mở ra là lịch hẹn tuần này.
 * Lọc theo tên bé/chủ, bác sĩ, khoảng thời gian, trạng thái; check-in, thu tiền, mở hồ sơ ngay trên dòng.
 */
export function NurseAppointmentsTab({
  appointments,
  loading,
  error,
  filters,
  onFiltersChange,
  actions,
  openedId,
  onOpenedIdChange: setOpenedId,
}: {
  appointments: AppointmentRow[];
  loading: boolean;
  error: boolean;
  filters: AppointmentFilters;
  onFiltersChange: Dispatch<SetStateAction<AppointmentFilters>>;
  actions: AppointmentActions;
  /** Lịch đang mở hồ sơ (trang giữ, để chuông thông báo mở thẳng được); có thì thay danh sách bằng hồ sơ */
  openedId: number | null;
  onOpenedIdChange: (id: number | null) => void;
}) {
  const set = (patch: Partial<AppointmentFilters>) =>
    onFiltersChange((prev) => ({ ...prev, ...patch }));

  const sorted = sortByStart(appointments);
  const keyword = filters.search.trim().toLowerCase();
  // Lọc mọi thứ trừ trạng thái, để đếm số lịch của từng trạng thái trên nhóm nút
  const base = sorted.filter(
    (item) =>
      (!keyword ||
        item.pet_name.toLowerCase().includes(keyword) ||
        item.customer_name.toLowerCase().includes(keyword)) &&
      (filters.doctor === "all" || String(item.doctor_id) === filters.doctor) &&
      inRange(item.start_at, filters.from, filters.to),
  );
  const rows = filters.status === "all" ? base : base.filter((i) => i.status === filters.status);
  const countOf = (status: string) => base.filter((i) => i.status === status).length;
  const isDefault =
    !keyword &&
    filters.doctor === "all" &&
    filters.status === "all" &&
    presetOf(filters.from, filters.to) === "week";
  const reset = () => onFiltersChange(defaultAppointmentFilters());
  const paged = usePaged(rows, 20, JSON.stringify(filters));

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
      <NurseTabHeading eyebrow="Lịch hẹn khám bệnh" title="Lịch hẹn của tất cả bệnh nhân" />

      {/* Bộ lọc nằm cùng hàng, bên phải ô tìm kiếm; màn hẹp thì tự xuống dòng */}
      <Panel bodyClassName="flex flex-wrap items-center gap-2">
        <SearchBox
          value={filters.search}
          onChange={(search) => set({ search })}
          label="Tìm lịch hẹn"
          placeholder="Tìm theo tên thú cưng hoặc chủ"
          className="min-w-[16rem] flex-1"
        />
        <DoctorFilter
          id="nurse-appointment-doctor"
          value={filters.doctor}
          onChange={(doctor) => set({ doctor })}
          doctors={doctorsOf(sorted)}
        />
        <NurseSelect
          id="nurse-appointment-status"
          label="Lọc theo trạng thái"
          value={filters.status}
          onChange={(status) => set({ status })}
          className="w-full sm:w-52"
        >
          <option value="all">Mọi trạng thái ({base.length})</option>
          {(Object.keys(APPOINTMENT_STATUS_LABEL) as AppointmentStatus[]).map((key) => (
            <option key={key} value={key}>
              {APPOINTMENT_STATUS_LABEL[key]} ({countOf(key)})
            </option>
          ))}
        </NurseSelect>
        <DateRangeFilter
          idPrefix="nurse-appointment"
          from={filters.from}
          to={filters.to}
          onChange={(range) => set(range)}
        />
        {/* Xoá bộ lọc: về mặc định là lịch hẹn tuần này */}
        <ClearFiltersButton active={!isDefault} onClear={reset} />
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {loading ? (
          <LoadingBlock label="Đang tải lịch hẹn…" />
        ) : error ? (
          <ErrorBlock />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={1100} scrollKey={paged.page} fitViewport>
              <thead>
                <tr>
                  <th className={sttThClass}>STT</th>
                  <th className={thClass}>Thời gian</th>
                  <th className={thClass}>Thú cưng</th>
                  <th className={thClass}>Chủ nuôi</th>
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
                {paged.items.length === 0 && (
                  <TableEmptyRow
                    colSpan={9}
                    icon={isDefault ? CalendarX2 : SearchX}
                    title={
                      isDefault ? "Tuần này chưa có lịch hẹn nào" : "Không có lịch hẹn khớp bộ lọc"
                    }
                    onClear={isDefault ? undefined : reset}
                  />
                )}
                {paged.items.map((item, i) => (
                  <tr
                    key={item.id}
                    {...rowProps(() => setOpenedId(item.id))}
                    className={cn(
                      trClass,
                      "cursor-pointer",
                      item.status === "CANCELLED" && "text-muted-foreground",
                    )}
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
                    <td className={cn(tdClass, "whitespace-nowrap")}>BS. {item.doctor_name}</td>
                    <td className={tdClass}>
                      <AppointmentStatusPill item={item} />
                    </td>
                    <td className={tdClass}>
                      <PaymentStatusPill item={item} />
                    </td>
                    <td className={cn(tdClass, "text-right font-semibold tabular-nums")}>
                      {formatVND(item.total_amount)}
                    </td>
                    <td className={tdClass}>
                      <RowActions
                        item={item}
                        actions={actions}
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
