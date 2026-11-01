import {
  BriefcaseMedical,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  MapPin,
  MoonStar,
  PawPrint,
  PlaneTakeoff,
  Stethoscope,
  SunMedium,
  UserRoundCheck,
} from "lucide-react";
import heroPets from "@/FE/assets/hero-pets.jpg";
import petVet from "@/FE/assets/pet-vet.jpg";
import { CountUp } from "@/FE/components/doctor/count-up";
import {
  shiftLabels,
  type DoctorOverview,
  type TabKey,
} from "@/FE/components/doctor/doctor-portal-model";
import { Badge } from "@/FE/components/ui/badge";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/FE/components/ui/card";
import { formatDateTime } from "@/FE/lib/format";

// Tab Trang chủ: ảnh, số liệu tổng, hướng dẫn, lịch sắp tới, nghỉ phép và thao tác nhanh.
export function DoctorHomeTab({
  overview: { queue, summary, workDayMap, leaveRequests, todayKey, todayCount },
  appointmentsLoading,
  appointmentsError,
  onViewDay,
  onSelectTab,
  onOpenLeave,
  onOpenProfile,
}: {
  overview: DoctorOverview;
  appointmentsLoading: boolean;
  appointmentsError: boolean;
  onViewDay: (dateKey: string) => void;
  onSelectTab: (key: TabKey) => void;
  onOpenLeave: () => void;
  onOpenProfile: () => void;
}) {
  const upcomingWorkDays = Object.keys(workDayMap)
    .filter((key) => key >= todayKey)
    .sort()
    .slice(0, 5);
  const totalScheduledVisits = Object.values(workDayMap).reduce((sum, count) => sum + count, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2" data-reveal>
        <figure className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] sm:rounded-[28px]">
          <img
            src={heroPets}
            alt="Chó Golden Retriever và mèo tabby ngồi cạnh nhau trên nền tối"
            width={1600}
            height={1104}
            className="aspect-[16/10] w-full object-cover dr-zoom"
          />
          <figcaption className="p-4 text-sm text-slate-700">
            Mỗi bé cưng đều được theo dõi và chăm sóc riêng tại PetCare Clinic.
          </figcaption>
        </figure>
        <figure className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] sm:rounded-[28px]">
          <img
            src={petVet}
            alt="Bác sĩ đang kiểm tra miệng một chú chó con Golden Retriever"
            width={768}
            height={512}
            loading="lazy"
            className="aspect-[16/10] w-full object-cover dr-zoom"
          />
          <figcaption className="p-4 text-sm text-slate-700">
            Khám tổng quát, tiêm phòng và tái khám được sắp xếp theo lịch hẹn.
          </figcaption>
        </figure>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-reveal>
        <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)] dr-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-700">Tổng ca khám</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-slate-950">
              <CountUp value={summary.total} />
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-[24px] border-amber-100 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)] dr-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-700">Đang chờ</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-amber-700">
              <CountUp value={summary.waiting} />
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-[24px] border-emerald-100 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)] dr-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-700">Hoàn tất</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-emerald-700">
              <CountUp value={summary.done} />
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)] dr-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-700">Ngày có lịch khám</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-slate-950">
              <CountUp value={Object.keys(workDayMap).length} />
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)] dr-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-700">Lịch hẹn đã xếp</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-slate-950">
              <CountUp value={totalScheduledVisits} />
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-[24px] border-slate-200 bg-white shadow-[0_8px_20px_rgba(15,23,42,0.03)] dr-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-700">Yêu cầu nghỉ phép</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-slate-950">
              <CountUp value={leaveRequests.length} />
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2" data-reveal>
        <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
              <FileText className="size-5 text-emerald-600" />
              Hướng dẫn sử dụng
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              "Xem nhanh tổng quan các ca khám trong ngày để ưu tiên xử lý bệnh nhân theo thứ tự phù hợp.",
              "Mở hồ sơ bệnh án để kiểm tra tiến độ thực hiện, ghi chú và cập nhật tình trạng thú cưng.",
              "Theo dõi lịch làm việc để biết ngày nào có ca khám, ngày nghỉ phép, và các lịch trình được sắp xếp sẵn.",
            ].map((item) => (
              <div
                key={item}
                className="flex gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-teal-700" />
                <p className="text-sm leading-6 text-slate-700">{item}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
              <CalendarClock className="size-5 text-emerald-600" />
              Tóm tắt nhanh
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { label: "Ca làm việc", value: "08:00 - 16:00", icon: SunMedium },
              {
                label: "Lịch khám hôm nay",
                value: `${todayCount} lịch hẹn`,
                icon: MoonStar,
              },
              {
                label: "Đang chờ khám",
                value: `${summary.waiting} ca`,
                icon: UserRoundCheck,
              },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Icon className="size-4" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-700">{label}</p>
                    <p className="font-medium text-slate-900">{value}</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2" data-reveal>
        <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
              <BriefcaseMedical className="size-5 text-teal-700" />
              Lịch khám sắp tới
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {appointmentsLoading && (
              <p className="py-6 text-center text-sm text-slate-700">Đang tải lịch hẹn…</p>
            )}
            {!appointmentsLoading && appointmentsError && (
              <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-700">
                Không tải được lịch hẹn. Vui lòng thử lại sau.
              </p>
            )}
            {!appointmentsLoading && !appointmentsError && queue.length === 0 && (
              <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-700">
                Chưa có lịch hẹn khám nào.
              </p>
            )}
            {queue.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-950">
                    {item.petName} · {item.service}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-700">
                    <Clock3 className="size-3.5 text-teal-700" />
                    {formatDateTime(item.scheduledAt)} · Chủ: {item.ownerName}
                  </p>
                </div>
                <Badge variant="outline" className="w-fit">
                  {item.status === "confirmed"
                    ? "Đã xác nhận"
                    : item.status === "waiting"
                      ? "Chờ khám"
                      : item.status === "in-consultation"
                        ? "Đang khám"
                        : "Hoàn tất"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
              <CalendarDays className="size-5 text-teal-700" />
              Ngày làm việc sắp tới
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingWorkDays.length > 0 ? (
              upcomingWorkDays.map((dateKey) => (
                <div
                  key={dateKey}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3"
                >
                  <div>
                    <p className="text-xs text-slate-700">
                      {dateKey.split("-").reverse().join("/")}
                    </p>
                    <p className="font-semibold text-slate-950">{workDayMap[dateKey]} lịch hẹn</p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="min-h-11 rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                    onClick={() => onViewDay(dateKey)}
                  >
                    Xem lịch
                  </Button>
                </div>
              ))
            ) : (
              <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-700">
                Chưa có ngày làm việc nào sắp tới.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3" data-reveal>
        <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
              <PlaneTakeoff className="size-5 text-teal-700" />
              Yêu cầu nghỉ phép
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {leaveRequests.length > 0 ? (
              leaveRequests.map((request, index) => (
                <div
                  key={`${request.date}-${index}`}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-slate-950">{request.date}</p>
                    <Badge variant="outline" className="uppercase">
                      {shiftLabels[request.shift]}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-700">{request.reason}</p>
                </div>
              ))
            ) : (
              <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-700">
                Chưa có yêu cầu nghỉ phép nào.
              </p>
            )}
            <Button
              type="button"
              onClick={onOpenLeave}
              className="min-h-11 w-full rounded-xl bg-teal-800 text-white hover:bg-teal-900"
            >
              <PlaneTakeoff className="mr-2 size-4" />
              Đăng kí lịch nghỉ
            </Button>
          </CardContent>
        </Card>

        <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
              <Stethoscope className="size-5 text-teal-700" />
              Thao tác nhanh
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            <Button
              variant="secondary"
              className="min-h-11 justify-start rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
              onClick={() => onSelectTab("appointments")}
            >
              <BriefcaseMedical className="mr-2 size-4 text-teal-700" />
              Xem lịch hẹn khám bệnh
            </Button>
            <Button
              variant="secondary"
              className="min-h-11 justify-start rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
              onClick={() => onSelectTab("schedule")}
            >
              <CalendarDays className="mr-2 size-4 text-teal-700" />
              Xem lịch làm việc
            </Button>
            <Button
              variant="secondary"
              className="min-h-11 justify-start rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
              onClick={() => onSelectTab("pets")}
            >
              <PawPrint className="mr-2 size-4 text-teal-700" />
              Xem hồ sơ bé cưng
            </Button>
            <Button
              variant="secondary"
              className="min-h-11 justify-start rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
              onClick={onOpenProfile}
            >
              <UserRoundCheck className="mr-2 size-4 text-teal-700" />
              Thông tin cá nhân
            </Button>
          </CardContent>
        </Card>

        <Card className="rounded-[26px] border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.03)] dr-lift">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
              <MapPin className="size-5 text-teal-700" />
              Thông tin phòng khám
            </CardTitle>
          </CardHeader>
          {/* TODO: bổ sung số điện thoại và email phòng khám khi có dữ liệu chính thức. */}
          <CardContent className="space-y-4 text-sm text-slate-800">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Địa chỉ
              </p>
              <p className="mt-1 font-medium text-slate-950">120 Nguyễn Trãi, Thanh Xuân, Hà Nội</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Giờ làm việc trong ngày
              </p>
              <p className="mt-1 font-medium text-slate-950">08:00 - 17:00</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
