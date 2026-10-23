import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CalendarCheck, Star } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/FE/components/ui/popover";
import { useAuth } from "@/FE/hooks/useAuth";
import { api } from "@/FE/lib/api";
import type { Notification } from "@/FE/lib/api-types";
import { formatApiDateTime } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";

type NotificationList = { items: Notification[]; unread: number };

/**
 * Chuông thông báo trên header (chỉ hiện với tài khoản khách).
 * GET /me/notifications trả 20 thông báo mới nhất và số chưa đọc. Backend còn đẩy thông báo mới
 * qua Socket.IO; ở đây chưa dùng thư viện socket nên hỏi lại mỗi 60 giây.
 */
export function NotificationBell() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const isCustomer = user?.role === "CUSTOMER";
  const queryKey = ["notifications", user?.id];

  const { data, isLoading, isError } = useQuery({
    queryKey,
    enabled: isCustomer,
    refetchInterval: 60_000,
    queryFn: () => api.get<NotificationList>("/me/notifications"),
  });

  if (!isCustomer) return null;
  const items = data?.items ?? [];
  const unread = data?.unread ?? 0;

  const refresh = () => void queryClient.invalidateQueries({ queryKey });

  const readAll = async () => {
    try {
      await api.put("/me/notifications/read-all");
      refresh();
    } catch {
      // thử lại ở lần mở sau
    }
  };

  const openItem = async (item: Notification) => {
    if (!item.is_read) {
      try {
        await api.put(`/me/notifications/${item.id}/read`);
        refresh();
      } catch {
        // không chặn việc mở thông báo
      }
    }
    if (item.appointment_id) void navigate({ to: "/ho-so-kham" });
  };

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
      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between gap-2 border-b border-border py-2 pl-4 pr-2">
          <p className="font-display text-base font-bold tracking-[-0.02em]">Thông báo</p>
          {unread > 0 && (
            <button
              type="button"
              onClick={() => void readAll()}
              className={`min-h-11 rounded-lg px-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${quick}`}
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
        ) : items.length === 0 || isError ? (
          <div className="flex flex-col items-center px-6 py-8 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Bell className="size-5" />
            </span>
            <p className="mt-4 text-sm font-semibold">
              {isError ? "Chưa tải được thông báo" : "Chưa có thông báo nào"}
            </p>
            <p className="mt-2 text-xs leading-[1.6] text-muted-foreground">
              Đặt lịch, thanh toán hoặc khám xong, thông báo sẽ hiện ở đây.
            </p>
          </div>
        ) : (
          <ul className="max-h-96 divide-y divide-border overflow-y-auto">
            {items.map((item) => {
              const Icon = item.type.toLowerCase().includes("review") ? Star : CalendarCheck;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => void openItem(item)}
                    className={cn(
                      `flex w-full gap-4 px-4 py-2 text-left transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${quick}`,
                      !item.is_read && "bg-primary/[0.06]",
                    )}
                  >
                    <span className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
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

        <div className="border-t border-border p-2">
          <Link
            to="/ho-so-kham"
            className="flex min-h-11 items-center justify-center rounded-lg text-sm font-semibold text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Xem lịch hẹn của tôi
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
