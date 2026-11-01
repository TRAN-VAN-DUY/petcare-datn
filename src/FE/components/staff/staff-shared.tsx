import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, QrCode } from "lucide-react";
import { http } from "@/FE/services/http-client";
import { errorMessage } from "@/FE/lib/errors";
import type {
  ApprovedLeave,
  AppointmentStatus,
  Doctor,
  PaymentQr,
  WorkDay,
} from "@/FE/types";
import { LEAVE_SESSION, formatVND, todayVN } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  AdminDialog,
  IconButton,
  LoadingBlock,
  type Tone,
} from "@/FE/components/admin/admin-ui";

export const APPT_TONE: Record<AppointmentStatus, Tone> = {
  BOOKED: "accent",
  CHECKED_IN: "accent",
  IN_PROGRESS: "warn",
  COMPLETED: "accent",
  CANCELLED: "danger",
};

export const WEEKDAY_NAME: Record<number, string> = {
  1: "Thứ 2",
  2: "Thứ 3",
  3: "Thứ 4",
  4: "Thứ 5",
  5: "Thứ 6",
  6: "Thứ 7",
  7: "Chủ nhật",
};

/* ---------- Ngày dạng YYYY-MM-DD, tính theo lịch (không phụ thuộc múi giờ máy) ---------- */

function toUTC(iso: string) {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDaysIso(iso: string, days: number) {
  const d = toUTC(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Thứ Hai của tuần chứa ngày iso */
export function mondayOf(iso: string) {
  const dow = toUTC(iso).getUTCDay() || 7;
  return addDaysIso(iso, 1 - dow);
}

export const thisMonday = () => mondayOf(todayVN());

/** "2026-10-26" → "26/10" */
export const shortDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
/** "2026-10-26" → "26/10/2026" */
export const fullDate = (iso: string) => `${shortDate(iso)}/${iso.slice(0, 4)}`;

export function useDoctorList() {
  return useQuery({
    queryKey: ["api", "doctors"],
    queryFn: () => http.get<Doctor[]>("/doctors"),
    staleTime: 5 * 60_000,
  });
}

/* ---------- Chọn tuần ---------- */

export function WeekPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <IconButton
        icon={ChevronLeft}
        label="Tuần trước"
        onClick={() => onChange(addDaysIso(value, -7))}
      />
      <span className="min-w-36 text-center font-semibold tabular-nums">
        {shortDate(value)} – {fullDate(addDaysIso(value, 6))}
      </span>
      <IconButton
        icon={ChevronRight}
        label="Tuần sau"
        onClick={() => onChange(addDaysIso(value, 7))}
      />
      {value !== thisMonday() && (
        <AdminButton variant="ghost" onClick={() => onChange(thisMonday())}>
          Tuần này
        </AdminButton>
      )}
    </div>
  );
}

/* ---------- Lưới lịch làm việc theo tuần ---------- */

export type WeekRow = {
  key: string | number;
  name?: string;
  schedule: WorkDay[];
  approvedLeaves: ApprovedLeave[];
};

export function WeekGrid({ weekStart, rows }: { weekStart: string; rows: WeekRow[] }) {
  const days = [1, 2, 3, 4, 5, 6, 7].map((wd) => ({ wd, date: addDaysIso(weekStart, wd - 1) }));
  const today = todayVN();
  const showName = rows.some((r) => r.name);

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[840px] border-collapse text-sm">
        <thead>
          <tr>
            {showName && (
              <th className="admin-label sticky left-0 z-10 w-44 border-b border-r border-border bg-card px-4 py-2 text-left text-muted-foreground">
                Bác sĩ
              </th>
            )}
            {days.map((d) => (
              <th
                key={d.wd}
                className={cn(
                  "border-b border-border px-2 py-2 text-left font-semibold",
                  d.date === today && "bg-accent text-primary",
                )}
              >
                <span className="admin-label block">{WEEKDAY_NAME[d.wd]}</span>
                <span className="tabular-nums">{shortDate(d.date)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              {showName && (
                <th
                  scope="row"
                  className="sticky left-0 z-10 border-b border-r border-border bg-card px-4 py-2 text-left align-top font-semibold"
                >
                  {row.name}
                </th>
              )}
              {days.map((d) => {
                const work = row.schedule.find((s) => s.weekday === d.wd);
                const leaves = row.approvedLeaves.filter(
                  (l) => l.leave_date.slice(0, 10) === d.date,
                );
                return (
                  <td
                    key={d.wd}
                    className={cn(
                      "h-20 border-b border-border p-2 align-top",
                      !work && "bg-secondary/60",
                    )}
                  >
                    {work ? (
                      <span className="tabular-nums">
                        {work.start_time.slice(0, 5)} – {work.end_time.slice(0, 5)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Nghỉ</span>
                    )}
                    {leaves.map((l) => (
                      <p
                        key={l.session}
                        className="mt-2 rounded-lg bg-warning/10 px-2 py-1 text-xs font-semibold text-warning"
                      >
                        Nghỉ {LEAVE_SESSION[l.session]?.toLowerCase()}
                      </p>
                    ))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Mã QR thanh toán ---------- */

export function QrDialog({
  appointmentId,
  path,
  onClose,
}: {
  appointmentId: number;
  /** Đường dẫn tạo QR, ví dụ /staff/appointments/12/payment-qr */
  path: string;
  onClose: () => void;
}) {
  const [qr, setQr] = useState<PaymentQr | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    http
      .post<PaymentQr>(path)
      .then((data) => !cancelled && setQr(data))
      .catch((e) => !cancelled && setError(errorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [path]);

  return (
    <AdminDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Mã QR thu tiền tại quầy"
      description={`Lịch hẹn #${appointmentId}`}
    >
      {isLoading ? (
        <LoadingBlock label="Đang tạo mã QR…" />
      ) : error ? (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {error}
        </p>
      ) : qr ? (
        <div className="flex flex-col items-center gap-4 text-center">
          <img
            src={qr.qrImageUrl}
            alt={`Mã QR chuyển khoản ${formatVND(qr.amount)} cho lịch hẹn #${appointmentId}`}
            width={256}
            height={256}
            loading="lazy"
            className="size-64 rounded-xl border border-border bg-white p-2"
          />
          <p className="font-display text-2xl font-bold tabular-nums">{formatVND(qr.amount)}</p>
          {qr.bank && (
            <dl className="w-full text-left text-sm">
              <div className="flex justify-between gap-4 border-b border-border py-2">
                <dt className="text-muted-foreground">Ngân hàng</dt>
                <dd className="font-semibold">{qr.bank.name}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-border py-2">
                <dt className="text-muted-foreground">Số tài khoản</dt>
                <dd className="font-semibold tabular-nums">{qr.bank.accountNumber}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-border py-2">
                <dt className="text-muted-foreground">Chủ tài khoản</dt>
                <dd className="font-semibold">{qr.bank.accountName}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2">
                <dt className="text-muted-foreground">Nội dung</dt>
                <dd className="font-mono font-semibold">{qr.bank.content}</dd>
              </div>
            </dl>
          )}
          <p className="text-sm text-muted-foreground">
            Tiền vào đúng nội dung thì hệ thống tự đánh dấu đã thanh toán. Khách trả tiền mặt hoặc
            chuyển sai nội dung thì bạn bấm “Xác nhận đã nhận tiền”.
          </p>
        </div>
      ) : (
        <div className="flex justify-center py-8 text-muted-foreground">
          <QrCode className="size-8" aria-hidden />
        </div>
      )}
    </AdminDialog>
  );
}
