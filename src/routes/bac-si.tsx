import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import defaultDoctorAvatar from "@/FE/assets/doctor-minh-anh.jpg";
import { DoctorAppointmentsTab } from "@/FE/components/doctor/doctor-appointments-tab";
import { DoctorHomeTab } from "@/FE/components/doctor/doctor-home-tab";
import { DoctorPetRecordsTab } from "@/FE/components/doctor/doctor-pet-records-tab";
import { DoctorPortalHeader } from "@/FE/components/doctor/doctor-portal-header";
import {
  APPOINTMENT_VIEWS,
  buildDoctorOverview,
  createDateKey,
  TAB_KEYS,
  defaultDoctorAppointmentFilter,
  type AppointmentFilter,
  type AppointmentView,
  type PetRecordFilter,
  type TabKey,
} from "@/FE/components/doctor/doctor-portal-model";
import { DoctorProfile } from "@/FE/components/doctor/doctor-profile";
import { DoctorScheduleTab } from "@/FE/components/doctor/doctor-schedule-tab";
import { DoctorSidebar } from "@/FE/components/doctor/doctor-sidebar";
import { LeaveDialog } from "@/FE/components/doctor/leave-dialog";
import { StaffLoginCard } from "@/FE/components/portal/staff-login-card";
import { Button } from "@/FE/components/ui/button";
import { useDoctorAppointments, useDoctorWeek } from "@/FE/hooks/queries/use-doctor";
import { staffPortalPath, useAuth } from "@/FE/hooks/useAuth";

export const Route = createFileRoute("/bac-si")({
  // Tab nằm trên URL (?tab=...) để khi mở hồ sơ rồi quay lại vẫn đúng tab cũ.
  // view: mục con của Lịch hẹn khám bệnh (sắp tới hoặc đã hoàn thành), cũng nằm trên URL
  validateSearch: (search: Record<string, unknown>): { tab?: TabKey; view?: AppointmentView } => {
    const tab = search["tab"] as TabKey;
    const view = search["view"] as AppointmentView;
    return {
      ...(TAB_KEYS.includes(tab) ? { tab } : {}),
      ...(APPOINTMENT_VIEWS.includes(view) ? { view } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Bác sĩ — PetCare Clinic" },
      {
        name: "description",
        content:
          "Trang quản lý bác sĩ: tổng quan, lịch làm việc, lịch hẹn khám bệnh và đăng ký nghỉ phép.",
      },
    ],
  }),
  component: DoctorPortalPage,
});

