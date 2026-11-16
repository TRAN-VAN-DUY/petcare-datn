import { Clock3, X } from "lucide-react";
import { useState } from "react";
import { AdminButton, Panel, SearchBox, fieldClass } from "@/FE/components/admin/admin-ui";
import { type AppointmentActions } from "@/FE/components/nurse/appointment-card";
import { NurseAppointmentDetail } from "@/FE/components/nurse/nurse-appointment-detail";
import { Badge } from "@/FE/components/ui/badge";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent } from "@/FE/components/ui/card";
import { formatDateTimeVi, dateKeyOf } from "@/FE/lib/staff-format";
import { cn } from "@/FE/lib/utils";
import type { AppointmentRow } from "@/FE/types";
import { sortByStart } from "./nurse-format";
import { NurseTabHeading } from "./tab-heading";

type RecordFilter = { search: string; date: string };

const emptyRecordFilter: RecordFilter = { search: "", date: "" };

/**
 * Hồ sơ bệnh án của thú cưng: các lịch hẹn đã hoàn tất, mới nhất trước, lọc theo tên bé và ngày khám.
 * Mở hồ sơ để xem thông tin lịch hẹn (chỉ xem), giống cổng bác sĩ.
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

  if (openedId !== null) {
    return (
      <NurseAppointmentDetail
        appointmentId={openedId}
        actions={actions}
        onBack={() => setOpenedId(null)}
      />
    );
  }

  const keyword = filter.search.trim().toLowerCase();
  const completed = sortByStart(
    appointments.filter((item) => item.status === "COMPLETED"),
  ).reverse();
  const filtered = completed.filter((item) => {
    const matchesName = !keyword || item.pet_name.toLowerCase().includes(keyword);
    const matchesDate = !filter.date || dateKeyOf(item.start_at) === filter.date;
    return matchesName && matchesDate;
  });

  return (
    <div className="space-y-6">
      <NurseTabHeading eyebrow="Hồ sơ thú cưng" title="Hồ sơ bệnh án" />

      {/* Thanh lọc cùng kiểu trang admin */}
      <Panel bodyClassName="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="flex-1">
          <SearchBox
            value={filter.search}
            onChange={(search) => setFilter((prev) => ({ ...prev, search }))}
            label="Tìm hồ sơ bệnh án"
            placeholder="Tìm theo tên thú cưng"
          />
        </div>
        <label htmlFor="nurse-record-date" className="sr-only">
          Ngày khám
        </label>
        <input
          id="nurse-record-date"
          type="date"
          className={cn(fieldClass, "min-w-0 flex-1 sm:w-44 sm:flex-none")}
          value={filter.date}
          onChange={(event) => setFilter((prev) => ({ ...prev, date: event.target.value }))}
        />
        {(filter.search || filter.date) && (
          <AdminButton variant="ghost" icon={X} onClick={() => setFilter(emptyRecordFilter)}>
            Bỏ lọc
          </AdminButton>
        )}
      </Panel>

      {loading && (
        <p className="py-10 text-center text-sm text-slate-700">Đang tải hồ sơ bệnh án…</p>
      )}

      {!loading && error && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
          Không tải được hồ sơ bệnh án. Vui lòng thử lại sau.
        </p>
      )}

      {!loading && !error && filtered.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
          Không có hồ sơ bệnh án nào phù hợp.
        </p>
      )}

      {filtered.map((item) => (
        <Card
          key={item.id}
          className="rounded-[24px] border-slate-200 bg-card shadow-[0_8px_24px_rgba(15,23,42,0.03)]"
        >
          <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-lg font-semibold text-slate-950">{item.pet_name}</p>
                <Badge variant="outline" className="border-slate-300 bg-card text-slate-800">
                  Hoàn tất
                </Badge>
              </div>
              <p className="flex items-center gap-2 text-xs text-slate-700">
                <Clock3 className="size-3.5 text-teal-700" />
                {formatDateTimeVi(item.start_at)} · Chủ: {item.customer_name} · BS.{" "}
                {item.doctor_name}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOpenedId(item.id)}
              className="min-h-11 shrink-0 rounded-xl border-teal-200 bg-accent text-teal-900 hover:bg-primary/15"
            >
              Mở hồ sơ
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
