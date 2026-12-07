import type { ReactNode } from "react";
import { Timetable, type WeekProps } from "@/FE/components/admin/timetable";
import { Panel } from "@/FE/components/admin/admin-ui";
import { CLINIC_WORKDAYS } from "@/FE/lib/date";

/** Thanh lọc một hàng: ô tìm kiếm giãn hết chỗ trống, các ô chọn cùng chiều cao, nút ở cuối */
export function FilterBar({ children }: { children: ReactNode }) {
  return (
    <Panel bodyClassName="grid items-center gap-2 md:grid-cols-2 md:[&>*:first-child]:col-span-2 2xl:grid-cols-[minmax(0,1fr)_18rem_auto_auto] 2xl:[&>*:first-child]:col-span-1">
      {children}
    </Panel>
  );
}

/** Xem thử khi chưa đăng nhập: khung lịch trống để xem bố cục */
export function PreviewGrid(props: WeekProps) {
  return (
    <Timetable
      {...props}
      schedule={CLINIC_WORKDAYS.map((weekday) => ({
        weekday,
        start_time: "08:00",
        end_time: "17:00",
      }))}
      leaves={[]}
      appointments={[]}
    />
  );
}