function DoctorPortalPage() {
  const { user, loading: authLoading, loginWithGoogle, signOut } = useAuth();
  const navigate = useNavigate();
  const activeTab = Route.useSearch().tab ?? "home";
  const appointmentView = Route.useSearch().view ?? "upcoming";
  const setActiveTab = (key: TabKey) => void navigate({ to: "/bac-si", search: { tab: key } });
  const setAppointmentView = (view: AppointmentView) =>
    void navigate({ to: "/bac-si", search: { tab: "appointments", view } });
  const [isProfilePage, setIsProfilePage] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [selectedScheduleDate, setSelectedScheduleDate] = useState(() => createDateKey(new Date()));
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  // Bộ lọc giữ ở trang để không mất khi đổi tab hay mở hồ sơ rồi quay lại
  const [appointmentFilter, setAppointmentFilter] = useState<AppointmentFilter>(
    defaultDoctorAppointmentFilter,
  );
  const [petRecordFilter, setPetRecordFilter] = useState<PetRecordFilter>({
    search: "",
    from: "",
    to: "",
  });
  const isDoctor = user?.role === "DOCTOR";

  const {
    data: appointmentRows = [],
    isLoading: appointmentsLoading,
    isError: appointmentsError,
  } = useDoctorAppointments(isDoctor);
  const { data: week } = useDoctorWeek(selectedScheduleDate, isDoctor);

  const isAppointmentDetail = useRouterState({
    select: (state) => /^\/bac-si\/[^/]+$/.test(state.location.pathname),
  });

  if (authLoading) {
    return (
      <div className="admin-scope min-h-screen bg-background px-4 py-24 text-center text-slate-700">
        Đang tải workspace bác sĩ…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="admin-scope min-h-screen bg-background px-4 py-6">
        <StaffLoginCard
          title="Khu vực bác sĩ"
          error={loginError}
          onCredential={(token) => {
            setLoginError(null);
            loginWithGoogle(token).catch((error: Error) => setLoginError(error.message));
          }}
        />
      </div>
    );
  }

  if (!isDoctor) {
    return (
      <div className="admin-scope min-h-screen bg-background px-4 py-24 text-center">
        <div className="mx-auto max-w-lg">
          <h1 className="text-3xl font-bold text-slate-950">Không có quyền truy cập</h1>
          <p className="mt-3 text-sm text-slate-700">Trang này dành riêng cho vai trò bác sĩ.</p>
          <div className="mt-6 flex justify-center gap-3">
            <Button asChild className="min-h-11 bg-primary text-white hover:bg-primary/90">
              {/* Bác sĩ, y tá về cổng của mình; không dẫn sang trang của khách */}
              {staffPortalPath(user) ? (
                <Link to={staffPortalPath(user)!}>Về trang của tôi</Link>
              ) : (
                <Link to="/">Về trang chủ</Link>
              )}
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="min-h-11 border-slate-200 bg-card text-slate-900 hover:bg-muted"
              onClick={() => void signOut()}
            >
              Đăng xuất
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const profile = {
    fullName: user.fullName || "Bác sĩ",
    email: user.email || "Chưa cập nhật",
    phone: user.phone || "Chưa cập nhật",
    address: user.address || "Chưa cập nhật",
    avatar: user.avatarUrl || defaultDoctorAvatar,
  };

  // Số liệu hiển thị lấy từ lịch hẹn và lịch tuần của bác sĩ
  const overview = buildDoctorOverview(appointmentRows, week);

  const handleSignOut = async () => {
    await signOut();
    // Ở lại cổng bác sĩ (hiện màn đăng nhập), không chuyển sang trang của khách
    void navigate({ to: "/bac-si" });
  };

  const openLeaveDialog = () => setLeaveDialogOpen(true);

  return (
    <div className="admin-scope isolate min-h-screen bg-background text-slate-900">
      <DoctorPortalHeader
        doctorFullName={profile.fullName}
        doctorAvatar={profile.avatar}
        onOpenProfile={() => {
          setIsProfilePage(true);
          if (isAppointmentDetail) void navigate({ to: "/bac-si", search: { tab: activeTab } });
        }}
        onSignOut={() => void handleSignOut()}
      />

      <div className="flex w-full flex-col gap-4 px-4 py-4 sm:gap-5 sm:px-6 sm:py-6 lg:flex-row lg:gap-5 lg:px-8">
        <DoctorSidebar
          activeTab={activeTab}
          onSelectTab={(key) => {
            setActiveTab(key);
            setIsProfilePage(false);
          }}
          todayCount={overview.todayCount}
          waitingCount={overview.summary.waiting}
          appointmentView={appointmentView}
          onSelectAppointmentView={(view) => {
            setAppointmentView(view);
            setIsProfilePage(false);
          }}
        />

        <main key={activeTab} className="dr-enter min-w-0 flex-1 space-y-6">
          {isAppointmentDetail ? (
            <Outlet />
          ) : (
            <>
              {isProfilePage && <DoctorProfile onBack={() => setIsProfilePage(false)} />}

              {!isProfilePage && activeTab === "home" && (
                <DoctorHomeTab
                  overview={overview}
                  appointmentsLoading={appointmentsLoading}
                  appointmentsError={appointmentsError}
                  onViewDay={(dateKey) => {
                    setSelectedScheduleDate(dateKey);
                    setActiveTab("schedule");
                  }}
                  onSelectTab={setActiveTab}
                  onOpenLeave={openLeaveDialog}
                  onOpenProfile={() => setIsProfilePage(true)}
                />
              )}

              {!isProfilePage && activeTab === "schedule" && (
                <DoctorScheduleTab
                  selectedDate={selectedScheduleDate}
                  onSelectDate={setSelectedScheduleDate}
                  week={week}
                  appointmentRows={appointmentRows}
                  appointmentsLoading={appointmentsLoading}
                  queue={overview.queue}
                  onOpenLeave={openLeaveDialog}
                />
              )}

              {!isProfilePage && activeTab === "appointments" && (
                <DoctorAppointmentsTab
                  appointments={appointmentRows}
                  view={appointmentView}
                  filter={appointmentFilter}
                  setFilter={setAppointmentFilter}
                  loading={appointmentsLoading}
                  error={appointmentsError}
                />
              )}

              {!isProfilePage && activeTab === "pets" && (
                <DoctorPetRecordsTab
                  records={appointmentRows}
                  filter={petRecordFilter}
                  setFilter={setPetRecordFilter}
                  loading={appointmentsLoading}
                  error={appointmentsError}
                />
              )}
            </>
          )}
        </main>
      </div>

      <LeaveDialog
        open={leaveDialogOpen}
        onOpenChange={setLeaveDialogOpen}
        leaveRequests={overview.leaveRequests}
      />
    </div>
  );
}
