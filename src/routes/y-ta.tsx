import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { NurseAppointmentsTab } from "@/FE/components/nurse/appointments-tab";
import { NurseChatTab } from "@/FE/components/nurse/chat-inbox";
import { NurseDoctorScheduleTab } from "@/FE/components/nurse/doctor-schedule-tab";
import { NurseHomeTab } from "@/FE/components/nurse/home-tab";
import {
  addDays,
  emptyAppointmentFilters,
  emptyRecordFilters,
  mondayOf,
  parseDateKey,
} from "@/FE/components/nurse/nurse-format";
import { NurseHeader } from "@/FE/components/nurse/nurse-header";
import { NurseNav, type NurseTab } from "@/FE/components/nurse/nurse-nav";
import { NurseProfile } from "@/FE/components/nurse/nurse-profile";
import { CounterPaymentDialog, NursePaymentTab } from "@/FE/components/nurse/payment-tab";
import { NurseRecordsTab } from "@/FE/components/nurse/records-tab";
import type { AppointmentActions } from "@/FE/components/nurse/appointment-card";
import { StaffLoginCard } from "@/FE/components/portal/staff-login-card";
import { Button } from "@/FE/components/ui/button";
import {
  useCheckInMutation,
  useStaffAppointments,
  useStaffRecords,
  useStaffWeek,
  useStaffWeekAppointments,
} from "@/FE/hooks/queries/use-staff";
import { useAuth } from "@/FE/hooks/useAuth";
import { toDateKey } from "@/FE/lib/staff-format";
import type { AppointmentRow } from "@/FE/types";

export const Route = createFileRoute("/y-ta")({
  head: () => ({
    meta: [
      { title: "Y tá — PetCare Clinic" },
      {
        name: "description",
        content:
          "Trang quản lý y tá: lịch hẹn, lịch làm việc bác sĩ, check-in, thanh toán tại quầy và hồ sơ bệnh án.",
      },
    ],
  }),
  component: NursePortalPage,
});

