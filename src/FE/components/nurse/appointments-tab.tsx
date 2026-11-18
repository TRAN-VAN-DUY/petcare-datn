import { X } from "lucide-react";
import { useState, type Dispatch, type SetStateAction } from "react";
import {
  AdminButton,
  FilterChips,
  Panel,
  SearchBox,
  fieldClass,
} from "@/FE/components/admin/admin-ui";
import { WEEKDAY_LABEL } from "@/FE/lib/date";
import { APPOINTMENT_STATUS_LABEL, dateKeyOf, toDateKey } from "@/FE/lib/staff-format";
import { cn } from "@/FE/lib/utils";
import type { AppointmentRow, AppointmentStatus } from "@/FE/types";
import { AppointmentCardList, type AppointmentActions } from "./appointment-card";
import { NurseAppointmentDetail } from "./nurse-appointment-detail";
import {
  addDays,
  emptyAppointmentFilters,
  formatDayMonth,
  groupByDate,
  parseDateKey,
  sortByStart,
  weekdayOfDate,
  type AppointmentFilters,
} from "./nurse-format";
import { NurseTabHeading } from "./tab-heading";

/** Tab Lịch hẹn khám bệnh: lọc theo tên, khoảng ngày, trạng thái; nhóm theo ngày */
export function NurseAppointmentsTab({
  appointments,
  loading,
  error,
  filters,
  onFiltersChange,
  actions,
}: {
  appointments: AppointmentRow[];
  loading: boolean;
  error: boolean;
  filters: AppointmentFilters;
  onFiltersChange: Dispatch<SetStateAction<AppointmentFilters>>;
  actions: AppointmentActions;
}) {
  // Lịch đang mở hồ sơ; khi có thì thay cả danh sách bằng hồ sơ lịch hẹn đó
  const [openedId, setOpenedId] = useState<number | null>(null);
  const todayKey = toDateKey(new Date());
  const tomorrowKey = toDateKey(addDays(parseDateKey(todayKey), 1));
  const set = (patch: Partial<AppointmentFilters>) =>
    onFiltersChange((prev) => ({ ...prev, ...patch }));

  const formatGroupLabel = (key: string) => {
    if (key === todayKey) return "Hôm nay";
    if (key === tomorrowKey) return "Ngày mai";
    const date = parseDateKey(key);
    return `${WEEKDAY_LABEL[weekdayOfDate(date)]}, ${formatDayMonth(date)}/${date.getFullYear()}`;
  };

  const keyword = filters.search.trim().toLowerCase();
  const filteredAppointments = sortByStart(appointments).filter((item) => {
    const matchesKeyword =
      !keyword ||
      item.pet_name.toLowerCase().includes(keyword) ||
      item.customer_name.toLowerCase().includes(keyword);
    const dateKey = dateKeyOf(item.start_at);
    const matchesFrom = !filters.from || dateKey >= filters.from;
    const matchesTo = !filters.to || dateKey <= filters.to;
    const matchesStatus = filters.status === "all" || item.status === filters.status;
    return matchesKeyword && matchesFrom && matchesTo && matchesStatus;
  });
  const appointmentGroups = groupByDate(filteredAppointments);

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

      {/* Thanh lọc cùng kiểu trang admin */}
      <Panel bodyClassName="space-y-4">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="flex-1">
            <SearchBox
              value={filters.search}
              onChange={(search) => set({ search })}
              label="Tìm lịch hẹn"
              placeholder="Tìm theo tên thú cưng hoặc chủ"
            />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="nurse-appointment-from" className="sr-only">
              Từ ngày
            </label>
            <input
              id="nurse-appointment-from"
              type="date"
              className={cn(fieldClass, "min-w-0 flex-1 sm:w-44 sm:flex-none")}
              value={filters.from}
              onChange={(event) => set({ from: event.target.value })}
            />
            <span className="text-muted-foreground" aria-hidden>
              –
            </span>
            <label htmlFor="nurse-appointment-to" className="sr-only">
              Đến ngày
            </label>
            <input
              id="nurse-appointment-to"
              type="date"
              className={cn(fieldClass, "min-w-0 flex-1 sm:w-44 sm:flex-none")}
              value={filters.to}
              onChange={(event) => set({ to: event.target.value })}
            />
          </div>
          {(filters.search || filters.from || filters.to || filters.status !== "all") && (
            <AdminButton
              variant="ghost"
              icon={X}
              onClick={() => onFiltersChange(emptyAppointmentFilters)}
            >
              Bỏ lọc
            </AdminButton>
          )}
        </div>
        <FilterChips
          label="Lọc theo trạng thái"
          value={filters.status}
          onChange={(status) => set({ status })}
          options={[
            { value: "all", label: "Tất cả" },
            ...(Object.keys(APPOINTMENT_STATUS_LABEL) as AppointmentStatus[]).map((key) => ({
              value: key as string,
              label: APPOINTMENT_STATUS_LABEL[key],
            })),
          ]}
        />
      </Panel>

      {loading && <p className="py-10 text-center text-sm text-slate-700">Đang tải lịch hẹn…</p>}

      {!loading && error && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
          Không tải được lịch hẹn. Vui lòng thử lại sau.
        </p>
      )}

      {!loading && !error && appointmentGroups.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
          Không có lịch hẹn nào phù hợp.
        </p>
      )}

      {appointmentGroups.map((group) => (
        <section key={group.key} className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-700">
            {formatGroupLabel(group.key)} · {group.items.length} lịch hẹn
          </h3>
          <AppointmentCardList
            items={group.items}
            actions={actions}
            onOpenRecord={(appointment) => setOpenedId(appointment.id)}
          />
        </section>
      ))}
    </div>
  );
}
