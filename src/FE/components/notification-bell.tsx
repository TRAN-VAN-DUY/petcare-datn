import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CalendarCheck } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/FE/components/ui/popover";
import { useAuth } from "@/FE/hooks/useAuth";
import { formatDateTime } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import { supabase } from "@/integrations/supabase/client";

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";

/**
 * Chuông thông báo trên header (chỉ hiện khi đã đăng nhập).
 * Đọc bảng notifications: thông báo đặt lịch / thanh toán thành công do hàm book_appointment
 * và confirm_demo_payment tạo ra. Số đỏ trên chuông là số thông báo chưa đọc; mở chuông thì đánh dấu đã đọc.
 */
export function NotificationBell() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ["notifications", user?.id];

  const { data: items = [], isLoading, isError } = useQuery({
    queryKey,
    enabled: !!user,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("id,title,body,read_at,created_at")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
  });

  if (!user) return null;
  const unread = items.filter((item) => !item.read_at).length;

  // Mở chuông: đánh dấu tất cả là đã đọc (vẫn tô nền các thông báo mới trong lần mở này)
  const onOpenChange = async (open: boolean) => {
    if (!open || unread === 0) return;
    const { error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .is("read_at", null);
    if (!error) {
      window.setTimeout(() => void queryClient.invalidateQueries({ queryKey }), 4000);
    }
  };

  return (
    <Popover onOpenChange={(open) => void onOpenChange(open)}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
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
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="font-display text-base font-bold tracking-[-0.01em]">Thông báo</p>
          {unread > 0 && <span className="text-xs text-muted-foreground">{unread} chưa đọc</span>}
        </div>

        {isLoading ? (
          <div className="space-y-2 p-4" aria-busy="true">
            <div className="h-14 animate-pulse rounded-xl bg-surface-2" />
            <div className="h-14 animate-pulse rounded-xl bg-surface-2" />
          </div>
        ) : items.length === 0 || isError ? (
          <div className="flex flex-col items-center px-6 py-8 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Bell className="size-5" />
            </span>
            <p className="mt-3 text-sm font-semibold">Chưa có thông báo nào</p>
            <p className="mt-1 text-xs leading-[1.6] text-muted-foreground">
              Đặt lịch hoặc thanh toán xong, thông báo sẽ hiện ở đây.
            </p>
          </div>
        ) : (
          <ul className="max-h-96 divide-y divide-border overflow-y-auto">
            {items.map((item) => (
              <li
                key={item.id}
                className={cn(`flex gap-3 px-4 py-3 transition-colors ${quick}`, !item.read_at && "bg-primary/[0.06]")}
              >
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                  <CalendarCheck className="size-4" />
                </span>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="flex items-center gap-2 font-semibold">
                    {item.title}
                    {!item.read_at && <span className="size-2 shrink-0 rounded-full bg-destructive" aria-label="Chưa đọc" />}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-[1.5] text-muted-foreground">{item.body}</p>
                  <p className="mt-1 text-xs text-muted-foreground/80">{formatDateTime(item.created_at)}</p>
                </div>
              </li>
            ))}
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
