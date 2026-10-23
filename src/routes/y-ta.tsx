import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  BellRing,
  CalendarCheck2,
  CheckCheck,
  ClipboardList,
  HeartPulse,
  ShieldCheck,
  Syringe,
  UserRound,
} from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Badge } from "@/FE/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/FE/components/ui/card";
import { useAuth } from "@/FE/hooks/useAuth";
import { formatDateTime } from "@/FE/lib/format";

type TriageItem = {
  id: string;
  petName: string;
  ownerName: string;
  checkInAt: string;
  status: "triage" | "waiting" | "monitoring" | "done";
  concern: string;
};

const fallbackPatients: TriageItem[] = [
  {
    id: "TRI-101",
    petName: "Bubbu",
    ownerName: "Mai Linh",
    checkInAt: "2026-10-08T08:30:00+07:00",
    status: "triage",
    concern: "Sốt nhẹ, cần đo thân nhiệt và nhịp thở.",
  },
  {
    id: "TRI-102",
    petName: "Mochi",
    ownerName: "Hoàng Nam",
    checkInAt: "2026-10-08T09:15:00+07:00",
    status: "waiting",
    concern: "Theo dõi sau tiêm phòng lần 2.",
  },
  {
    id: "TRI-103",
    petName: "Pudding",
    ownerName: "Đức Huy",
    checkInAt: "2026-10-08T10:00:00+07:00",
    status: "monitoring",
    concern: "Ăn kém, cần uống thuốc theo lịch.",
  },
  {
    id: "TRI-104",
    petName: "Daisy",
    ownerName: "Thảo Vy",
    checkInAt: "2026-10-08T11:10:00+07:00",
    status: "done",
    concern: "Đã hoàn tất kiểm tra và soi hậu môn.",
  },
];

const triageStats = [
  { label: "Bệnh nhân chờ", value: "12", tone: "primary" },
  { label: "Đã kiểm tra", value: "9", tone: "success" },
  { label: "Cần theo dõi", value: "3", tone: "warning" },
  { label: "Đến đúng giờ", value: "96%", tone: "secondary" },
];

const careChecklist = [
  "Đo nhiệt độ và nhịp thở cho từng thú cưng trước khi vào khám.",
  "Kiểm tra lịch sử tiêm và thuốc đang dùng của bệnh nhân.",
  "Chuẩn bị vật tư y tế và thuốc theo đơn bác sĩ.",
  "Ghi nhận phản ứng sau tiêm và nhắc nhở tái khám.",
];

export const Route = createFileRoute("/y-ta")({
  head: () => ({
    meta: [
      { title: "Y tá — PetCare Clinic" },
      {
        name: "description",
        content: "Bảng điều khiển y tá: triage, chăm sóc bệnh nhân, quản lý thuốc và lịch làm việc.",
      },
    ],
  }),
  component: NursePortalPage,
});

function NursePortalPage() {
  const { user, loading, hasRole } = useAuth();

  if (loading && user) {
    return <div className="px-4 py-24 text-center text-muted-foreground">Đang tải workspace y tá…</div>;
  }

  const canPreview = !user || hasRole("nurse") || hasRole("admin");

  if (user && !canPreview) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-3xl font-bold">Không có quyền truy cập</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Trang này dành riêng cho vai trò y tá hoặc quản trị viên.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <Link to="/">Về trang chủ</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to="/quan-tri">Khu vực nhân viên</Link>
          </Button>
        </div>
      </div>
    );
  }

  const patients = fallbackPatients;

  return (
    <div className="page-aura mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Badge variant="secondary" className="mb-3 inline-flex gap-2">
            <ClipboardList className="size-3.5" />
            Workspace y tá
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight">Phòng chăm sóc và triage</h1>
          <p className="mt-2 text-muted-foreground">
            Theo dõi tình trạng bệnh, hỗ trợ bác sĩ và đảm bảo quy trình chăm sóc diễn ra đúng giờ.
          </p>
        </div>

        <div className="flex gap-3">
          <Button asChild variant="secondary">
            <Link to="/quan-tri">Quản lý ca làm</Link>
          </Button>
          <Button asChild>
            <Link to="/">
              Về trang chủ <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {triageStats.map((item) => (
          <Card key={item.label} className="glass-card lift-hover">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">{item.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold">{item.value}</span>
                <span
                  className={
                    item.tone === "primary"
                      ? "rounded-full bg-primary/10 px-2 py-1 text-xs text-primary"
                      : item.tone === "success"
                        ? "rounded-full bg-emerald-500/10 px-2 py-1 text-xs text-emerald-500"
                        : item.tone === "warning"
                          ? "rounded-full bg-amber-500/10 px-2 py-1 text-xs text-amber-500"
                          : "rounded-full bg-secondary px-2 py-1 text-xs text-foreground"
                  }
                >
                  {item.tone === "primary" ? "Mới" : item.tone === "success" ? "Ổn" : item.tone === "warning" ? "Cẩn thận" : "KPI"}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-10 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="flex items-center gap-2 text-xl">
              <CalendarCheck2 className="size-5 text-primary" />
              Danh sách triage
            </CardTitle>
            <Badge variant="outline">Hôm nay</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            {patients.map((pet) => (
              <div key={pet.id} className="rounded-2xl border border-border/70 bg-background/40 p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">{pet.petName}</span>
                      <Badge
                        variant={
                          pet.status === "done"
                            ? "secondary"
                            : pet.status === "monitoring"
                              ? "default"
                              : "outline"
                        }
                      >
                        {pet.status === "triage"
                          ? "Triage"
                          : pet.status === "waiting"
                            ? "Chờ bác sĩ"
                            : pet.status === "monitoring"
                              ? "Theo dõi"
                              : "Hoàn tất"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {pet.ownerName} · {pet.concern}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Activity className="size-4 text-primary" />
                    {formatDateTime(pet.checkInAt)}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <ShieldCheck className="size-3.5 text-emerald-500" />
                    Đã chuẩn bị vật tư
                  </div>
                  <Button variant="secondary" size="sm">
                    Xem chi tiết <ArrowRight className="ml-2 size-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <BellRing className="size-5 text-primary" />
              Checklist chăm sóc
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {careChecklist.map((task) => (
              <div key={task} className="flex gap-3 rounded-2xl border border-border/70 bg-background/50 p-3">
                <CheckCheck className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                <p className="text-sm text-muted-foreground">{task}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Syringe className="size-5 text-primary" />
              Lịch thuốc & tiêm
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-2xl border border-border/70 bg-background/40 p-4">
              <p className="font-medium">08:30 - Tiêm phòng định kỳ</p>
              <p className="mt-1 text-sm text-muted-foreground">Mochi · kiểm tra phản ứng sau 30 phút</p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-background/40 p-4">
              <p className="font-medium">10:15 - Uống thuốc</p>
              <p className="mt-1 text-sm text-muted-foreground">Pudding · thuốc kháng viêm, nhắc uống đúng giờ</p>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <HeartPulse className="size-5 text-primary" />
              Tình trạng phòng khám
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-2xl bg-primary/10 p-4">
              <p className="text-sm text-primary">Ca làm việc hiện tại</p>
              <p className="mt-2 text-lg font-semibold">07:30 - 17:30</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-border/70 p-4">
                <p className="text-sm text-muted-foreground">Khách đang chờ</p>
                <p className="mt-2 text-2xl font-bold">12</p>
              </div>
              <div className="rounded-2xl border border-border/70 p-4">
                <p className="text-sm text-muted-foreground">Hỗ trợ bác sĩ</p>
                <p className="mt-2 text-2xl font-bold">03</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default NursePortalPage;