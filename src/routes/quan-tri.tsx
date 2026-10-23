import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/FE/hooks/useAuth";
import { cn } from "@/FE/lib/utils";
import { FilterChips, LoadingBlock, PageHeader, focusRing } from "@/FE/components/admin/admin-ui";
import {
  ChatInboxPanel,
  DoctorSchedulesPanel,
  RecordsPanel,
  StaffAppointmentsPanel,
} from "@/FE/components/staff/nurse-panels";
import { MyAppointmentsPanel, MySchedulePanel } from "@/FE/components/staff/doctor-panels";

export const Route = createFileRoute("/quan-tri")({
  head: () => ({
    meta: [
      { title: "Khu vực nhân viên — PetCare Clinic" },
      {
        name: "description",
        content: "Lịch hẹn, check-in, thu tiền tại quầy, lịch làm việc và hồ sơ bệnh án.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StaffPage,
});

type NurseTab = "appointments" | "schedules" | "records" | "chats";
type DoctorTab = "mine" | "schedule";

function StaffPage() {
  const { user, loading, hasRole } = useAuth();

  if (loading) return <LoadingBlock label="Đang kiểm tra quyền truy cập…" />;

  const isDoctor = hasRole("doctor");
  const isNurse = hasRole("nurse") || hasRole("admin");

  if (!user || (!isDoctor && !isNurse)) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent text-primary">
          <ShieldAlert className="size-6" aria-hidden />
        </span>
        <h1 className="mt-4 text-balance font-display text-2xl font-bold tracking-[-0.02em]">
          Khu vực dành cho nhân viên
        </h1>
        <p className="mt-2 text-muted-foreground">
          {user
            ? "Tài khoản của bạn chưa được cấp quyền bác sĩ hoặc y tá."
            : "Bạn đăng nhập bằng tài khoản nhân viên để tiếp tục."}
        </p>
        <Link
          to={user ? "/" : "/dang-nhap"}
          className={cn(
            "mt-6 inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground",
            focusRing,
          )}
        >
          {user ? "Về trang chủ" : "Đăng nhập"}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1180px] space-y-8 px-4 py-16 md:px-6 lg:px-8">
      {isDoctor ? <DoctorArea /> : <NurseArea admin={hasRole("admin")} />}
    </div>
  );
}

function NurseArea({ admin }: { admin: boolean }) {
  const [tab, setTab] = useState<NurseTab>("appointments");
  return (
    <>
      <PageHeader
        eyebrow={admin ? "Quản trị viên · quầy lễ tân" : "Y tá"}
        title="Khu vực nhân viên"
        description="Tra cứu lịch hẹn, check-in khi khách đến, thu tiền tại quầy và hỗ trợ khách qua chat."
      />
      <FilterChips
        label="Chọn mục"
        value={tab}
        onChange={setTab}
        options={[
          { value: "appointments", label: "Lịch hẹn" },
          { value: "schedules", label: "Lịch bác sĩ" },
          { value: "records", label: "Hồ sơ bệnh án" },
          { value: "chats", label: "Tư vấn chat" },
        ]}
      />
      {tab === "appointments" && <StaffAppointmentsPanel />}
      {tab === "schedules" && <DoctorSchedulesPanel />}
      {tab === "records" && <RecordsPanel />}
      {tab === "chats" && <ChatInboxPanel />}
    </>
  );
}

function DoctorArea() {
  const [tab, setTab] = useState<DoctorTab>("mine");
  return (
    <>
      <PageHeader
        eyebrow="Bác sĩ"
        title="Khu vực bác sĩ"
        description="Lịch hẹn được giao, ghi hồ sơ khám, đánh dấu dịch vụ đã xong và đăng ký lịch nghỉ."
      />
      <FilterChips
        label="Chọn mục"
        value={tab}
        onChange={setTab}
        options={[
          { value: "mine", label: "Lịch hẹn của tôi" },
          { value: "schedule", label: "Lịch làm việc và nghỉ" },
        ]}
      />
      {tab === "mine" ? <MyAppointmentsPanel /> : <MySchedulePanel />}
    </>
  );
}
