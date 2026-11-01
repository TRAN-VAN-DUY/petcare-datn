import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { http } from "@/FE/services/http-client";
import { type Notification } from "@/FE/types";
import { formatDateTimeVi } from "@/FE/lib/staff-format";

type NotificationList = { items: Notification[]; unread: number };

// Chuông thông báo của bác sĩ: lịch hẹn mới được đặt với bác sĩ. Tự làm mới mỗi 30 giây.
export function DoctorNotificationBell() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data } = useQuery({
    queryKey: ["doctor-notifications"],
    queryFn: () => http.get<NotificationList>("/doctor/notifications"),
    refetchInterval: 30_000,
  });

  const items = data?.items ?? [];
  const unread = data?.unread ?? 0;

  const markRead = useMutation({
    mutationFn: (id: number) => http.put(`/doctor/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["doctor-notifications"] }),
  });

  const markAllRead = useMutation({
    mutationFn: () => http.put("/doctor/notifications/read-all"),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["doctor-notifications"] }),
  });

  const openItem = (item: Notification) => {
    if (!item.is_read) markRead.mutate(item.id);
    if (item.appointment_id) {
      void navigate({
        to: "/bac-si/$appointmentId",
        params: { appointmentId: String(item.appointment_id) },
      });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={unread > 0 ? `Thông báo, ${unread} chưa đọc` : "Thông báo"}
          className="relative flex size-11 cursor-pointer items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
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
              onClick={() => markAllRead.mutate()}
              className="min-h-11 px-2 text-xs font-semibold text-teal-800 hover:underline"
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
            key={item.id}
            onSelect={() => openItem(item)}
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
