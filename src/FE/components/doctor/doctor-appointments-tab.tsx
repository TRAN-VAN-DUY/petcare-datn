import { useNavigate } from "@tanstack/react-router";
import { Clock3, X } from "lucide-react";
import { type Dispatch, type SetStateAction } from "react";
import { AdminButton, Panel, SearchBox, fieldClass } from "@/FE/components/admin/admin-ui";
import {
  addDays,
  createDateKey,
  formatDayMonth,
  parseDateKey,
  weekdayLabels,
  type AppointmentFilter,
  type AppointmentView,
  type UpcomingAppointment,
} from "@/FE/components/doctor/doctor-portal-model";
import { Badge } from "@/FE/components/ui/badge";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent } from "@/FE/components/ui/card";
import { formatDateTime } from "@/FE/lib/format";
import { dateKeyOf } from "@/FE/lib/staff-format";
import { cn } from "@/FE/lib/utils";

/** Lọc theo tên bé/chủ và khoảng ngày, rồi gom lịch hẹn liên tiếp cùng ngày thành nhóm */
function groupAppointmentsByDay(items: UpcomingAppointment[], filter: AppointmentFilter) {
  const keyword = filter.search.trim().toLowerCase();
  const filtered = items.filter((item) => {
    const dateKey = dateKeyOf(item.scheduled_at);
    const matchesName =
      !keyword ||
      (item.pets?.name ?? "").toLowerCase().includes(keyword) ||
      (item.profiles?.full_name ?? "").toLowerCase().includes(keyword);
    const matchesFrom = !filter.from || dateKey >= filter.from;
    const matchesTo = !filter.to || dateKey <= filter.to;
    return matchesName && matchesFrom && matchesTo;
  });
  return filtered.reduce<Array<{ key: string; items: UpcomingAppointment[] }>>((groups, item) => {
    const key = dateKeyOf(item.scheduled_at);
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.key === key) {
      lastGroup.items.push(item);
    } else {
      groups.push({ key, items: [item] });
    }
    return groups;
  }, []);
}