function NursePortalPage() {
  const { user: authUser, loading: authLoading, loginWithGoogle, signOut } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<NurseTab>("home");
  const [loginError, setLoginError] = useState<string | null>(null);
  // Bộ lọc giữ ở trang để đổi tab không mất
  const [appointmentFilters, setAppointmentFilters] = useState(emptyAppointmentFilters);
  const [paymentSearch, setPaymentSearch] = useState("");
  const [recordFilters, setRecordFilters] = useState(emptyRecordFilters);
  const [selectedWeekDate, setSelectedWeekDate] = useState(() => toDateKey(new Date()));
  // Bảng phân ca: "all" = cả phòng khám, còn lại là id bác sĩ đang xem thời khoá biểu
  const [rosterDoctor, setRosterDoctor] = useState("all");
  const [paymentTarget, setPaymentTarget] = useState<AppointmentRow | null>(null);

  const isStaff = authUser?.role === "NURSE" || authUser?.role === "ADMIN";

  const weekStart = mondayOf(parseDateKey(selectedWeekDate));
  const weekStartKey = toDateKey(weekStart);
  const weekEndKey = toDateKey(addDays(weekStart, 6));
  // WeekPicker, DoctorRoster, Timetable của admin đổi tuần bằng hàm nhận Thứ Hai hiện tại
  const setWeekMonday = (next: (monday: string) => string) =>
    setSelectedWeekDate(next(weekStartKey));

  const appointmentsQuery = useStaffAppointments(isStaff);
  const weekQuery = useStaffWeek(weekStartKey, isStaff);
  const weekAppointmentsQuery = useStaffWeekAppointments(weekStartKey, weekEndKey, isStaff);
  const recordsQuery = useStaffRecords(recordFilters, isStaff);

  const checkIn = useCheckInMutation({
    onSuccess: (_data, appointment) => toast.success(`Đã check-in cho ${appointment.pet_name}.`),
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Check-in thất bại, vui lòng thử lại."),
  });

  if (authLoading) {
    return (
      <div className="admin-scope min-h-screen bg-background px-4 py-24 text-center text-slate-700">
        Đang tải workspace y tá…
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="admin-scope min-h-screen bg-background px-4 py-6">
        <StaffLoginCard
          title="Khu vực y tá"
          error={loginError}
          onCredential={(token) => {
            setLoginError(null);
            loginWithGoogle(token).catch((error: Error) => setLoginError(error.message));
          }}
        />
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="admin-scope min-h-screen bg-background px-4 py-24 text-center">
        <div className="mx-auto max-w-lg">
          <h1 className="text-3xl font-bold text-slate-950">Không có quyền truy cập</h1>
          <p className="mt-3 text-sm text-slate-700">
            Trang này dành riêng cho vai trò y tá hoặc quản trị viên.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button asChild className="min-h-11 bg-primary text-white hover:bg-primary/90">
              <Link to="/">Về trang chủ</Link>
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

  const appointments = appointmentsQuery.data ?? [];
  const appointmentsLoading = appointmentsQuery.isLoading;
  const appointmentsError = appointmentsQuery.isError;
  const week = weekQuery.data;

  // Thao tác trên thẻ lịch hẹn, dùng chung cho tab Trang chủ, Lịch hẹn, Thanh toán
  const appointmentActions: AppointmentActions = {
    checkingInId: checkIn.isPending ? (checkIn.variables?.id ?? null) : null,
    onCheckIn: (target) => checkIn.mutate(target),
    onPayment: setPaymentTarget,
  };

  const handleSignOut = async () => {
    await signOut();
    void navigate({ to: "/" });
  };

  return (
    <div className="admin-scope min-h-screen bg-background text-slate-900">
      <NurseHeader
        user={authUser}
        onOpenProfile={() => setActiveTab("profile")}
        onSignOut={() => void handleSignOut()}
      />

      <div className="flex w-full flex-col gap-4 px-4 py-4 sm:gap-5 sm:px-6 sm:py-6 lg:flex-row lg:gap-5 lg:px-8">
        <NurseNav active={activeTab} onChange={setActiveTab} />

        <main className="min-w-0 flex-1 space-y-6">
          {activeTab === "home" && (
            <NurseHomeTab
              appointments={appointments}
              loading={appointmentsLoading}
              error={appointmentsError}
              doctorCount={week?.doctors.length ?? 0}
              actions={appointmentActions}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === "appointments" && (
            <NurseAppointmentsTab
              appointments={appointments}
              loading={appointmentsLoading}
              error={appointmentsError}
              filters={appointmentFilters}
              onFiltersChange={setAppointmentFilters}
              actions={appointmentActions}
            />
          )}

          {activeTab === "schedule" && (
            <NurseDoctorScheduleTab
              week={week}
              loading={weekQuery.isLoading}
              error={weekQuery.isError}
              weekAppointments={weekAppointmentsQuery.data ?? []}
              monday={weekStartKey}
              setMonday={setWeekMonday}
              onThisWeek={() => setSelectedWeekDate(toDateKey(new Date()))}
              rosterDoctor={rosterDoctor}
              onRosterDoctorChange={setRosterDoctor}
            />
          )}

          {activeTab === "payment" && (
            <NursePaymentTab
              appointments={appointments}
              loading={appointmentsLoading}
              error={appointmentsError}
              search={paymentSearch}
              onSearchChange={setPaymentSearch}
              actions={appointmentActions}
            />
          )}

          {activeTab === "records" && (
            <NurseRecordsTab
              records={recordsQuery.data ?? []}
              loading={recordsQuery.isLoading}
              error={recordsQuery.isError}
              doctors={week?.doctors}
              filters={recordFilters}
              onFiltersChange={setRecordFilters}
            />
          )}

          {activeTab === "chats" && <NurseChatTab />}

          {activeTab === "profile" && <NurseProfile />}
        </main>
      </div>

      <CounterPaymentDialog target={paymentTarget} onClose={() => setPaymentTarget(null)} />
    </div>
  );
}
