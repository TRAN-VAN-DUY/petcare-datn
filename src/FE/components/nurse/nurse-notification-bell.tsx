import { useMemo, useState } from "react";
import { Bell } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/FE/components/ui/dropdown-menu";
import { sortBell } from "@/FE/components/notification-bell";
import {
  useMarkAllStaffNotificationsReadMutation,
  useMarkStaffNotificationReadMutation,
  useNurseBellAppointments,
  useStaffNotifications,
} from "@/FE/hooks/queries/use-staff";
import { useAuth } from "@/FE/hooks/useAuth";
import {
  deriveNurseFeed,
  fromServer,
  markLocalRead,
  nurseBellKey,
  type BellItem,
} from "@/FE/lib/appointment-notifications";
import { formatDateTimeVi } from "@/FE/lib/staff-format";

/**
 * Chuông thông báo của y tá: lịch hẹn mới được đặt và lịch bị hủy với bất kỳ bác sĩ nào.
 * Thông báo hủy lịch do backend gửi (khách tự hủy, khách không đến) cộng với thông báo dựng từ
 * danh sách lịch hẹn (tự làm mới mỗi 30 giây). Trạng thái đã đọc của thông báo dựng lưu trên trình duyệt.
 */
export function NurseNotificationBell({
  onOpenAppointment,
}: {
  /** Bấm thông báo có lịch hẹn: mở tab Lịch hẹn khám bệnh và chi tiết lịch đó */
  onOpenAppointment?: ((appointmentId: number) => void) | undefined;
}) {
  const { user } = useAuth();
  const { data } = useNurseBellAppointments(!!user);
  const { data: inbox } = useStaffNotifications(!!user);
  const markServerRead = useMarkStaffNotificationReadMutation();
  const markServerAllRead = useMarkAllStaffNotificationsReadMutation();
  const [readVersion, setReadVersion] = useState(0);
  const items = useMemo(() => {
    if (!user) return [];
    const server = inbox?.items ?? [];
    const local = data ? deriveNurseFeed(user.id, data, server) : [];
    return sortBell([...server.map(fromServer), ...local]);
    // readVersion: tính lại sau khi đánh dấu đã đọc
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, data, inbox, readVersion]);
  const unread = items.filter((i) => !i.is_read).length;

  const markLocal = (keys: string[]) => {
    if (!user || !keys.length) return;
    markLocalRead(nurseBellKey(user.id), keys);
    setReadVersion((v) => v + 1);
  };

  const markItemRead = (item: BellItem) => {
    if (item.is_read) return;
    if (item.serverId !== null) markServerRead.mutate(item.serverId);
    else markLocal([item.key]);
  };

  const readAll = () => {
    markLocal(items.filter((i) => i.serverId === null && !i.is_read).map((i) => i.key));
    if (inbox?.unread) markServerAllRead.mutate();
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
            onSelect={() => {
              markItemRead(item);
              if (item.appointment_id) onOpenAppointment?.(item.appointment_id);
            }}
            className="flex cursor-pointer flex-col items-start gap-1 whitespace-normal"
          >
            <span
              className={`text-sm ${item.is_read ? "font-medium text-slate-800" : "font-semibold text-slate-950"}`}
            >
              {item.title}
            </span>
            {item.body && <span className="text-xs text-slate-700">{item.body}</span>}
            <span className="text-[11px] text-slate-500">{formatDateTimeVi(item.created_at)}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
