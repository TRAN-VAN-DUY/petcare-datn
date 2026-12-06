import { useMemo, useState } from "react";
import { FileText, SearchX } from "lucide-react";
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
import { cn } from "@/FE/lib/utils";
import type { AppointmentRow } from "@/FE/types";
import { type AppointmentActions } from "./appointment-card";
import { NurseAppointmentDetail } from "./nurse-appointment-detail";
import { inRange, sortByStart, doctorsOf } from "./nurse-format";
import {
  DateRangeFilter,
  DoctorFilter,
  OwnerCell,
  PaymentStatusPill,
  PetCell,
  TimeCell,
} from "@/FE/components/portal/staff-table";
import { NurseTabHeading } from "./tab-heading";

type RecordFilter = { search: string; doctor: string; from: string; to: string };
const emptyRecordFilter: RecordFilter = { search: "", doctor: "all", from: "", to: "" };

/**
 * Hồ sơ bệnh án: các lịch hẹn đã hoàn tất, mới nhất trước, dạng bảng như trang admin
 * (hàng tên cột cố định, cuộn bên trong, phân trang). Lọc theo tên bé/chủ, bác sĩ, khoảng thời gian.
 */
export function NurseRecordsTab({
  appointments,
  loading,
  error,
  actions,
}: {
  appointments: AppointmentRow[];
  loading: boolean;
  error: boolean;
  actions: AppointmentActions;
}) {
  const [filter, setFilter] = useState<RecordFilter>(emptyRecordFilter);
  const [openedId, setOpenedId] = useState<number | null>(null);
  const set = (patch: Partial<RecordFilter>) => setFilter((prev) => ({ ...prev, ...patch }));

  const completed = useMemo(
    () => sortByStart(appointments.filter((item) => item.status === "COMPLETED")).reverse(),
    [appointments],
  );
  const keyword = filter.search.trim().toLowerCase();
  const rows = completed.filter(
    (item) =>
      (!keyword ||
        item.pet_name.toLowerCase().includes(keyword) ||
        item.customer_name.toLowerCase().includes(keyword)) &&
      (filter.doctor === "all" || String(item.doctor_id) === filter.doctor) &&
      inRange(item.start_at, filter.from, filter.to),
  );
  const filtered = !!(keyword || filter.doctor !== "all" || filter.from || filter.to);
  const paged = usePaged(rows, 20, JSON.stringify(filter));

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
      <NurseTabHeading eyebrow="Hồ sơ thú cưng" title="Hồ sơ bệnh án" />

      <Panel bodyClassName="flex flex-col gap-2 xl:flex-row xl:flex-wrap xl:items-center">
        <SearchBox
          value={filter.search}
          onChange={(search) => set({ search })}
          label="Tìm hồ sơ bệnh án"
          placeholder="Tìm theo tên thú cưng hoặc chủ"
          className="min-w-0 flex-1"
        />
        <ClearFiltersButton active={filtered} onClear={() => setFilter(emptyRecordFilter)} />
        <div className="hidden basis-full xl:block" aria-hidden />
        <DoctorFilter
          id="nurse-record-doctor"
          value={filter.doctor}
          onChange={(doctor) => set({ doctor })}
          doctors={doctorsOf(completed)}
        />
        <DateRangeFilter
          idPrefix="nurse-record"
          from={filter.from}
          to={filter.to}
          onChange={(range) => set(range)}
        />
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {loading ? (
          <LoadingBlock label="Đang tải hồ sơ bệnh án…" />
        ) : error ? (
          <ErrorBlock />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={860} scrollKey={paged.page}>
              <thead>
                <tr>
                  <th className={sttThClass}>STT</th>
                  <th className={thClass}>Thú cưng</th>
                  <th className={thClass}>Chủ nuôi</th>
                  <th className={thClass}>Bác sĩ</th>
                  <th className={thClass}>Ngày khám</th>
                  <th className={thClass}>Thanh toán</th>
                  <th className={thClass}>
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.items.length === 0 && (
                  <TableEmptyRow
                    colSpan={7}
                    icon={filtered ? SearchX : FileText}
                    title={filtered ? "Không có hồ sơ khớp bộ lọc" : "Chưa có hồ sơ bệnh án nào"}
                    onClear={filtered ? () => setFilter(emptyRecordFilter) : undefined}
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
                      <PaymentStatusPill item={item} />
                    </td>
                    <td className={cn(tdClass, "whitespace-nowrap text-right")}>
                      <button
                        type="button"
                        onClick={() => setOpenedId(item.id)}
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
