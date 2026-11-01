import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Eye, PawPrint } from "lucide-react";
import { useState } from "react";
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
import { http } from "@/FE/services/http-client";
import { APPOINTMENT_STATUS_LABEL, formatDateTimeVi, PAYMENT_STATUS_LABEL } from "@/FE/lib/staff-format";
import { type DoctorAppointmentDetail, type MedicalRecordRow } from "@/FE/types";
import { formatVND } from "@/FE/lib/format";
import { formatDateDMY, GENDER_LABEL, petNeuteredLabel, petWeightLabel } from "@/FE/lib/pet-format";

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

// Tab đang mở ở danh sách bác sĩ, để nút quay lại trả về đúng tab đó.
const doctorRoute = getRouteApi("/bac-si");

function AppointmentDetailPage() {
  const { appointmentId } = Route.useParams();
  const listTab = doctorRoute.useSearch().tab ?? "home";
  const {
    data: detail,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["doctor-appointment", appointmentId],
    queryFn: () => http.get<DoctorAppointmentDetail>(`/doctor/appointments/${appointmentId}`),
  });

  if (isLoading) {
    return <p className="py-16 text-center text-sm text-slate-700">Đang tải hồ sơ khám…</p>;
  }

  if (isError || !detail) {
    return (
      <Card className="rounded-[24px] border-slate-200 bg-white">
        <CardContent className="p-6 text-center text-sm text-slate-700">
          <p>
            {isError && error instanceof Error ? error.message : "Không tìm thấy lịch hẹn này."}
          </p>
          <Button
            asChild
            variant="secondary"
            className="mt-4 min-h-11 border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200"
          >
            <Link to="/bac-si" search={{ tab: listTab }}>
              Quay lại danh sách
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Khi dữ liệu đổi sau khi lưu, form được dựng lại từ dữ liệu mới nhất.
  const formKey = JSON.stringify([
    detail.status,
    detail.record?.notes,
    detail.services.map((service) => service.is_done),
  ]);
  return <AppointmentForm key={formKey} detail={detail} />;
}

function AppointmentForm({ detail }: { detail: DoctorAppointmentDetail }) {
  const listTab = doctorRoute.useSearch().tab ?? "home";
  const queryClient = useQueryClient();
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecordRow | null>(null);
  const [notes, setNotes] = useState(detail.record?.notes ?? "");
  const [healthStatus, setHealthStatus] = useState(detail.record?.health_status ?? "");
  const [weightKg, setWeightKg] = useState(
    detail.record?.weight_kg ? String(detail.record.weight_kg) : "",
  );
  const [doneIds, setDoneIds] = useState<number[]>(() =>
    detail.services.filter((service) => Boolean(service.is_done)).map((service) => service.id),
  );

  const isDone = detail.status === "COMPLETED";
  const editable =
    detail.status === "BOOKED" || detail.status === "CHECKED_IN" || detail.status === "IN_PROGRESS";
  const allChecked = detail.services.length > 0 && doneIds.length === detail.services.length;
  const remainingStages = detail.services.length - doneIds.length;

  const toggleService = (serviceId: number) => {
    setDoneIds((previous) =>
      previous.includes(serviceId)
        ? previous.filter((id) => id !== serviceId)
        : [...previous, serviceId],
    );
  };

  const saveMutation = useMutation({
    mutationFn: (complete: boolean) =>
      http.put(`/doctor/appointments/${detail.id}/record`, {
        notes: notes.trim(),
        healthStatus: healthStatus.trim() || undefined,
        weightKg: weightKg ? Number(weightKg) : undefined,
        doneServiceIds: doneIds,
        complete,
      }),
    onSuccess: async (_data, complete) => {
      await queryClient.invalidateQueries({ queryKey: ["doctor-appointment"] });
      await queryClient.invalidateQueries({ queryKey: ["doctor-appointments"] });
      toast.success(complete ? "Đã hoàn thành hồ sơ khám." : "Đã lưu hồ sơ bệnh án.");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Lưu thất bại, vui lòng thử lại."),
  });

  const hasNotes = notes.trim().length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">Hồ sơ khám bệnh</p>
        <Button
          asChild
          variant="secondary"
          className="back-glow min-h-11 rounded-xl border-2 bg-white text-slate-900 hover:bg-teal-50"
        >
          <Link to="/bac-si" search={{ tab: listTab }}>
            <ArrowLeft className="mr-2 size-4" />
            Quay lại danh sách
          </Link>
        </Button>
      </div>

      <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardContent className="p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Chủ sở hữu</p>
          <p className="mt-1 text-2xl font-bold text-slate-950">{detail.customer_name}</p>
          <p className="mt-1 text-sm text-slate-700">
            {detail.customer_phone || "Chưa có số điện thoại"} · {detail.customer_email}
          </p>
        </CardContent>
      </Card>

      <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardContent className="grid gap-5 p-5 sm:grid-cols-[96px_1fr] sm:p-6">
          {detail.pet_avatar_url ? (
            <img
              src={detail.pet_avatar_url}
              alt={`Ảnh của ${detail.pet_name}`}
              width={96}
              height={96}
              className="size-24 rounded-2xl object-cover"
            />
          ) : (
            <div className="flex size-24 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <PawPrint className="size-9" />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Tên bé</p>
              <p className="mt-1 text-base font-semibold text-slate-950">{detail.pet_name}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Loài</p>
              <p className="mt-1 text-base text-slate-950">
                {detail.pet_species || "Chưa cập nhật"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Giới tính
              </p>
              <p className="mt-1 text-base text-slate-950">
                {detail.pet_gender ? GENDER_LABEL[detail.pet_gender] : "Chưa cập nhật"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Giống</p>
              <p className="mt-1 text-base text-slate-950">{detail.pet_breed || "Chưa cập nhật"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Ngày sinh
              </p>
              <p className="mt-1 text-base text-slate-950">
                {formatDateDMY(detail.pet_birth_date)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Cân nặng
              </p>
              <p className="mt-1 text-base text-slate-950">
                {petWeightLabel(detail.pet_weight_kg)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Đặc điểm nhận dạng
              </p>
              <p className="mt-1 text-base text-slate-950">
                {detail.pet_identifying_marks || "Chưa cập nhật"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Triệt sản
              </p>
              <p className="mt-1 text-base text-slate-950">
                {petNeuteredLabel(detail.pet_is_neutered)}
              </p>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Ghi chú
              </p>
              <p className="mt-1 whitespace-pre-line text-base text-slate-950">
                {detail.pet_note || "Chưa cập nhật"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardContent className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Thanh toán
            </p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <Badge
                variant="outline"
                className={`px-3 py-1 text-sm ${
                  detail.payment_status === "PAID"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                {PAYMENT_STATUS_LABEL[detail.payment_status]}
              </Badge>
              <span className="text-2xl font-bold tracking-tight text-slate-950">
                {formatVND(detail.total_amount)}
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Ngày giờ khám
            </p>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-950">
              {formatDateTimeVi(detail.start_at)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Trạng thái khám
            </p>
            <Badge variant="outline" className="mt-3 border-teal-200 bg-teal-50 text-teal-900">
              {APPOINTMENT_STATUS_LABEL[detail.status]}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-xl text-slate-950">Tiến độ khám</CardTitle>
          <Badge variant="outline" className="border-teal-200 bg-teal-50 text-teal-900">
            {doneIds.length}/{detail.services.length} dịch vụ
          </Badge>
        </CardHeader>
        <CardContent className="p-5 pt-0 sm:p-6 sm:pt-0">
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
                  className={`rounded-2xl border p-4 transition-colors duration-200 ${checked ? "border-teal-200 bg-teal-50/60" : "border-slate-200 bg-slate-50"}`}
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
                        className={`flex size-6 items-center justify-center rounded-md border-2 transition-colors duration-200 ${checked ? "border-teal-700 bg-teal-700 text-white" : "border-slate-400 bg-white"}`}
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
                      <p className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-1 text-sm font-semibold text-slate-800">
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
                className="border-slate-300 bg-white text-slate-900"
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
                className="border-slate-300 bg-white text-slate-900"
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
              className="min-h-[120px] border-slate-300 bg-white text-slate-900"
            />
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-700">
              {isDone
                ? "Lịch hẹn đã hoàn thành."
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
                  onClick={() => saveMutation.mutate(false)}
                  className="min-h-11 border-slate-200 bg-white text-slate-900 hover:bg-slate-100"
                >
                  Lưu nháp
                </Button>
                <Button
                  type="button"
                  disabled={!hasNotes || !allChecked || saveMutation.isPending}
                  onClick={() => saveMutation.mutate(true)}
                  className="min-h-11 min-w-[180px] bg-teal-800 text-white hover:bg-teal-900 disabled:bg-slate-300 disabled:text-slate-600 disabled:opacity-100"
                >
                  {saveMutation.isPending ? "Đang lưu..." : "Hoàn thành"}
                </Button>
              </div>
            )}
            {isDone && (
              <Button
                type="button"
                disabled
                className="min-h-11 min-w-[180px] bg-slate-300 text-slate-600 opacity-100"
              >
                Đã hoàn thành
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardHeader>
          <CardTitle className="text-xl text-slate-950">Hồ sơ khám trước đây</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-800">
          {detail.history.length > 0 ? (
            detail.history.map((record) => (
              <div
                key={record.id}
                className="relative rounded-2xl border border-slate-200 bg-slate-50 p-4 pr-20"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-950">
                    {formatDateTimeVi(record.start_at)}
                  </p>
                  <Badge variant="outline" className="border-slate-300 bg-white text-slate-800">
                    Hoàn tất
                  </Badge>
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
                <p className="mt-1 whitespace-pre-line">
                  <span className="font-medium">Ghi chú bác sĩ:</span> {record.notes || "Chưa ghi"}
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
                  {formatDateTimeVi(selectedRecord.start_at)}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-2 sm:grid-cols-2">
                <RecordField label="Tên thú cưng" value={selectedRecord.pet_name} />
                <RecordField
                  label="Cân nặng"
                  value={selectedRecord.weight_kg ? `${selectedRecord.weight_kg} kg` : "Chưa ghi"}
                />
                <RecordField
                  label="Tình trạng sức khỏe"
                  value={selectedRecord.health_status || "Chưa ghi"}
                  fullWidth
                />
                <RecordField
                  label="Ghi chú bác sĩ"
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
