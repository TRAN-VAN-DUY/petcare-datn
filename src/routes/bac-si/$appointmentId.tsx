import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { AppointmentRecordForm } from "@/FE/components/doctor/appointment-record-form";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent } from "@/FE/components/ui/card";
import { useDoctorAppointment } from "@/FE/hooks/queries/use-doctor";

export const Route = createFileRoute("/bac-si/$appointmentId")({
  component: AppointmentDetailPage,
});

// Tab đang mở ở danh sách bác sĩ, để nút quay lại trả về đúng tab đó.
const doctorRoute = getRouteApi("/bac-si");

function AppointmentDetailPage() {
  const { appointmentId } = Route.useParams();
  const listTab = doctorRoute.useSearch().tab ?? "home";
  const { data: detail, isLoading, isError, error } = useDoctorAppointment(appointmentId);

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
  return <AppointmentRecordForm key={formKey} detail={detail} listTab={listTab} />;
}
