import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Eye } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/FE/components/ui/badge";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/FE/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/FE/components/ui/dialog";
import { Input } from "@/FE/components/ui/input";
import { Textarea } from "@/FE/components/ui/textarea";
import { api, errorMessage } from "@/FE/lib/api";
import type { AppointmentDetail, MedicalRecord } from "@/FE/lib/api-types";
import { APPT_STATUS, PAY_METHOD, PAY_STATUS, formatApiDateTime, formatVND } from "@/FE/lib/format";

/** Chi tiết lịch hẹn của bác sĩ, kèm các lần khám trước của bé (GET /doctor/appointments/{id}) */
type DoctorAppointment = AppointmentDetail & { history?: MedicalRecord[] };

const RecordField = ({
  label,
  value,
  fullWidth,
}: {
  label: string;
  value: string;
  fullWidth?: boolean;
}) => (
  <div className={fullWidth ? "sm:col-span-2" : undefined}>
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">{label}</p>
    <p className="mt-1 whitespace-pre-line text-sm text-slate-900">{value}</p>
  </div>
);

export const Route = createFileRoute("/bac-si/$appointmentId")({
  component: AppointmentDetailPage,
});

function AppointmentDetailPage() {
  const { appointmentId } = Route.useParams();
  const id = Number(appointmentId);
  const queryClient = useQueryClient();
  const queryKey = ["doctor", "appointment", id];
  const [done, setDone] = useState<number[]>([]);
  const [form, setForm] = useState({ notes: "", healthStatus: "", weightKg: "" });
  const [saving, setSaving] = useState<"" | "save" | "complete">("");
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);

  const {
    data: appointment,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: () => api.get<DoctorAppointment>(`/doctor/appointments/${id}`),
    enabled: Number.isInteger(id),
  });

  // Đổ dữ liệu đã lưu (dịch vụ đã xong, hồ sơ khám) vào form khi tải xong
  useEffect(() => {
    if (!appointment) return;
    setDone(appointment.services.filter((s) => s.is_done).map((s) => s.id));
    setForm({
      notes: appointment.record?.notes ?? "",
      healthStatus: appointment.record?.health_status ?? "",
      weightKg: appointment.record?.weight_kg ?? "",
    });
  }, [appointment]);

  const backLink = (
    <Button
      asChild
      variant="ghost"
      className="-ml-3 min-h-11 text-slate-700 hover:bg-white hover:text-slate-950"
    >
      <Link to="/bac-si">
        <ArrowLeft className="mr-2 size-4" />
        Quay lại danh sách
      </Link>
    </Button>
  );

  if (isLoading) {
    return <p className="py-16 text-center text-sm text-slate-700">Đang tải hồ sơ khám…</p>;
  }

  if (isError || !appointment) {
    return (
      <div className="space-y-6">
        {backLink}
        <Card className="rounded-[24px] border-slate-200 bg-white">
          <CardContent className="p-6 text-center text-sm text-slate-700">
            <p>Không tải được lịch hẹn này.</p>
            <Button
              variant="secondary"
              onClick={() => void refetch()}
              className="mt-4 min-h-11 border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200"
            >
              Thử lại
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const services = appointment.services;
  const locked = appointment.status === "COMPLETED" || appointment.status === "CANCELLED";
  const allChecked = services.length > 0 && done.length === services.length;
  const remaining = services.length - done.length;
  const history = appointment.history ?? [];
  const weightLabel = appointment.record?.weight_kg
    ? `${appointment.record.weight_kg} kg`
    : "Chưa cập nhật";

  const toggle = (serviceRowId: number) =>
    setDone((prev) =>
      prev.includes(serviceRowId)
        ? prev.filter((x) => x !== serviceRowId)
        : [...prev, serviceRowId],
    );

  const save = async (complete: boolean) => {
    if (!form.notes.trim()) {
      toast.error("Bạn ghi chú kết quả khám trước khi lưu.");
      return;
    }
    if (complete && !allChecked) {
      toast.error("Bạn tích xong mọi dịch vụ rồi mới hoàn thành.");
      return;
    }
    const weight = form.weightKg.trim() ? Number(form.weightKg) : undefined;
    if (weight !== undefined && (!Number.isFinite(weight) || weight <= 0)) {
      toast.error("Cân nặng phải là số lớn hơn 0.");
      return;
    }
    setSaving(complete ? "complete" : "save");
    try {
      await api.put(`/doctor/appointments/${id}/record`, {
        notes: form.notes.trim(),
        ...(form.healthStatus.trim() ? { healthStatus: form.healthStatus.trim() } : {}),
        ...(weight !== undefined ? { weightKg: weight } : {}),
        doneServiceIds: done,
        complete,
      });
      await queryClient.invalidateQueries({ queryKey });
      await queryClient.invalidateQueries({ queryKey: ["doctor", "appointments"] });
      toast.success(
        complete ? "Đã hoàn thành lịch hẹn, khách sẽ nhận email." : "Đã lưu hồ sơ khám.",
      );
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving("");
    }
  };

  return (
    <div className="space-y-6">
      {backLink}

      <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardContent className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Tên thú cưng
            </p>
            <p className="mt-1 text-lg font-semibold text-slate-950">
              {appointment.pet_name}{" "}
              <span className="text-sm font-normal text-slate-700">
                · {appointment.pet_species}
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Chủ sở hữu
            </p>
            <p className="mt-1 text-lg font-semibold text-slate-950">
              {appointment.customer_name ?? "Chưa cập nhật"}
            </p>
            {appointment.customer_phone && (
              <p className="text-sm text-slate-700">{appointment.customer_phone}</p>
            )}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Cân nặng</p>
            <p className="mt-1 text-lg font-semibold text-slate-950">{weightLabel}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Ngày giờ khám
            </p>
            <p className="mt-1 text-lg font-semibold text-slate-950">
              {formatApiDateTime(appointment.start_at)}
            </p>
            <p className="text-sm text-slate-700">{appointment.total_duration} phút</p>
          </div>
          <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
            <Badge variant="outline" className="border-teal-200 bg-teal-50 text-teal-900">
              {APPT_STATUS[appointment.status] ?? appointment.status}
            </Badge>
            <Badge
              variant="outline"
              className={
                appointment.payment_status === "PAID"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }
            >
              {PAY_STATUS[appointment.payment_status]} · {PAY_METHOD[appointment.payment_method]}
            </Badge>
            <Badge variant="outline" className="border-slate-300 bg-white text-slate-800">
              {formatVND(appointment.total_amount)}
            </Badge>
          </div>
          {appointment.note && (
            <p className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800 sm:col-span-2 lg:col-span-4">
              <span className="font-medium">Ghi chú của khách:</span> {appointment.note}
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-xl text-slate-950">Tiến độ khám</CardTitle>
          <Badge variant="outline" className="border-teal-200 bg-teal-50 text-teal-900">
            {done.length}/{services.length} dịch vụ
          </Badge>
        </CardHeader>
        <CardContent className="p-5 pt-0 sm:p-6 sm:pt-0">
          {services.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-700">
              Lịch hẹn này chưa có dịch vụ nào.
            </p>
          ) : (
            <ol className="space-y-3">
              {services.map((service, index) => {
                const checked = done.includes(service.id);
                return (
                  <li
                    key={service.id}
                    className={`rounded-2xl border p-4 transition-colors duration-200 ${checked ? "border-teal-200 bg-teal-50/60" : "border-slate-200 bg-slate-50"}`}
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        aria-label={`Đánh dấu đã xong: ${service.service_name}`}
                        disabled={locked}
                        onClick={() => toggle(service.id)}
                        className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 disabled:cursor-default"
                      >
                        <span
                          className={`flex size-6 items-center justify-center rounded-md border-2 transition-colors duration-200 ${checked ? "border-teal-700 bg-teal-700 text-white" : "border-slate-400 bg-white"}`}
                        >
                          {checked && <Check className="size-4" />}
                        </span>
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-950">
                          {index + 1}. {service.service_name}
                        </p>
                        <p className="text-xs text-slate-700">
                          {service.duration_minutes} phút ·{" "}
                          {checked ? "Đã hoàn thành" : "Chưa thực hiện"}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {/* Ghi chú khám nằm dưới danh sách dịch vụ, trước nút hoàn thành (đặc tả mục 6) */}
          <div className="mt-6 grid gap-4">
            <div>
              <label htmlFor="exam-notes" className="mb-2 block text-sm font-medium text-slate-800">
                Ghi chú khám chữa bệnh
              </label>
              <Textarea
                id="exam-notes"
                disabled={locked}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Triệu chứng, chẩn đoán, thuốc kê, lịch tái khám…"
                className="min-h-28 border-slate-300 bg-white text-slate-900"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="exam-health"
                  className="mb-2 block text-sm font-medium text-slate-800"
                >
                  Tình trạng sức khoẻ
                </label>
                <Input
                  id="exam-health"
                  disabled={locked}
                  value={form.healthStatus}
                  onChange={(e) => setForm({ ...form, healthStatus: e.target.value })}
                  className="h-11 border-slate-300 bg-white text-slate-900"
                />
              </div>
              <div>
                <label
                  htmlFor="exam-weight"
                  className="mb-2 block text-sm font-medium text-slate-800"
                >
                  Cân nặng lần khám (kg)
                </label>
                <Input
                  id="exam-weight"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min={0}
                  disabled={locked}
                  value={form.weightKg}
                  onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                  className="h-11 border-slate-300 bg-white text-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-700">
              {locked
                ? appointment.status === "COMPLETED"
                  ? "Lịch hẹn đã hoàn thành."
                  : "Lịch hẹn đã huỷ."
                : allChecked
                  ? "Đã tích đủ các dịch vụ."
                  : `Còn ${remaining} dịch vụ chưa tích.`}
            </p>
            {!locked && (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!!saving}
                  onClick={() => void save(false)}
                  className="min-h-11 border-slate-200 bg-white text-slate-900 hover:bg-slate-100"
                >
                  {saving === "save" ? "Đang lưu..." : "Lưu hồ sơ"}
                </Button>
                <Button
                  type="button"
                  disabled={!allChecked || !!saving}
                  onClick={() => void save(true)}
                  className="min-h-11 min-w-[180px] bg-teal-800 text-white hover:bg-teal-900 disabled:bg-slate-300 disabled:text-slate-600 disabled:opacity-100"
                >
                  {saving === "complete" ? "Đang lưu..." : "Hoàn thành"}
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardHeader>
          <CardTitle className="text-xl text-slate-950">Hồ sơ khám trước đây</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-800">
          {history.length > 0 ? (
            history.map((record) => (
              <div
                key={record.id}
                className="relative rounded-2xl border border-slate-200 bg-slate-50 p-4 pr-20"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-950">
                    {record.start_at
                      ? formatApiDateTime(record.start_at)
                      : formatApiDateTime(record.created_at)}
                  </p>
                  {record.doctor_name && (
                    <Badge variant="outline" className="border-slate-300 bg-white text-slate-800">
                      BS. {record.doctor_name}
                    </Badge>
                  )}
                  <button
                    type="button"
                    aria-label="Xem hồ sơ khám chi tiết"
                    title="Xem chi tiết"
                    onClick={() => setSelectedRecord(record)}
                    className="absolute right-4 top-1/2 flex size-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-teal-200 bg-teal-50 text-teal-900 transition-colors hover:bg-teal-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  >
                    <Eye className="size-5" />
                  </button>
                </div>
                <p className="mt-2">
                  <span className="font-medium">Tình trạng:</span>{" "}
                  {record.health_status || "Chưa ghi"}
                </p>
                <p className="mt-1 line-clamp-2">
                  <span className="font-medium">Ghi chú khám:</span> {record.notes || "Chưa ghi"}
                </p>
              </div>
            ))
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center">
              Thú cưng này chưa có hồ sơ khám trước đây.
            </p>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={selectedRecord !== null}
        onOpenChange={(open) => !open && setSelectedRecord(null)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-200 bg-white text-slate-900 sm:max-w-2xl">
          {selectedRecord && (
            <>
              <DialogHeader>
                <DialogTitle>Hồ sơ khám bệnh chi tiết</DialogTitle>
                <DialogDescription className="text-slate-700">
                  {formatApiDateTime(selectedRecord.start_at ?? selectedRecord.created_at)}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-2 sm:grid-cols-2">
                <RecordField label="Tên thú cưng" value={appointment.pet_name} />
                <RecordField label="Bác sĩ" value={selectedRecord.doctor_name ?? "Chưa ghi"} />
                <RecordField
                  label="Tình trạng sức khoẻ"
                  value={selectedRecord.health_status || "Chưa ghi"}
                />
                <RecordField
                  label="Cân nặng"
                  value={selectedRecord.weight_kg ? `${selectedRecord.weight_kg} kg` : "Chưa ghi"}
                />
                <RecordField
                  label="Ghi chú khám"
                  value={selectedRecord.notes || "Chưa ghi"}
                  fullWidth
                />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
