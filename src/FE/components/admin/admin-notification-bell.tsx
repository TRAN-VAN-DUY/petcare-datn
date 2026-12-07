import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { BELL_POLL, BellPopover, sortBell } from "@/FE/components/notification-bell";
import { useAuth } from "@/FE/hooks/useAuth";
import { useAdminBellAppointments, useAdminBellLeaves } from "@/FE/hooks/queries/use-admin";
import { addDaysIso } from "@/FE/lib/date";
import { todayVN } from "@/FE/lib/format";
import {
  adminBellKey,
  deriveAdminFeed,
  markLocalRead,
  type BellItem,
} from "@/FE/lib/appointment-notifications";

/**
 * Chuông của trang quản trị: lịch hẹn mới, thanh toán, hủy lịch và đơn xin nghỉ đang chờ duyệt.
 * Backend chưa có thông báo cho admin nên dựng từ /admin/appointments và /admin/leaves,
 * trạng thái đã đọc lưu trên trình duyệt.
 */
export function AdminNotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "ADMIN";
  // Lịch hẹn có ngày khám từ 30 ngày trước trở đi (gồm các lịch vừa đặt cho ngày tới)
  const from = addDaysIso(todayVN(), -30);

  const appts = useAdminBellAppointments(from, { ...BELL_POLL, enabled: isAdmin });
  const leaves = useAdminBellLeaves({ ...BELL_POLL, enabled: isAdmin });
  const [readVersion, setReadVersion] = useState(0);

  const items = useMemo(() => {
    if (!user || !appts.data) return [];
    return sortBell(deriveAdminFeed(user.id, appts.data, leaves.data ?? []));
    // readVersion: tính lại sau khi đánh dấu đã đọc
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, appts.data, leaves.data, readVersion]);

  if (!isAdmin || !user) return null;
  const storeKey = adminBellKey(user.id);

  const markRead = (keys: string[]) => {
    markLocalRead(storeKey, keys);
    setReadVersion((v) => v + 1);
  };

  const openItem = (item: BellItem) => {
    if (!item.is_read) markRead([item.key]);
    // Đơn xin nghỉ: trang duyệt nghỉ; lịch hẹn: mở thẳng chi tiết của lịch đó
    if (item.type === "LEAVE_REQUESTED") void navigate({ to: "/admin/lich-nghi" });
    else if (item.appointment_id)
      void navigate({ to: "/admin/lich-hen", search: { id: item.appointment_id } });
    else void navigate({ to: "/admin/lich-hen" });
  };

  return (
    <BellPopover
      items={items}
      isLoading={appts.isLoading}
      isError={appts.isError}
      emptyHint="Lịch hẹn mới, thanh toán, hủy lịch và đơn xin nghỉ của bác sĩ sẽ hiện ở đây."
      onOpenItem={openItem}
      onReadAll={() => markRead(items.filter((i) => !i.is_read).map((i) => i.key))}
    />
  );
}
