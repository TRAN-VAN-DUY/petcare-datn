import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CalendarClock, CheckCircle2 } from "lucide-react";
import { isBookingReturn } from "@/FE/lib/return-to";
import { cn } from "@/FE/lib/utils";

/**
 * Thanh "Quay lại đặt lịch" ở trang Tài khoản và Thú cưng khi khách đi từ form đặt lịch sang.
 * Form đặt lịch tự giữ thông tin đã điền, nên quay lại là đặt tiếp được ngay.
 * done = vừa lưu xong (thông tin cá nhân / thêm bé): đổi lời nhắn để mời quay lại.
 */
export function ReturnToBookingBar({
  returnTo,
  done,
  doneText,
  className,
}: {
  returnTo: string | undefined;
  done?: boolean;
  doneText?: string;
  className?: string;
}) {
  const navigate = useNavigate();
  if (!isBookingReturn(returnTo)) return null;
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col gap-3 rounded-2xl border p-4 transition-colors duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none sm:flex-row sm:items-center sm:gap-5",
        done ? "border-primary/40 bg-primary/10" : "border-border bg-card",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => void navigate({ href: returnTo })}
        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start sm:self-auto rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-200 ease-[cubic-bezier(.2,0,.2,1)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Quay lại đặt lịch
      </button>
      <p className="flex items-start gap-2.5 text-sm">
        {done ? (
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        ) : (
          <CalendarClock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        )}
        <span>
          <span className="block font-semibold">
            {done ? (doneText ?? "Đã lưu xong") : "Bạn đang đặt lịch dở"}
          </span>
          <span className="text-muted-foreground">
            {done
              ? "Quay lại để đặt lịch tiếp cho bé cưng."
              : "Thông tin bạn đã điền ở form đặt lịch vẫn được giữ nguyên."}
          </span>
        </span>
      </p>
    </div>
  );
}
