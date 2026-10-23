import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Clock3, Stethoscope } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/FE/components/ui/badge";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/FE/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/FE/components/ui/dialog";
import { Input } from "@/FE/components/ui/input";
import { Textarea } from "@/FE/components/ui/textarea";
import { formatDateTime } from "@/FE/lib/format";

type QueueItem = {
  id: string;
  petName: string;
  ownerName: string;
  scheduledAt: string;
  status: "confirmed" | "waiting" | "in-consultation" | "done";
  service: string;
  priority: string;
};

const fallbackQueue: QueueItem[] = [
  {
    id: "APT-2048",
    petName: "Milo",
    ownerName: "Lan Anh",
    scheduledAt: "2026-10-08T09:00:00+07:00",
    status: "confirmed",
    service: "Khám tổng quát",
    priority: "Cao",
  },
  {
    id: "APT-2051",
    petName: "Bánh Bao",
    ownerName: "Minh Tú",
    scheduledAt: "2026-10-08T09:30:00+07:00",
    status: "waiting",
    service: "Tiêm phòng",
    priority: "Trung bình",
  },
  {
    id: "APT-2058",
    petName: "Coco",
    ownerName: "Phúc Anh",
    scheduledAt: "2026-10-08T10:00:00+07:00",
    status: "in-consultation",
    service: "Tái khám",
    priority: "Khẩn cấp",
  },
  {
    id: "APT-2062",
    petName: "Cún Mít",
    ownerName: "Hồng Nhung",
    scheduledAt: "2026-10-08T11:00:00+07:00",
    status: "done",
    service: "Spa & vệ sinh",
    priority: "Thấp",
  },
];

const timelineTemplates = [
  { time: "08:30", title: "Tiếp nhận thú cưng", done: true },
  { time: "08:45", title: "Khởi tạo hồ sơ bệnh án", done: true },
  { time: "09:00", title: "Đo sinh hiệu và kiểm tra ban đầu", done: true },
  { time: "09:15", title: "Khám lâm sàng và chẩn đoán", done: false, current: true },
  { time: "09:30", title: "Kê đơn / tư vấn điều trị", done: false },
  { time: "09:50", title: "Hoàn tất cuộc khám", done: false },
];

export const Route = createFileRoute("/bac-si/$appointmentId")({
  component: AppointmentDetailPage,
});

function AppointmentDetailPage() {
  const { appointmentId } = Route.useParams();
  const appointment = fallbackQueue.find((item) => item.id === appointmentId) ?? fallbackQueue[0];

  const [isRecordDialogOpen, setIsRecordDialogOpen] = useState(false);

  if (!appointment) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Không tìm thấy lịch hẹn</h1>
        <Button asChild className="mt-6 min-h-11">
          <Link to="/bac-si">Về lịch làm việc</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_12%_0%,_rgba(13,148,136,0.09),_transparent_24%),linear-gradient(to_bottom,_#f7faf9,_#f1f7f5_52%,_#f8faf9)] px-4 py-10 text-slate-900 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <Badge variant="secondary" className="mb-3 inline-flex gap-2 bg-teal-50 text-teal-900 ring-1 ring-teal-200">
            <Stethoscope className="size-3.5" />
            Hồ sơ khám bệnh
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight text-slate-950">{appointment.petName}</h1>
          <p className="mt-2 text-slate-700">
            {appointment.ownerName} · {appointment.service}
          </p>
        </div>

        <Button asChild variant="secondary" className="border-slate-200 bg-white text-slate-800 hover:bg-slate-100">
          <Link to="/bac-si">
            <ArrowLeft className="mr-2 size-4" />
            Quay lại danh sách
          </Link>
        </Button>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Clock3 className="size-5 text-teal-700" />
              Tiến độ khám
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative ml-2 space-y-4 border-l border-slate-300 pl-6">
              {timelineTemplates.map((step) => (
                <div key={step.title} className="relative">
                  <span
                    className={[
                      "absolute -left-[2.15rem] top-1 flex size-4 items-center justify-center rounded-full border-2 border-background",
                      step.done ? "bg-emerald-700" : step.current ? "bg-teal-700" : "bg-slate-300",
                    ].join(" ")}
                  >
                    {step.done && <Check className="size-2.5 text-white" />}
                  </span>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold text-slate-900">{step.title}</p>
                      <span className="text-xs font-medium text-slate-700">{step.time}</span>
                    </div>
                    <p className="mt-2 text-sm text-slate-700">
                      {step.done ? "Đã hoàn thành" : step.current ? "Đang thực hiện" : "Chờ thực hiện"}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button type="button" className="min-w-[140px] bg-teal-800 text-white hover:bg-teal-900">
                Hoàn thành
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="min-w-[190px] border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200"
                onClick={() => setIsRecordDialogOpen(true)}
              >
                Cập nhật hồ sơ bệnh án
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <CardHeader>
            <CardTitle className="text-xl">Thông tin khám</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-700">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-600">Bác sĩ điều trị</p>
              <p className="mt-1 font-semibold text-slate-900">BS. Minh Anh</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-600">Ngày giờ khám</p>
              <p className="mt-1 font-semibold text-slate-900">{formatDateTime(appointment.scheduledAt)}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-600">Dịch vụ</p>
              <p className="mt-1 font-semibold text-slate-900">{appointment.service}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-600">Mức ưu tiên</p>
              <p className="mt-1 font-semibold text-slate-900">{appointment.priority}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-600">Trạng thái</p>
              <Badge variant="outline" className="mt-2 border-teal-200 bg-teal-50 text-teal-900">
                {appointment.status === "done" ? "Hoàn tất" : "Đang diễn ra"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isRecordDialogOpen} onOpenChange={setIsRecordDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-slate-200 bg-white text-slate-900">
          <DialogHeader>
            <DialogTitle>Cập nhật hồ sơ bệnh án</DialogTitle>
            <DialogDescription>
              Nhập thông tin khám và tình trạng hiện tại của thú cưng.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Tên bác sĩ điều trị</label>
              <Input defaultValue="BS. Minh Anh" className="border-slate-300 bg-white text-slate-900" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Tên thú cưng</label>
              <Input defaultValue={appointment.petName} className="border-slate-300 bg-white text-slate-900" />
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-foreground">Ngày giờ khám</label>
              <Input defaultValue={formatDateTime(appointment.scheduledAt)} className="border-slate-300 bg-white text-slate-900" />
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-foreground">Tình trạng thú cưng</label>
              <Textarea
                defaultValue="Thú cưng đang ổn định, thở đều, ăn uống bình thường. Cần theo dõi thêm sau khi kết thúc khám."
                className="min-h-[140px] border-slate-300 bg-white text-slate-900"
              />
            </div>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="secondary" className="border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200">Hủy</Button>
            </DialogClose>
            <Button type="button" onClick={() => setIsRecordDialogOpen(false)}>Lưu hồ sơ</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}

export default AppointmentDetailPage;