// Tab Lịch hẹn khám bệnh: mục Sắp tới (chưa hoàn thành) hoặc Đã hoàn thành (mới nhất trước), chọn ở menu bên trái. Có thanh lọc và nhóm theo ngày.
export function DoctorAppointmentsTab({
  appointments,
  view,
  filter,
  setFilter,
  loading: appointmentsLoading,
  error: appointmentsError,
}: {
  appointments: UpcomingAppointment[];
  view: AppointmentView;
  filter: AppointmentFilter;
  setFilter: Dispatch<SetStateAction<AppointmentFilter>>;
  loading: boolean;
  error: boolean;
}) {
  const navigate = useNavigate();
  const { search: appointmentSearch, from: appointmentFrom, to: appointmentTo } = filter;
  const setAppointmentSearch = (search: string) =>
    setFilter((previous) => ({ ...previous, search }));
  const setAppointmentFrom = (from: string) => setFilter((previous) => ({ ...previous, from }));
  const setAppointmentTo = (to: string) => setFilter((previous) => ({ ...previous, to }));

  // Sắp tới: lịch chưa hoàn thành, theo thứ tự thời gian. Đã hoàn thành: toàn bộ lịch đã xong, mới nhất trước.
  const isCompletedView = view === "completed";
  const viewItems = isCompletedView
    ? appointments.filter((item) => item.status === "COMPLETED").reverse()
    : appointments.filter((item) => item.status !== "COMPLETED");
  const appointmentGroups = groupAppointmentsByDay(viewItems, filter);

  const todayKey = createDateKey(new Date());
  const tomorrowKey = createDateKey(addDays(parseDateKey(todayKey), 1));
  const formatGroupLabel = (key: string) => {
    if (key === todayKey) return "Hôm nay";
    if (key === tomorrowKey) return "Ngày mai";
    const date = parseDateKey(key);
    return `${weekdayLabels[(date.getDay() + 6) % 7]}, ${formatDayMonth(date)}/${date.getFullYear()}`;
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[24px] border border-slate-200 bg-card p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
        <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">Lịch hẹn khám bệnh</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          {isCompletedView ? "Lịch hẹn đã hoàn thành" : "Lịch hẹn sắp tới"}
        </h2>
      </div>

      {/* Thanh lọc cùng kiểu trang admin */}
      <Panel bodyClassName="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="flex-1">
          <SearchBox
            value={appointmentSearch}
            onChange={setAppointmentSearch}
            label="Tìm lịch hẹn"
            placeholder="Tìm theo tên thú cưng"
          />
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="appointment-from" className="sr-only">
            Từ ngày
          </label>
          <input
            id="appointment-from"
            type="date"
            className={cn(fieldClass, "min-w-0 flex-1 sm:w-44 sm:flex-none")}
            value={appointmentFrom}
            onChange={(event) => setAppointmentFrom(event.target.value)}
          />
          <span className="text-muted-foreground" aria-hidden>
            –
          </span>
          <label htmlFor="appointment-to" className="sr-only">
            Đến ngày
          </label>
          <input
            id="appointment-to"
            type="date"
            className={cn(fieldClass, "min-w-0 flex-1 sm:w-44 sm:flex-none")}
            value={appointmentTo}
            onChange={(event) => setAppointmentTo(event.target.value)}
          />
        </div>
        {(appointmentSearch || appointmentFrom || appointmentTo) && (
          <AdminButton
            variant="ghost"
            icon={X}
            onClick={() => {
              setAppointmentSearch("");
              setAppointmentFrom("");
              setAppointmentTo("");
            }}
          >
            Bỏ lọc
          </AdminButton>
        )}
      </Panel>

      {appointmentsLoading && (
        <p className="py-10 text-center text-sm text-slate-700">Đang tải lịch hẹn…</p>
      )}

      {!appointmentsLoading && appointmentsError && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
          Không tải được lịch hẹn. Vui lòng thử lại sau.
        </p>
      )}

      {!appointmentsLoading && !appointmentsError && appointmentGroups.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
          {isCompletedView
            ? "Chưa có lịch hẹn đã hoàn thành nào phù hợp."
            : "Không có lịch hẹn sắp tới nào phù hợp."}
        </p>
      )}

      {appointmentGroups.map((group) => (
        <section key={group.key} className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-700">
            {formatGroupLabel(group.key)} · {group.items.length} lịch hẹn
          </h3>
          {group.items.map((item) => (
            <Card
              key={item.id}
              className="rounded-[24px] border-slate-200 bg-card shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift"
            >
              <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-lg font-semibold text-slate-950">
                      {item.pets?.name ?? "Chưa có tên"}
                    </p>
                    {item.status === "CANCELLED" && (
                      <Badge variant="outline" className="border-slate-300 bg-muted text-slate-700">
                        Đã hủy
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-700">
                    {item.profiles?.full_name ?? "Chưa cập nhật"} · {item.pets?.species ?? ""}
                  </p>
                  <p className="mt-2 flex items-center gap-2 text-xs text-slate-700">
                    <Clock3 className="size-3.5 text-teal-700" />
                    {formatDateTime(item.scheduled_at)}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  className="min-h-11 shrink-0 rounded-xl border-teal-200 bg-accent text-teal-900 hover:bg-primary/15"
                  disabled={item.status === "CANCELLED"}
                  onClick={() => {
                    // Lịch đã hủy không mở được hồ sơ
                    if (item.status === "CANCELLED") return;
                    void navigate({
                      to: "/bac-si/$appointmentId",
                      params: { appointmentId: item.id },
                      search: { tab: "appointments" },
                    });
                  }}
                >
                  {item.status === "CANCELLED" ? "Lịch đã hủy" : "Mở hồ sơ"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </section>
      ))}
    </div>
  );
}
