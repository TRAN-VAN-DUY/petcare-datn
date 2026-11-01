import { useState } from "react";
import { UserRoundX } from "lucide-react";
import { Timetable, WeekPicker, type WeekProps } from "@/FE/components/admin/timetable";
import { UI_PREVIEW } from "@/FE/components/admin/portal-shell";
import { useStaff } from "@/FE/hooks/queries/use-admin";
import { EmptyState, ErrorBlock, LoadingBlock, SearchBox } from "@/FE/components/admin/admin-ui";
import { fold } from "./fold";
import { PersonPicker } from "./person-picker";
import { FilterBar, PreviewGrid } from "./schedule-shared";

/* Tab lịch làm việc của y tá */

export function NurseTab({ monday, setMonday }: WeekProps) {
  const { data, isLoading, isError, refetch } = useStaff();
  const nurses = (data ?? []).filter((u) => u.role === "NURSE");
  const [pickedId, setPickedId] = useState<number | null>(null);
  const [keyword, setKeyword] = useState("");
  const kw = fold(keyword.trim());
  const people = nurses
    .map((n) => ({ id: n.id, name: n.full_name || n.email }))
    .filter((p) => !kw || fold(p.name).includes(kw));
  const nurse = nurses.find((n) => n.id === pickedId) ?? nurses[0];

  const filterBar = (
    <FilterBar>
      <SearchBox
        value={keyword}
        onChange={setKeyword}
        label="Tìm y tá"
        placeholder="Tìm y tá theo tên"
      />
      <PersonPicker
        label="Chọn y tá"
        people={
          people.length ? people : nurses.map((n) => ({ id: n.id, name: n.full_name || n.email }))
        }
        value={nurse?.id ?? -1}
        onChange={setPickedId}
      />
      <WeekPicker monday={monday} setMonday={setMonday} className="sm:w-full" />
    </FilterBar>
  );

  if (isLoading) return <LoadingBlock />;
  if (isError && UI_PREVIEW)
    return (
      <>
        {filterBar}
        <PreviewGrid monday={monday} setMonday={setMonday} />
      </>
    );
  if (isError) return <ErrorBlock onRetry={() => void refetch()} />;
  if (!nurse) return <EmptyState icon={UserRoundX} title="Chưa có y tá nào" />;

  return (
    <>
      {filterBar}
      {/* TODO: backend chưa lưu lịch làm việc của y tá (chỉ có /staff/doctor-schedules).
          Khi có API thì truyền giờ làm và ca trực vào Timetable. */}
      <Timetable
        monday={monday}
        setMonday={setMonday}
        appointments={[]}
        note="Chưa có lịch làm việc của y tá."
      />
    </>
  );
}
