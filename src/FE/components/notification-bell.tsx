import { Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  CalendarCheck,
  CalendarClock,
  CalendarOff,
  CalendarX,
  Star,
  Stethoscope,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/FE/components/ui/popover";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { http } from "@/FE/services/http-client";
import type { Appointment, Notification } from "@/FE/types";
import { formatApiDateTime, parseApiDate } from "@/FE/lib/format";
import {
  customerBellKey,
  deriveFromAppointments,
  fromServer,
  markLocalRead,
  type BellItem,
} from "@/FE/lib/appointment-notifications";
import { cn } from "@/FE/lib/utils";

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

type NotificationList = { items: Notification[]; unread: number };

// Biểu tượng theo loại thông báo (backend/src/services/notificationService.js và thông báo dựng tại trình duyệt)
const TYPE_ICON: Record<string, LucideIcon> = {
  APPOINTMENT_BOOKED: CalendarCheck,
  APPOINTMENT_CHANGED: CalendarClock,
  APPOINTMENT_CANCELLED: CalendarX,
  APPOINTMENT_COMPLETED: Stethoscope,
  PAYMENT_SUCCEEDED: Wallet,
  REVIEW_REQUEST: Star,
  LEAVE_REQUESTED: CalendarOff,
};

// Bác sĩ khám xong hay y tá xác nhận thanh toán ở máy khác: hỏi lại mỗi 20 giây và khi quay lại tab
export const BELL_POLL = { refetchInterval: 20_000, refetchOnWindowFocus: true } as const;

/** Sắp mới nhất lên đầu, giữ 30 mục */
export const sortBell = (items: BellItem[]) =>
  items
    .sort((a, b) => parseApiDate(b.created_at).getTime() - parseApiDate(a.created_at).getTime())
    .slice(0, 30);

/**
 * Nút chuông và danh sách thông báo dùng chung cho trang khách và trang quản trị.
 * Nơi gọi lo việc lấy dữ liệu, đánh dấu đã đọc và mở thông báo.
 */
export function BellPopover({
  items,
  isLoading,
  isError,
  emptyHint,
  onOpenItem,
  onReadAll,
  footer,
}: {
  items: BellItem[];
  isLoading: boolean;
  isError: boolean;
  emptyHint: string;
  onOpenItem: (item: BellItem) => void;
  onReadAll: () => void;
  footer?: ReactNode;
}) {
  const unread = items.filter((i) => !i.is_read).length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative size-11"
          aria-label={unread ? `Thông báo, ${unread} chưa đọc` : "Thông báo"}
        >
          <Bell className="size-5" />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-[18px] text-white ring-2 ring-background">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between gap-2 border-b border-border py-2 pl-4 pr-2">
          <p className="font-display text-base font-bold tracking-[-0.02em]">Thông báo</p>
          {unread > 0 && (
            <button
              type="button"
              onClick={onReadAll}
              className={`min-h-11 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 ${focusRing} ${quick}`}
            >
              Đánh dấu đã đọc ({unread})
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-2 p-4" aria-busy="true">
            <div className="h-14 animate-pulse rounded-xl bg-surface-2 motion-reduce:animate-none" />
            <div className="h-14 animate-pulse rounded-xl bg-surface-2 motion-reduce:animate-none" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-8 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Bell className="size-5" />
            </span>
            <p className="mt-4 text-sm font-semibold">
              {isError ? "Chưa tải được thông báo" : "Chưa có thông báo nào"}
            </p>
            <p className="mt-2 text-xs leading-[1.6] text-muted-foreground">{emptyHint}</p>
          </div>
        ) : (
          <ul className="max-h-96 divide-y divide-border overflow-y-auto">
            {items.map((item) => {
              const Icon = TYPE_ICON[item.type] ?? CalendarCheck;
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => onOpenItem(item)}
                    className={cn(
                      `flex w-full gap-4 px-4 py-2 text-left transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${quick}`,
                      !item.is_read && "bg-primary/[0.06]",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1 flex size-9 shrink-0 items-center justify-center rounded-full",
                        item.type === "APPOINTMENT_CANCELLED"
                          ? "bg-destructive/10 text-destructive"
                          : item.type === "LEAVE_REQUESTED"
                            ? "bg-warning/15 text-warning"
                            : "bg-primary/12 text-primary",
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="flex items-center gap-2 font-semibold">
                        {item.title}
                        {!item.is_read && (
                          <span
                            className="size-2 shrink-0 rounded-full bg-destructive"
                            aria-label="Chưa đọc"
                          />
                        )}
                      </span>
                      {item.body && (
                        <span className="mt-1 block text-[13px] leading-[1.5] text-muted-foreground">
                          {item.body}
                        </span>
                      )}
                      <span className="mt-1 block text-xs text-muted-foreground/80">
                        {formatApiDateTime(item.created_at)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {footer && <div className="border-t border-border p-2">{footer}</div>}
      </PopoverContent>
    </Popover>
  );
}

/**
 * Chuông thông báo trên header (tài khoản khách, admin đang xem trang khách).
 * GET /me/notifications trả 20 thông báo mới nhất. Backend còn đẩy thông báo mới qua Socket.IO;
 * ở đây chưa dùng thư viện socket nên hỏi lại định kỳ. Cộng thêm thông báo dựng từ lịch hẹn.
 */
export function NotificationBell() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const isCustomer = canUseCustomerPages(user);
  const queryKey = ["notifications", user?.id];

  const { data, isLoading, isError } = useQuery({
    ...BELL_POLL,
    enabled: isCustomer,
    queryKey,
    queryFn: () => http.get<NotificationList>("/me/notifications"),
  });
  // Lịch hẹn của khách để dựng thông báo backend chưa gửi (đặt lịch, thanh toán, hủy, khám xong)
  const { data: appts } = useQuery({
    ...BELL_POLL,
    enabled: isCustomer,
    queryKey: ["my-appointments", user?.id, "bell"],
    queryFn: () => http.get<Appointment[]>("/me/appointments"),
  });
  const [readVersion, setReadVersion] = useState(0);

  const items = useMemo(() => {
    if (!user || !data) return [];
    const local = appts ? deriveFromAppointments(user.id, appts, data.items) : [];
    return sortBell([...data.items.map(fromServer), ...local]);
    // readVersion: tính lại sau khi đánh dấu đã đọc thông báo dựng tại trình duyệt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, data, appts, readVersion]);

  if (!isCustomer || !user) return null;
  const storeKey = customerBellKey(user.id);
  const refresh = () => void queryClient.invalidateQueries({ queryKey });

  const readAll = async () => {
    markLocalRead(
      storeKey,
      items.filter((i) => i.serverId === null).map((i) => i.key),
    );
    setReadVersion((v) => v + 1);
    if (!data?.unread) return;
    try {
      await http.put("/me/notifications/read-all");
      refresh();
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
          await http.put(`/me/notifications/${item.serverId}/read`);
          refresh();
        } catch {
          // không chặn việc mở thông báo
        }
      }
    }
    if (item.appointment_id) void navigate({ to: "/lich-hen" });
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
