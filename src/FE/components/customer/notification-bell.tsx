import { Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import {
  useBellAppointments,
  useMyNotifications,
  useReadAllNotificationsMutation,
  useReadNotificationMutation,
} from "@/FE/hooks/queries/use-customer";
import {
  customerBellKey,
  deriveFromAppointments,
  fromServer,
  markLocalRead,
  type BellItem,
} from "@/FE/lib/appointment-notifications";
import { BELL_POLL, BellPopover, sortBell } from "@/FE/components/notification-bell";

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * Chuông thông báo trên header (tài khoản khách, admin đang xem trang khách).
 * GET /me/notifications trả 20 thông báo mới nhất. Thông báo mới đến qua Socket.IO
 * (hook useRealtime làm mới truy vấn này ngay); hỏi lại định kỳ chỉ để dự phòng khi mất kết nối.
 * Cộng thêm thông báo dựng từ lịch hẹn.
 */
export function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isCustomer = canUseCustomerPages(user);

  const { data, isLoading, isError } = useMyNotifications(BELL_POLL);
  // Lịch hẹn của khách để dựng thông báo backend chưa gửi (đặt lịch, thanh toán, hủy, khám xong)
  const { data: appts } = useBellAppointments(BELL_POLL);
  const readOne = useReadNotificationMutation();
  const readAllServer = useReadAllNotificationsMutation();
  const [readVersion, setReadVersion] = useState(0);

  const items = useMemo(() => {
    if (!user) return [];
    // API thông báo lỗi hoặc chưa trả về thì vẫn hiện thông báo dựng từ lịch hẹn
    const server = data?.items ?? [];
    const local = appts ? deriveFromAppointments(user.id, appts, server) : [];
    return sortBell([...server.map(fromServer), ...local]);
    // readVersion: tính lại sau khi đánh dấu đã đọc thông báo dựng tại trình duyệt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, data, appts, readVersion]);

  if (!isCustomer || !user) return null;
  const storeKey = customerBellKey(user.id);

  const readAll = async () => {
    markLocalRead(
      storeKey,
      items.filter((i) => i.serverId === null).map((i) => i.key),
    );
    setReadVersion((v) => v + 1);
    if (!data?.unread) return;
    try {
      await readAllServer.mutateAsync();
    } catch {
      // thử lại ở lần mở sau
    }
  };

  const openItem = async (item: BellItem) => {
    if (!item.is_read) {
      if (item.serverId === null) {
        markLocalRead(storeKey, [item.key]);
        setReadVersion((v) => v + 1);
      } else {
        try {
          await readOne.mutateAsync(item.serverId);
        } catch {
          // không chặn việc mở thông báo
        }
      }
    }
    if (!item.appointment_id) return;
    // Mở thẳng chi tiết lịch hẹn của thông báo (hủy, đổi giờ, thanh toán, khám xong…)
    void navigate({
      to: "/lich-hen/$appointmentId",
      params: { appointmentId: String(item.appointment_id) },
    });
  };

  return (
    <BellPopover
      items={items}
      isLoading={isLoading}
      isError={isError}
      emptyHint="Đặt lịch, thanh toán hoặc khám xong, thông báo sẽ hiện ở đây."
      onOpenItem={(item) => void openItem(item)}
      onReadAll={() => void readAll()}
      footer={
        <Link
          to="/lich-hen"
          className={`flex min-h-11 items-center justify-center rounded-lg text-sm font-semibold text-primary hover:bg-primary/10 ${focusRing}`}
        >
          Xem lịch hẹn của tôi
        </Link>
      }
    />
  );
}
