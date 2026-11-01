import { Clock3, X } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
import {
  AdminButton,
  FilterChips,
  Panel,
  SearchBox,
  fieldClass,
} from "@/FE/components/admin/admin-ui";
import { Badge } from "@/FE/components/ui/badge";
import { Card, CardContent } from "@/FE/components/ui/card";
import { formatDateTimeVi, PAYMENT_STATUS_LABEL } from "@/FE/lib/staff-format";
import { cn } from "@/FE/lib/utils";
import type { MedicalRecordRow, StaffWeekSchedule } from "@/FE/types";
import { emptyRecordFilters, paymentTone, type RecordFilters } from "./nurse-format";
import { NurseTabHeading } from "./tab-heading";

/** Tab Hồ sơ bệnh án: lọc theo từ khoá, bác sĩ, trạng thái thanh toán (lọc ở backend) */
export function NurseRecordsTab({
  records,
  loading,
  error,
  doctors,
  filters,
  onFiltersChange,
}: {
  records: MedicalRecordRow[];
  loading: boolean;
  error: boolean;
  doctors: StaffWeekSchedule["doctors"] | undefined;
  filters: RecordFilters;
  onFiltersChange: Dispatch<SetStateAction<RecordFilters>>;
}) {
  const set = (patch: Partial<RecordFilters>) => onFiltersChange((prev) => ({ ...prev, ...patch }));

  return (
    <div className="space-y-6">
      <NurseTabHeading eyebrow="Hồ sơ thú cưng" title="Hồ sơ bệnh án" />

      {/* Thanh lọc cùng kiểu trang admin */}
      <Panel bodyClassName="space-y-4">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="flex-1">
            <SearchBox
              value={filters.keyword}
              onChange={(keyword) => set({ keyword })}
              label="Tìm hồ sơ bệnh án"
              placeholder="Tìm theo tên thú cưng, chủ hoặc mã hồ sơ"
            />
          </div>
          <label htmlFor="nurse-record-doctor" className="sr-only">
            Bác sĩ phụ trách
          </label>
          <select
            id="nurse-record-doctor"
            value={filters.doctor}
            onChange={(event) => set({ doctor: event.target.value })}
            className={cn(fieldClass, "lg:w-60")}
          >
            <option value="all">Tất cả bác sĩ</option>
            {doctors?.map((doctor) => (
              <option key={doctor.doctorId} value={doctor.doctorId}>
                BS. {doctor.doctorName}
              </option>
            ))}
          </select>
          {(filters.keyword || filters.doctor !== "all" || filters.payment !== "all") && (
            <AdminButton
              variant="ghost"
              icon={X}
              onClick={() => onFiltersChange(emptyRecordFilters)}
            >
              Bỏ lọc
            </AdminButton>
          )}
        </div>
        <FilterChips
          label="Lọc theo thanh toán"
          value={filters.payment}
          onChange={(payment) => set({ payment })}
          options={[
            { value: "all", label: "Tất cả" },
            { value: "UNPAID", label: "Chưa thanh toán" },
            { value: "PAID", label: "Đã thanh toán" },
          ]}
        />
      </Panel>

      {loading && (
        <p className="py-10 text-center text-sm text-slate-700">Đang tải hồ sơ bệnh án…</p>
      )}

      {!loading && error && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
          Không tải được hồ sơ bệnh án. Vui lòng thử lại sau.
        </p>
      )}

      {!loading && !error && records.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
          Không có hồ sơ bệnh án nào phù hợp.
        </p>
      )}

      {records.map((record) => (
        <Card
          key={record.id}
          className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)]"
        >
          <CardContent className="space-y-3 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-lg font-semibold text-slate-950">{record.pet_name}</p>
              <Badge variant="outline" className={paymentTone[record.payment_status]}>
                {PAYMENT_STATUS_LABEL[record.payment_status]}
              </Badge>
            </div>
            <p className="flex items-center gap-2 text-xs text-slate-700">
              <Clock3 className="size-3.5 text-teal-700" />
              {formatDateTimeVi(record.start_at)} · Chủ: {record.owner_name} · BS.{" "}
              {record.doctor_name}
            </p>
            <div className="grid gap-3 text-sm text-slate-800 sm:grid-cols-2">
              <p>
                <span className="font-medium">Tình trạng:</span>{" "}
                {record.health_status || "Chưa ghi"}
              </p>
              <p>
                <span className="font-medium">Cân nặng:</span>{" "}
                {record.weight_kg ? `${record.weight_kg} kg` : "Chưa ghi"}
              </p>
              <p className="whitespace-pre-line sm:col-span-2">
                <span className="font-medium">Ghi chú bác sĩ:</span> {record.notes || "Chưa ghi"}
              </p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
