import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { ArrowRight, CalendarClock, Clock3, Stethoscope } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/FE/components/ui/button";
import { Badge } from "@/FE/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/FE/components/ui/card";
import { useAuth } from "@/FE/hooks/useAuth";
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

export const Route = createFileRoute("/bac-si")({
  head: () => ({
    meta: [
      { title: "Bác sĩ — PetCare Clinic" },
      {
        name: "description",
        content: "Bảng điều khiển dành cho bác sĩ: lịch hẹn, hồ sơ bệnh án, theo dõi điều trị.",
      },
    ],
  }),
  component: DoctorPortalPage,
});

function DoctorPortalPage() {
  const { user, loading, hasRole } = useAuth();
  const navigate = useNavigate();
  const isAppointmentDetail = useRouterState({
    select: (state) => /^\/bac-si\/[^/]+$/.test(state.location.pathname),
  });

  const summary = useMemo(
    () => ({
      total: fallbackQueue.length,
      confirmed: fallbackQueue.filter((item) => item.status !== "done").length,
      done: fallbackQueue.filter((item) => item.status === "done").length,
    }),
    [],
  );

  if (isAppointmentDetail) {
    return <Outlet />;
  }

  if (loading && user) {
    return <div className="px-4 py-24 text-center text-muted-foreground">Đang tải workspace bác sĩ…</div>;
  }

  const canPreview = !user || hasRole("doctor") || hasRole("admin");

  if (user && !canPreview) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-3xl font-bold">Không có quyền truy cập</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Trang này dành riêng cho vai trò bác sĩ hoặc quản trị viên.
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

  return (
    <div className="page-aura mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Badge variant="secondary" className="mb-3 inline-flex gap-2">
            <Stethoscope className="size-3.5" />
            Workspace bác sĩ
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight">Lịch hẹn khám bệnh</h1>
          <p className="mt-2 text-muted-foreground">
            Theo dõi ca khám và cập nhật hồ sơ bệnh án cho từng thú cưng.
          </p>
        </div>

        <div className="flex gap-3">
          <Button asChild variant="secondary">
            <Link to="/quan-tri">Quản lý lịch hẹn</Link>
          </Button>
          <Button asChild>
            <Link to="/">
              Về trang chủ <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Tổng ca khám</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{summary.total}</p>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Đang chờ</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-amber-500">{summary.confirmed}</p>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Hoàn tất</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-emerald-500">{summary.done}</p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-10">
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="flex items-center gap-2 text-xl">
              <CalendarClock className="size-5 text-primary" />
              Lịch hẹn sắp tới
            </CardTitle>
            <Badge variant="outline">Ca khám trong ngày</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            {fallbackQueue.map((item) => (
              <div key={item.id} className="rounded-2xl border border-border/70 bg-background/40 p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">{item.petName}</span>
                      <Badge
                        variant={
                          item.status === "done"
                            ? "secondary"
                            : item.status === "in-consultation"
                              ? "default"
                              : "outline"
                        }
                      >
                        {item.status === "confirmed"
                          ? "Đã xác nhận"
                          : item.status === "waiting"
                            ? "Chờ khám"
                            : item.status === "in-consultation"
                              ? "Đang khám"
                              : "Hoàn tất"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.ownerName} · {item.service}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Clock3 className="size-4 text-primary" />
                    {formatDateTime(item.scheduledAt)}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-muted-foreground">Mức ưu tiên: {item.priority}</div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      navigate({
                        to: "/bac-si/$appointmentId",
                        params: { appointmentId: item.id },
                      })
                    }
                  >
                    Mở hồ sơ <ArrowRight className="ml-2 size-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default DoctorPortalPage;
