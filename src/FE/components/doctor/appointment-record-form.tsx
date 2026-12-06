import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppointmentSummaryCards } from "@/FE/components/doctor/appointment-summary-cards";
import { type TabKey } from "@/FE/components/doctor/doctor-portal-model";
import { PastRecords } from "@/FE/components/doctor/past-records";
import { Badge } from "@/FE/components/ui/badge";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/FE/components/ui/card";
import { Input } from "@/FE/components/ui/input";
import { Textarea } from "@/FE/components/ui/textarea";
import { useSaveRecordMutation } from "@/FE/hooks/queries/use-doctor";
import { type DoctorAppointmentDetail } from "@/FE/types";
import { formatVND } from "@/FE/lib/format";

// Hồ sơ khám của một lịch hẹn: thông tin, tiến độ dịch vụ, ghi chú khám và lịch sử khám.
export function AppointmentRecordForm({
  detail,
  listTab,
}: {
  detail: DoctorAppointmentDetail;
  listTab: TabKey;
}) {
  const [notes, setNotes] = useState(detail.record?.notes ?? "");
  const [healthStatus, setHealthStatus] = useState(detail.record?.health_status ?? "");
  const [weightKg, setWeightKg] = useState(
    detail.record?.weight_kg ? String(detail.record.weight_kg) : "",
  );
  const [doneIds, setDoneIds] = useState<number[]>(() =>
    detail.services.filter((service) => Boolean(service.is_done)).map((service) => service.id),
  );

  const isDone = detail.status === "COMPLETED";
  // Chỉ ghi hồ sơ sau khi y tá đã check-in (khách đã tới quầy)
  const notCheckedIn = detail.status === "BOOKED";
  const editable = detail.status === "CHECKED_IN" || detail.status === "IN_PROGRESS";
  const allChecked = detail.services.length > 0 && doneIds.length === detail.services.length;
  const remainingStages = detail.services.length - doneIds.length;

  const toggleService = (serviceId: number) => {
    setDoneIds((previous) =>
      previous.includes(serviceId)
        ? previous.filter((id) => id !== serviceId)
        : [...previous, serviceId],
    );
  };

  const saveMutation = useSaveRecordMutation(detail.id, {
    onSuccess: ({ complete }) => {
      toast.success(complete ? "Đã hoàn thành hồ sơ khám." : "Đã lưu hồ sơ bệnh án.");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Lưu thất bại, vui lòng thử lại."),
  });

  // complete = true: hoàn thành ca khám; false: lưu nháp
  const save = (complete: boolean) =>
    saveMutation.mutate({
      notes: notes.trim(),
      healthStatus: healthStatus.trim() || undefined,
      weightKg: weightKg ? Number(weightKg) : undefined,
      doneServiceIds: doneIds,
      complete,
    });

  const hasNotes = notes.trim().length > 0;

  return (
    <div className="space-y-6">
      {/* Nút quay lại luôn ở bên trái */}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          asChild
          variant="secondary"
          className="back-glow min-h-11 rounded-xl border-2 bg-card text-slate-900 hover:bg-accent"
        >
          <Link to="/bac-si" search={{ tab: listTab }}>
            <ArrowLeft className="mr-2 size-4" />
            Quay lại danh sách
          </Link>
        </Button>
        <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">Hồ sơ khám bệnh</p>
      </div>

      <AppointmentSummaryCards detail={detail} showTotal />

      <Card className="rounded-[24px] border-slate-200 bg-card shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-xl text-slate-950">Tiến độ khám</CardTitle>
          <Badge variant="outline" className="border-teal-200 bg-accent text-teal-900">
            {doneIds.length}/{detail.services.length} dịch vụ
          </Badge>
        </CardHeader>
        <CardContent className="p-5 pt-0 sm:p-6 sm:pt-0">
          {notCheckedIn && (
            <p
              role="status"
              className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
            >
              Khách chưa check-in tại quầy. Sau khi y tá check-in, bác sĩ mới đánh dấu dịch vụ và
              ghi nhận xét để hoàn thành lịch hẹn.
            </p>
          )}
          {detail.services.length === 0 && (
            <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
              Lịch hẹn này chưa có dịch vụ nào.
            </p>
          )}

          <ol className="space-y-3">
            {detail.services.map((service) => {
              const checked = doneIds.includes(service.id);

              return (
                <li
                  key={service.id}
                  className={`rounded-2xl border p-4 transition-colors duration-200 ${checked ? "border-teal-200 bg-accent/60" : "border-slate-200 bg-secondary"}`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      aria-label={`Đánh dấu hoàn thành: ${service.service_name}`}
                      disabled={!editable}
                      onClick={() => toggleService(service.id)}
                      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 disabled:cursor-default"
                    >
                      <span
                        className={`flex size-6 items-center justify-center rounded-md border-2 transition-colors duration-200 ${checked ? "border-teal-700 bg-primary text-white" : "border-slate-400 bg-card"}`}
                      >
                        {checked && <Check className="size-4" />}
                      </span>
                    </button>
                    <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-950">{service.service_name}</p>
                        <p className="text-xs text-slate-700">
                          {checked ? "Đã hoàn thành" : "Chưa thực hiện"} ·{" "}
                          {formatVND(service.price)}
                        </p>
                      </div>
                      <p className="shrink-0 rounded-xl border border-slate-200 bg-card px-3 py-1 text-sm font-semibold text-slate-800">
                        {service.duration_minutes} phút
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="mt-6 grid gap-4 md:grid-cols-[1fr_180px]">
            <div>
              <label
                htmlFor="health-status"
                className="mb-2 block text-sm font-medium text-slate-800"
              >
                Tình trạng sức khỏe
              </label>
              <Input
                id="health-status"
                value={healthStatus}
                disabled={!editable}
                onChange={(event) => setHealthStatus(event.target.value)}
                placeholder="Ví dụ: Ổn định, sốt nhẹ..."
                className="border-slate-300 bg-card text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="weight-kg" className="mb-2 block text-sm font-medium text-slate-800">
                Cân nặng (kg)
              </label>
              <Input
                id="weight-kg"
                type="number"
                min="0"
                step="0.1"
                value={weightKg}
                disabled={!editable}
                onChange={(event) => setWeightKg(event.target.value)}
                className="border-slate-300 bg-card text-slate-900"
              />
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="visit-notes" className="mb-2 block text-sm font-medium text-slate-800">
              Ghi chú khám chữa bệnh <span className="text-red-700">*</span>
            </label>
            <Textarea
              id="visit-notes"
              value={notes}
              disabled={!editable}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Ghi chẩn đoán, cách điều trị và dặn dò cho chủ..."
              className="min-h-[120px] border-slate-300 bg-card text-slate-900"
            />
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-700">
              {isDone
                ? "Lịch hẹn đã hoàn thành."
                : notCheckedIn
                  ? "Khách chưa check-in, chưa thể đánh dấu dịch vụ và ghi hồ sơ."
                  : allChecked
                    ? "Đã hoàn thành tất cả dịch vụ."
                    : `Còn ${remainingStages} dịch vụ chưa đánh dấu.`}
            </p>
            {editable && (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!hasNotes || saveMutation.isPending}
                  onClick={() => save(false)}
                  className="min-h-11 border-slate-200 bg-card text-slate-900 hover:bg-muted"
                >
                  Lưu nháp
                </Button>
                <Button
                  type="button"
                  disabled={!hasNotes || !allChecked || saveMutation.isPending}
                  onClick={() => save(true)}
                  className="min-h-11 min-w-[180px] bg-primary text-white hover:bg-primary/90 disabled:bg-border disabled:text-slate-600 disabled:opacity-100"
                >
                  {saveMutation.isPending ? "Đang lưu..." : "Hoàn thành"}
                </Button>
              </div>
            )}
            {isDone && (
              <Button
                type="button"
                disabled
                className="min-h-11 min-w-[180px] bg-border text-slate-600 opacity-100"
              >
                Đã hoàn thành
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <PastRecords history={detail.history} />
    </div>
  );
}
