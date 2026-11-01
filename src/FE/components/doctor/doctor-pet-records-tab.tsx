import { useNavigate } from "@tanstack/react-router";
import { Clock3, X } from "lucide-react";
import { type Dispatch, type SetStateAction } from "react";
import { AdminButton, Panel, SearchBox, fieldClass } from "@/FE/components/admin/admin-ui";
import {
  type PetRecordFilter,
  type UpcomingAppointment,
} from "@/FE/components/doctor/doctor-portal-model";
import { Badge } from "@/FE/components/ui/badge";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent } from "@/FE/components/ui/card";
import { formatDateTime } from "@/FE/lib/format";
import { dateKeyOf } from "@/FE/lib/staff-format";
import { cn } from "@/FE/lib/utils";

// Tab Hồ sơ thú cưng: các ca khám đã hoàn tất, lọc theo tên bé và ngày khám.
export function DoctorPetRecordsTab({
  records: completedRecords,
  filter,
  setFilter,
  loading: appointmentsLoading,
  error: appointmentsError,
}: {
  records: UpcomingAppointment[];
  filter: PetRecordFilter;
  setFilter: Dispatch<SetStateAction<PetRecordFilter>>;
  loading: boolean;
  error: boolean;
}) {
  const navigate = useNavigate();
  const { search: petRecordSearch, date: petRecordDate } = filter;
  const setPetRecordSearch = (search: string) => setFilter((previous) => ({ ...previous, search }));
  const setPetRecordDate = (date: string) => setFilter((previous) => ({ ...previous, date }));

  const petRecordKeyword = petRecordSearch.trim().toLowerCase();
  const filteredPetRecords = completedRecords.filter((record) => {
    const matchesName =
      !petRecordKeyword || (record.pets?.name ?? "").toLowerCase().includes(petRecordKeyword);
    const matchesDate = !petRecordDate || dateKeyOf(record.scheduled_at) === petRecordDate;
    return matchesName && matchesDate;
  });

  return (
    <div className="space-y-6">
      <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
        <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">Hồ sơ thú cưng</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          Hồ sơ bệnh án
        </h2>
      </div>

      {/* Thanh lọc cùng kiểu trang admin */}
      <Panel bodyClassName="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="flex-1">
          <SearchBox
            value={petRecordSearch}
            onChange={setPetRecordSearch}
            label="Tìm hồ sơ bệnh án"
            placeholder="Tìm theo tên thú cưng"
          />
        </div>
        <label htmlFor="pet-record-date" className="sr-only">
          Ngày khám
        </label>
        <input
          id="pet-record-date"
          type="date"
          className={cn(fieldClass, "min-w-0 flex-1 sm:w-44 sm:flex-none")}
          value={petRecordDate}
          onChange={(event) => setPetRecordDate(event.target.value)}
        />
        {(petRecordSearch || petRecordDate) && (
          <AdminButton
            variant="ghost"
            icon={X}
            onClick={() => {
              setPetRecordSearch("");
              setPetRecordDate("");
            }}
          >
            Bỏ lọc
          </AdminButton>
        )}
      </Panel>

      {appointmentsLoading && (
        <p className="py-10 text-center text-sm text-slate-700">Đang tải hồ sơ bệnh án…</p>
      )}

      {!appointmentsLoading && appointmentsError && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
          Không tải được hồ sơ bệnh án. Vui lòng thử lại sau.
        </p>
      )}

      {!appointmentsLoading && !appointmentsError && filteredPetRecords.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
          Không có hồ sơ bệnh án nào phù hợp.
        </p>
      )}

      {filteredPetRecords.map((record) => (
        <Card
          key={record.id}
          className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift"
        >
          <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-lg font-semibold text-slate-950">
                  {record.pets?.name ?? "Chưa có tên"}
                </p>
                <Badge variant="outline" className="border-slate-300 bg-white text-slate-800">
                  Hoàn tất
                </Badge>
              </div>
              <p className="flex items-center gap-2 text-xs text-slate-700">
                <Clock3 className="size-3.5 text-teal-700" />
                {formatDateTime(record.scheduled_at)}
                {record.pets?.species ? ` · ${record.pets.species}` : ""}
              </p>
              <p className="text-sm text-slate-800">
                Mở hồ sơ để xem tình trạng sức khỏe và ghi chú khám.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="min-h-11 shrink-0 rounded-xl border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100"
              onClick={() =>
                navigate({
                  to: "/bac-si/$appointmentId",
                  params: { appointmentId: record.id },
                })
              }
            >
              Mở hồ sơ
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
