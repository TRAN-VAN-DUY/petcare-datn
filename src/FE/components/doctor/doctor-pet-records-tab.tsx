import { useNavigate } from "@tanstack/react-router";
import { FileText, SearchX } from "lucide-react";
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
import { type PetRecordFilter } from "@/FE/components/doctor/doctor-portal-model";
import { inRange, sortByStart } from "@/FE/components/nurse/nurse-format";
import {
  DateRangeFilter,
  OwnerCell,
  PaymentStatusPill,
  PetCell,
  TimeCell,
} from "@/FE/components/portal/staff-table";
import { cn } from "@/FE/lib/utils";
import type { AppointmentRow } from "@/FE/types";

const emptyFilter: PetRecordFilter = { search: "", from: "", to: "" };

// Tab Hồ sơ bệnh án: các ca khám đã hoàn tất của bác sĩ, dạng bảng như trang admin, lọc theo tên và khoảng thời gian.
export function DoctorPetRecordsTab({
  records,
  filter,
  setFilter,
  loading,
  error,
}: {
  records: AppointmentRow[];
  filter: PetRecordFilter;
  setFilter: Dispatch<SetStateAction<PetRecordFilter>>;
  loading: boolean;
  error: boolean;
}) {
  const navigate = useNavigate();
  const completed = sortByStart(records.filter((r) => r.status === "COMPLETED")).reverse();
  const keyword = filter.search.trim().toLowerCase();
  const rows = completed.filter(
    (r) =>
      (!keyword ||
        r.pet_name.toLowerCase().includes(keyword) ||
        r.customer_name.toLowerCase().includes(keyword)) &&
      inRange(r.start_at, filter.from, filter.to),
  );
  const filtered = !!(keyword || filter.from || filter.to);
  const paged = usePaged(rows, 20, JSON.stringify(filter));
  const open = (id: number) =>
    void navigate({
      to: "/bac-si/$appointmentId",
      params: { appointmentId: String(id) },
      search: { tab: "pets" },
    });

  return (
    <div className="space-y-6">
      <div className="rounded-[24px] border border-slate-200 bg-card p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
        <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">Hồ sơ thú cưng</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          Hồ sơ bệnh án
        </h2>
      </div>

      <Panel bodyClassName="flex flex-col gap-2 xl:flex-row xl:items-center">
        <SearchBox
          value={filter.search}
          onChange={(search) => setFilter((prev) => ({ ...prev, search }))}
          label="Tìm hồ sơ bệnh án"
          placeholder="Tìm theo tên thú cưng hoặc chủ"
          className="min-w-0 flex-1"
        />
        <DateRangeFilter
          idPrefix="doctor-record"
          from={filter.from}
          to={filter.to}
          onChange={(range) => setFilter((prev) => ({ ...prev, ...range }))}
        />
        <ClearFiltersButton active={filtered} onClear={() => setFilter(emptyFilter)} />
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {loading ? (
          <LoadingBlock label="Đang tải hồ sơ bệnh án…" />
        ) : error ? (
          <ErrorBlock />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={760} scrollKey={paged.page} fitViewport>
              <thead>
                <tr>
                  <th className={sttThClass}>STT</th>
                  <th className={thClass}>Thú cưng</th>
                  <th className={thClass}>Chủ nuôi</th>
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
                    colSpan={6}
                    icon={filtered ? SearchX : FileText}
                    title={filtered ? "Không có hồ sơ khớp bộ lọc" : "Chưa có hồ sơ bệnh án nào"}
                    onClear={filtered ? () => setFilter(emptyFilter) : undefined}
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
                      <PetCell item={item} />
                    </td>
                    <td className={tdClass}>
                      <OwnerCell item={item} />
                    </td>
                    <td className={tdClass}>
                      <TimeCell value={item.start_at} />
                    </td>
                    <td className={tdClass}>
                      <PaymentStatusPill item={item} />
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
