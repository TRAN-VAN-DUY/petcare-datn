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

  return (
    <div className="page-aura mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <Badge variant="secondary" className="mb-3 inline-flex gap-2">
            <Stethoscope className="size-3.5" />
            Hồ sơ khám bệnh
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight">{appointment.petName}</h1>
          <p className="mt-2 text-muted-foreground">
            {appointment.ownerName} · {appointment.service}
          </p>
        </div>

        <Button asChild variant="secondary">
          <Link to="/bac-si">
            <ArrowLeft className="mr-2 size-4" />
            Quay lại danh sách
          </Link>
        </Button>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Clock3 className="size-5 text-primary" />
              Tiến độ khám
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative ml-2 space-y-4 border-l border-border/80 pl-6">
              {timelineTemplates.map((step) => (
                <div key={step.title} className="relative">
                  <span
                    className={[
                      "absolute -left-[2.15rem] top-1 flex size-4 items-center justify-center rounded-full border-2 border-background",
                      step.done ? "bg-emerald-500" : step.current ? "bg-primary" : "bg-muted-foreground/20",
                    ].join(" ")}
                  >
                    {step.done && <Check className="size-2.5 text-white" />}
                  </span>

                  <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-foreground">{step.title}</p>
                      <span className="text-xs text-muted-foreground">{step.time}</span>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {step.done ? "Đã hoàn thành" : step.current ? "Đang thực hiện" : "Chờ thực hiện"}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button type="button" className="min-w-[140px]">
                Hoàn thành
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="min-w-[190px]"
                onClick={() => setIsRecordDialogOpen(true)}
              >
                Cập nhật hồ sơ bệnh án
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-xl">Thông tin khám</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground/80">Bác sĩ điều trị</p>
              <p className="mt-1 font-medium text-foreground">BS. Minh Anh</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground/80">Ngày giờ khám</p>
              <p className="mt-1 font-medium text-foreground">{formatDateTime(appointment.scheduledAt)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground/80">Dịch vụ</p>
              <p className="mt-1 font-medium text-foreground">{appointment.service}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground/80">Mức ưu tiên</p>
              <p className="mt-1 font-medium text-foreground">{appointment.priority}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground/80">Trạng thái</p>
              <Badge variant="outline" className="mt-2">
                {appointment.status === "done" ? "Hoàn tất" : "Đang diễn ra"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isRecordDialogOpen} onOpenChange={setIsRecordDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Cập nhật hồ sơ bệnh án</DialogTitle>
            <DialogDescription>
              Nhập thông tin khám và tình trạng hiện tại của thú cưng.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Tên bác sĩ điều trị</label>
              <Input defaultValue="BS. Minh Anh" className="bg-background" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Tên thú cưng</label>
              <Input defaultValue={appointment.petName} className="bg-background" />
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-foreground">Ngày giờ khám</label>
              <Input defaultValue={formatDateTime(appointment.scheduledAt)} className="bg-background" />
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-foreground">Tình trạng thú cưng</label>
              <Textarea
                defaultValue="Thú cưng đang ổn định, thở đều, ăn uống bình thường. Cần theo dõi thêm sau khi kết thúc khám."
                className="min-h-[140px] bg-background"
              />
            </div>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="secondary">Hủy</Button>
            </DialogClose>
            <Button type="button" onClick={() => setIsRecordDialogOpen(false)}>Lưu hồ sơ</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AppointmentDetailPage;