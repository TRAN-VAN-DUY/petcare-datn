import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { HeartPulse, Stethoscope } from "lucide-react";
import { mondayOf } from "@/FE/lib/date";
import { PageHeader, Segmented } from "@/FE/components/admin/admin-ui";
import { DoctorTab } from "@/FE/components/admin/lich-bac-si/doctor-tab";
import { NurseTab } from "@/FE/components/admin/lich-bac-si/nurse-tab";

export const Route = createFileRoute("/admin/lich-bac-si")({
  component: SchedulePage,
});

type Tab = "doctor" | "nurse";

function SchedulePage() {
  const [tab, setTab] = useState<Tab>("doctor");
  const [monday, setMonday] = useState(() => mondayOf());

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lịch làm việc"
        actions={
          <>
            <Segmented
              label="Loại lịch"
              value={tab}
              onChange={setTab}
              options={[
                { value: "doctor", label: "Bác sĩ", icon: Stethoscope },
                { value: "nurse", label: "Y tá", icon: HeartPulse },
              ]}
            />
          </>
        }
      />
      {tab === "doctor" ? (
        <DoctorTab monday={monday} setMonday={setMonday} />
      ) : (
        <NurseTab monday={monday} setMonday={setMonday} />
      )}
    </div>
  );
}
