import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { mondayOf } from "@/FE/lib/date";
import { PageHeader } from "@/FE/components/admin/admin-ui";
import { DoctorTab } from "@/FE/components/admin/lich-bac-si/doctor-tab";

export const Route = createFileRoute("/admin/lich-bac-si")({
  component: SchedulePage,
});

// Lịch làm việc chỉ quản lý cho bác sĩ (y tá không xếp lịch ở đây)
function SchedulePage() {
  const [monday, setMonday] = useState(() => mondayOf());

  return (
    <div className="space-y-6">
      <PageHeader title="Lịch làm việc bác sĩ" />
      <DoctorTab monday={monday} setMonday={setMonday} />
    </div>
  );
}
