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
import { useNurseBellAppointments } from "@/FE/hooks/queries/use-staff";
import { useAuth } from "@/FE/hooks/useAuth";
import { deriveNurseFeed, markLocalRead, nurseBellKey } from "@/FE/lib/appointment-notifications";
import { formatDateTimeVi } from "@/FE/lib/staff-format";

/**
 * Chuông thông báo của y tá: lịch hẹn mới được đặt và lịch bị hủy với bất kỳ bác sĩ nào.
 * Dựng từ danh sách lịch hẹn (tự làm mới mỗi 30 giây); trạng thái đã đọc lưu trên trình duyệt.
 */
export function NurseNotificationBell() {
  const { user } = useAuth();
  const { data } = useNurseBellAppointments(!!user);
  const [readVersion, setReadVersion] = useState(0);
  const items = useMemo(
    () =>
      user && data
        ? deriveNurseFeed(user.id, data)
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
            .slice(0, 30)
        : [],
    // readVersion: tính lại sau khi đánh dấu đã đọc
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, data, readVersion],
  );
  const unread = items.filter((i) => !i.is_read).length;

  const markRead = (keys: string[]) => {
    if (!user || !keys.length) return;
    markLocalRead(nurseBellKey(user.id), keys);
    setReadVersion((v) => v + 1);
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
              onClick={() => markRead(items.filter((i) => !i.is_read).map((i) => i.key))}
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
              if (!item.is_read) markRead([item.key]);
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
