import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Eye } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/FE/components/ui/badge";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/FE/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/FE/components/ui/dialog";
import { Textarea } from "@/FE/components/ui/textarea";
import { formatDateTime } from "@/FE/lib/format";
import { supabase } from "@/integrations/supabase/client";

// TODO: thay bằng danh sách giai đoạn thật khi có bảng lưu tiến độ khám. Hiện là dữ liệu giả để xem giao diện.
const progressStages = [
  "Tiếp nhận thú cưng",
  "Đo sinh hiệu và kiểm tra ban đầu",
  "Khám lâm sàng và chẩn đoán",
  "Kê đơn và tư vấn điều trị",
  "Dặn dò và hẹn tái khám",
];

type AppointmentDetail = {
  id: string;
  scheduled_at: string;
  status: string;
  pet_id: string;
  pets: { name: string; species: string; weight_kg: number | null } | null;
  profiles: { full_name: string; email: string } | null;
};

type PastRecord = {
  id: string;
  diagnosis: string;
  prescription: string;
  doctor_note: string;
  is_completed: boolean;
  appointments: { scheduled_at: string } | null;
};

// TODO: xóa dữ liệu giả này khi đã nối hồ sơ thật từ Supabase. Chỉ dùng để xem giao diện.
const buildFakeVisitTime = (dayOffset: number, hour: number, minute: number) => {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

const fakeAppointmentDetails: Record<string, AppointmentDetail> = {
  "fake-apt-1": {
    id: "fake-apt-1",
    scheduled_at: buildFakeVisitTime(0, 9, 0),
    status: "confirmed",
    pet_id: "fake-pet-milo",
    pets: { name: "Milo", species: "Chó", weight_kg: 8.5 },
    profiles: { full_name: "Lan Anh", email: "lan.anh@example.com" },
  },
  "fake-apt-2": {
    id: "fake-apt-2",
    scheduled_at: buildFakeVisitTime(1, 10, 30),
    status: "confirmed",
    pet_id: "fake-pet-banh-bao",
    pets: { name: "Bánh Bao", species: "Mèo", weight_kg: 4.2 },
    profiles: { full_name: "Minh Tú", email: "minh.tu@example.com" },
  },
};

const fakePastRecords: Record<string, PastRecord[]> = {
  "fake-pet-milo": [
    {
      id: "fake-record-1",
      diagnosis: "Viêm da nhẹ",
      prescription: "Thuốc bôi ngoài da, 7 ngày",
      doctor_note: "Tái khám sau 1 tuần để kiểm tra vùng da",
      is_completed: true,
      appointments: { scheduled_at: buildFakeVisitTime(-30, 9, 0) },
    },
  ],
};

const RecordField = ({ label, value, fullWidth }: { label: string; value: string; fullWidth?: boolean }) => (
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
  const queryClient = useQueryClient();
  const [checkedStages, setCheckedStages] = useState<boolean[]>(() => progressStages.map(() => false));
  const [stageNotes, setStageNotes] = useState<string[]>(() => progressStages.map(() => ""));
  const [completing, setCompleting] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<PastRecord | null>(null);

  const { data: appointment, isLoading } = useQuery({
    queryKey: ["doctor-appointment", appointmentId],
    queryFn: async () => {
      if (appointmentId.startsWith("fake-")) return fakeAppointmentDetails[appointmentId] ?? null;
      const { data, error } = await supabase
        .from("appointments")
        .select("id,scheduled_at,status,pet_id,pets(name,species,weight_kg),profiles:owner_id(full_name,email)")
        .eq("id", appointmentId)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as AppointmentDetail | null;
    },
  });

  const petId = appointment?.pet_id ?? "";
  const { data: pastRecords = [] } = useQuery({
    queryKey: ["doctor-pet-records", petId],
    enabled: petId !== "",
    queryFn: async () => {
      if (petId.startsWith("fake-")) return fakePastRecords[petId] ?? [];
      const { data, error } = await supabase
        .from("medical_records")
        .select("id,diagnosis,prescription,doctor_note,is_completed,appointments(scheduled_at)")
        .eq("pet_id", petId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as PastRecord[];
    },
  });

  if (isLoading) {
    return <p className="py-16 text-center text-sm text-slate-700">Đang tải hồ sơ khám…</p>;
  }

  if (!appointment) {
    return (
      <Card className="rounded-[24px] border-slate-200 bg-white">
        <CardContent className="p-6 text-center text-sm text-slate-700">
          <p>Không tìm thấy lịch hẹn này.</p>
          <Button asChild variant="secondary" className="mt-4 min-h-11 border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200">
            <Link to="/bac-si">Quay lại danh sách</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const petName = appointment.pets?.name ?? "Chưa có tên";
  const ownerName = appointment.profiles?.full_name ?? "Chưa cập nhật";
  const weightLabel = appointment.pets?.weight_kg ? `${appointment.pets.weight_kg} kg` : "Chưa cập nhật";
  const isDone = appointment.status === "done";
  const allChecked = checkedStages.every(Boolean);
  const remainingStages = checkedStages.filter((checked) => !checked).length;

  const toggleStage = (index: number) => {
    setCheckedStages((previous) => previous.map((checked, i) => (i === index ? !checked : checked)));
  };

  const updateStageNote = (index: number, value: string) => {
    setStageNotes((previous) => previous.map((note, i) => (i === index ? value : note)));
  };

  const completeAppointment = async () => {
    setCompleting(true);
    const { error } = await supabase.from("appointments").update({ status: "done" }).eq("id", appointment.id);
    setCompleting(false);
    if (error) {
      toast.error("Không hoàn thành được hồ sơ, vui lòng thử lại.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["doctor-appointment", appointmentId] });
    await queryClient.invalidateQueries({ queryKey: ["doctor-appointments"] });
    toast.success("Đã hoàn thành hồ sơ khám.");
  };

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" className="-ml-3 min-h-11 text-slate-700 hover:bg-white hover:text-slate-950">
        <Link to="/bac-si">
          <ArrowLeft className="mr-2 size-4" />
          Quay lại danh sách
        </Link>
      </Button>

      <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardContent className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Tên thú cưng</p>
            <p className="mt-1 text-lg font-semibold text-slate-950">{petName}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Chủ sở hữu</p>
            <p className="mt-1 text-lg font-semibold text-slate-950">{ownerName}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Cân nặng</p>
            <p className="mt-1 text-lg font-semibold text-slate-950">{weightLabel}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Ngày giờ khám</p>
            <p className="mt-1 text-lg font-semibold text-slate-950">{formatDateTime(appointment.scheduled_at)}</p>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-xl text-slate-950">Tiến độ khám</CardTitle>
          <Badge variant="outline" className="border-teal-200 bg-teal-50 text-teal-900">
            {progressStages.length - remainingStages}/{progressStages.length} giai đoạn
          </Badge>
        </CardHeader>
        <CardContent className="p-5 pt-0 sm:p-6 sm:pt-0">
          <ol className="space-y-3">
            {progressStages.map((stage, index) => {
              const checked = checkedStages[index];

              return (
                <li
                  key={stage}
                  className={`rounded-2xl border p-4 transition-colors duration-200 ${checked ? "border-teal-200 bg-teal-50/60" : "border-slate-200 bg-slate-50"}`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      aria-label={`Đánh dấu hoàn thành: ${stage}`}
                      onClick={() => toggleStage(index)}
                      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                    >
                      <span
                        className={`flex size-6 items-center justify-center rounded-md border-2 transition-colors duration-200 ${checked ? "border-teal-700 bg-teal-700 text-white" : "border-slate-400 bg-white"}`}
                      >
                        {checked && <Check className="size-4" />}
                      </span>
                    </button>
                    <div>
                      <p className="font-semibold text-slate-950">
                        {index + 1}. {stage}
                      </p>
                      <p className="text-xs text-slate-700">{checked ? "Đã hoàn thành" : "Chưa thực hiện"}</p>
                    </div>
                  </div>

                  {checked && (
                    <div className="mt-3 pl-14">
                      <label htmlFor={`stage-note-${index}`} className="mb-2 block text-sm font-medium text-slate-800">
                        Ghi chú tình trạng
                      </label>
                      <Textarea
                        id={`stage-note-${index}`}
                        value={stageNotes[index]}
                        onChange={(event) => updateStageNote(index, event.target.value)}
                        placeholder="Ghi tình trạng thú cưng ở giai đoạn này"
                        className="min-h-20 border-slate-300 bg-white text-slate-900"
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-700">
              {allChecked ? "Đã tích đủ các giai đoạn." : `Còn ${remainingStages} giai đoạn chưa tích.`}
            </p>
            <Button
              type="button"
              disabled={!allChecked || completing || isDone}
              onClick={() => void completeAppointment()}
              className="min-h-11 min-w-[180px] bg-teal-800 text-white hover:bg-teal-900 disabled:bg-slate-300 disabled:text-slate-600 disabled:opacity-100"
            >
              {isDone ? "Đã hoàn thành" : "Hoàn thành"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardHeader>
          <CardTitle className="text-xl text-slate-950">Hồ sơ khám trước đây</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-800">
          {pastRecords.length > 0 ? (
            pastRecords.map((record) => (
              <div key={record.id} className="relative rounded-2xl border border-slate-200 bg-slate-50 p-4 pr-20">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-950">
                    {record.appointments?.scheduled_at ? formatDateTime(record.appointments.scheduled_at) : "Không rõ ngày khám"}
                  </p>
                  <Badge variant="outline" className="border-slate-300 bg-white text-slate-800">
                    {record.is_completed ? "Hoàn tất" : "Đang theo dõi"}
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
                  <span className="font-medium">Chẩn đoán:</span> {record.diagnosis || "Chưa ghi"}
                </p>
                <p className="mt-1">
                  <span className="font-medium">Kê đơn:</span> {record.prescription || "Chưa ghi"}
                </p>
                <p className="mt-1">
                  <span className="font-medium">Ghi chú bác sĩ:</span> {record.doctor_note || "Chưa ghi"}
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

      <Dialog open={selectedRecord !== null} onOpenChange={(open) => !open && setSelectedRecord(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-200 bg-white text-slate-900 sm:max-w-2xl">
          {selectedRecord && (
            <>
              <DialogHeader>
                <DialogTitle>Hồ sơ khám bệnh chi tiết</DialogTitle>
                <DialogDescription className="text-slate-700">
                  {selectedRecord.appointments?.scheduled_at
                    ? formatDateTime(selectedRecord.appointments.scheduled_at)
                    : "Không rõ ngày khám"}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-2 sm:grid-cols-2">
                <RecordField label="Tên thú cưng" value={petName} />
                <RecordField label="Trạng thái" value={selectedRecord.is_completed ? "Hoàn tất" : "Đang theo dõi"} />
                <RecordField label="Chẩn đoán" value={selectedRecord.diagnosis || "Chưa ghi"} fullWidth />
                <RecordField label="Kê đơn" value={selectedRecord.prescription || "Chưa ghi"} fullWidth />
                <RecordField label="Ghi chú bác sĩ" value={selectedRecord.doctor_note || "Chưa ghi"} fullWidth />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
