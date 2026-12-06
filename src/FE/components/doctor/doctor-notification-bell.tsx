import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/FE/components/ui/dropdown-menu";
import { sortBell, BELL_POLL } from "@/FE/components/notification-bell";
import { useAuth } from "@/FE/hooks/useAuth";
import {
  useDoctorAppointments,
  useDoctorNotifications,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "@/FE/hooks/queries/use-doctor";
import {
  deriveDoctorFeed,
  doctorBellKey,
  fromServer,
  markLocalRead,
  type BellItem,
} from "@/FE/lib/appointment-notifications";
import { formatDateTimeVi } from "@/FE/lib/staff-format";

/**
 * Chuông thông báo của bác sĩ: lịch hẹn mới, lịch bị hủy, kết quả duyệt yêu cầu nghỉ.
 * Thông báo từ backend cộng thêm thông báo dựng từ /doctor/appointments, để lịch mới vẫn hiện
 * khi backend chưa gửi thông báo. Trạng thái đã đọc của thông báo dựng lưu trên trình duyệt.
 */
export function DoctorNotificationBell() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data } = useDoctorNotifications();
  const { data: appts } = useDoctorAppointments(!!user, BELL_POLL.refetchInterval);

  const markRead = useMarkNotificationReadMutation();
  const markAllRead = useMarkAllNotificationsReadMutation();
  const [readVersion, setReadVersion] = useState(0);

  const items = useMemo(() => {
    if (!user) return [];
    const server = data?.items ?? [];
    const local = appts ? deriveDoctorFeed(user.id, appts, server) : [];
    return sortBell([...server.map(fromServer), ...local]);
    // readVersion: tính lại sau khi đánh dấu đã đọc thông báo dựng tại trình duyệt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, data, appts, readVersion]);

  // Lịch đã hủy: bác sĩ không mở được, kể cả từ thông báo cũ của lịch đó
  const cancelledIds = new Set(
    (appts ?? []).filter((a) => a.status === "CANCELLED").map((a) => a.id),
  );
  const isLocked = (item: BellItem) =>
    item.appointment_status === "CANCELLED" ||
    (item.appointment_id !== null && cancelledIds.has(item.appointment_id));

  const unread = items.filter((i) => !i.is_read).length;
  const storeKey = user ? doctorBellKey(user.id) : "";

  const markLocal = (keys: string[]) => {
    markLocalRead(storeKey, keys);
    setReadVersion((v) => v + 1);
  };

  const openItem = (item: BellItem) => {
    if (!item.is_read) {
      if (item.serverId !== null) markRead.mutate(item.serverId);
      else markLocal([item.key]);
    }
    if (item.appointment_id && !isLocked(item)) {
      void navigate({
        to: "/bac-si/$appointmentId",
        params: { appointmentId: String(item.appointment_id) },
      });
    } else if (item.type === "LEAVE_REVIEWED") {
      // Kết quả duyệt nghỉ: mở tab Lịch làm việc
      void navigate({ to: "/bac-si", search: { tab: "schedule" } });
    }
  };

  const readAll = () => {
    markLocal(items.filter((i) => i.serverId === null && !i.is_read).map((i) => i.key));
    if (data?.unread) markAllRead.mutate();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={unread > 0 ? `Thông báo, ${unread} chưa đọc` : "Thông báo"}
          className="relative flex size-11 cursor-pointer items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <Bell className={`size-5 ${unread > 0 ? "dr-bell" : ""}`} />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-[70vh] w-96 overflow-y-auto">
        <div className="flex items-center justify-between gap-2 px-2 py-1">
          <DropdownMenuLabel className="p-0">Thông báo</DropdownMenuLabel>
          {unread > 0 && (
            <button
              type="button"
              onClick={readAll}
              className="min-h-11 rounded-lg px-2 text-xs font-semibold text-teal-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              Đánh dấu đã đọc
            </button>
          )}
        </div>
        <DropdownMenuSeparator />
        {items.length === 0 && (
          <p className="px-2 py-4 text-center text-sm text-slate-700">Chưa có thông báo nào.</p>
        )}
        {items.map((item) => (
          <DropdownMenuItem
            key={item.key}
            disabled={isLocked(item)}
            onSelect={() => openItem(item)}
            className={`flex ${isLocked(item) ? "cursor-not-allowed opacity-60" : "cursor-pointer"} flex-col items-start gap-1 whitespace-normal`}
          >
            <span
              className={`text-sm ${item.is_read ? "font-medium text-slate-800" : "font-semibold text-slate-950"}`}
            >
              {item.title}
            </span>
            {item.body && <span className="text-xs text-slate-700">{item.body}</span>}
            {isLocked(item) && (
              <span className="text-[11px] font-medium text-slate-600">
                Lịch đã hủy, không mở được hồ sơ
              </span>
            )}
            <span className="text-[11px] text-slate-500">{formatDateTimeVi(item.created_at)}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
