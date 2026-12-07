import type { ReactNode } from "react";
import { AlertCircle, Clock, type LucideIcon } from "lucide-react";
import { cn } from "@/FE/lib/utils";

// Mảnh giao diện nhỏ dùng chung trong các khối của trang Đặt lịch

// Token "quick": 200ms cubic-bezier(.2,0,.2,1)
export const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Viền đỏ cho ô bắt buộc chưa điền (sau khi bấm Xác nhận) */
export const invalidRing = "border-destructive ring-2 ring-destructive/20";

/** Lời nhắc dưới ô bắt buộc chưa điền; id dùng cho aria-describedby của ô */
export function FieldError({ id, message }: { id: string; message?: string | undefined }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="flex items-center gap-1.5 text-xs font-medium text-destructive"
    >
      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

export function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value?: string | null | undefined;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className={cn("break-words font-medium", !value && "text-muted-foreground")}>
          {value || "Chưa cập nhật"}
        </dd>
      </div>
    </div>
  );
}

export function SummaryRow({ label, value }: { label: string; value?: string | undefined }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("break-words text-right font-medium", !value && "text-muted-foreground")}>
        {value || "—"}
      </dd>
    </div>
  );
}

export function Hint({ children, warn }: { children: ReactNode; warn?: boolean }) {
  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-xl p-3 text-sm",
        warn ? "bg-warning/10 text-warning" : "bg-surface-2/60 text-muted-foreground",
      )}
    >
      {warn ? (
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      ) : (
        <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      )}
      {children}
    </p>
  );
}
