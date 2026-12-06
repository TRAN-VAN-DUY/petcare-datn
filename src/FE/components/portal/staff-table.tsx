import { ChevronDown, FileText, LogIn, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import {
  APPOINTMENT_TONE,
  AdminButton,
  PAYMENT_TONE,
  StatusPill,
  fieldClass,
} from "@/FE/components/admin/admin-ui";
import { WeekPicker, type WeekProps } from "@/FE/components/admin/timetable";
import { APPOINTMENT_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/FE/lib/staff-format";
import { cn } from "@/FE/lib/utils";
import type { AppointmentRow } from "@/FE/types";
import type { AppointmentActions } from "@/FE/components/nurse/appointment-card";
import { presetOf, rangeOf, type RangePreset } from "@/FE/components/nurse/nurse-format";

// Phần dùng chung cho các bảng của cổng y tá và cổng bác sĩ (lịch hẹn, thanh toán, hồ sơ bệnh án), cùng kiểu bảng trang admin.

/** Ô chọn thả xuống có mũi tên riêng (ẩn mũi tên mặc định của trình duyệt) */
export function NurseSelect({
  id,
  label,
  value,
  onChange,
  children,
  className,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(fieldClass, "cursor-pointer appearance-none truncate pr-11 font-medium")}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
    </div>
  );
}

/** Chọn tuần (WeekPicker của admin) với mũi tên riêng, giãn hết chỗ trống trong thanh lọc */
export function WeekSelect({ monday, setMonday, className }: WeekProps & { className?: string }) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <WeekPicker
        monday={monday}
        setMonday={setMonday}
        className="w-full cursor-pointer appearance-none truncate pr-11 font-medium sm:w-full"
      />
      <ChevronDown
        className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
    </div>
  );
}

const PRESET_LABEL: Record<RangePreset | "custom", string> = {
  today: "Hôm nay",
  week: "Tuần này",
  month: "Tháng này",
  all: "Mọi thời gian",
  custom: "Tự chọn ngày",
};

/** Bộ lọc thời gian: chọn nhanh (hôm nay, tuần này, tháng này…) hoặc tự nhập từ ngày – đến ngày */
export function DateRangeFilter({
  idPrefix,
  from,
  to,
  onChange,
}: {
  idPrefix: string;
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
}) {
  const preset = presetOf(from, to);
  return (
    <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
      <NurseSelect
        id={`${idPrefix}-preset`}
        label="Khoảng thời gian"
        value={preset}
        onChange={(v) => v !== "custom" && onChange(rangeOf(v as RangePreset))}
        className="sm:w-44"
      >
        {(Object.keys(PRESET_LABEL) as (RangePreset | "custom")[]).map((p) => (
          <option key={p} value={p} disabled={p === "custom"}>
            {PRESET_LABEL[p]}
          </option>
        ))}
      </NurseSelect>
      <div className="flex min-w-0 items-center gap-2">
        <label htmlFor={`${idPrefix}-from`} className="sr-only">
          Từ ngày
        </label>
        <input
          id={`${idPrefix}-from`}
          type="date"
          value={from}
          max={to || undefined}
          onChange={(e) => onChange({ from: e.target.value, to })}
          className={cn(fieldClass, "min-w-0 flex-1 tabular-nums sm:w-40 sm:flex-none")}
        />
        <span className="text-muted-foreground" aria-hidden>
          –
        </span>
        <label htmlFor={`${idPrefix}-to`} className="sr-only">
          Đến ngày
        </label>
        <input
          id={`${idPrefix}-to`}
          type="date"
          value={to}
          min={from || undefined}
          onChange={(e) => onChange({ from, to: e.target.value })}
          className={cn(fieldClass, "min-w-0 flex-1 tabular-nums sm:w-40 sm:flex-none")}
        />
      </div>
    </div>
  );
}

/** Bộ lọc bác sĩ */
export function DoctorFilter({
  id,
  value,
  onChange,
  doctors,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  doctors: { id: number; name: string }[];
}) {
  return (
    <NurseSelect
      id={id}
      label="Lọc theo bác sĩ"
      value={value}
      onChange={onChange}
      className="sm:w-56"
    >
      <option value="all">Tất cả bác sĩ</option>
      {doctors.map((d) => (
        <option key={d.id} value={d.id}>
          BS. {d.name}
        </option>
      ))}
    </NurseSelect>
  );
}

/** "08:30" và "Thứ 4, 05/11/2026" cho cột thời gian */
const WEEKDAY = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
export function TimeCell({ value }: { value: string }) {
  const [y = "", m = "", d = ""] = value.slice(0, 10).split("-");
  const day = new Date(Number(y), Number(m) - 1, Number(d)).getDay();
  return (
    <>
      <span className="block font-semibold tabular-nums">{value.slice(11, 16)}</span>
      <span className="block whitespace-nowrap text-xs tabular-nums text-muted-foreground">
        {WEEKDAY[day]}, {d}/{m}/{y}
      </span>
    </>
  );
}

/** Tên bé kèm loài */
export function PetCell({ item }: { item: AppointmentRow }) {
  return (
    <>
      <span className="block whitespace-nowrap font-semibold">{item.pet_name}</span>
      <span className="block text-xs text-muted-foreground">
        {[item.pet_species, item.pet_breed].filter(Boolean).join(" · ") || "—"}
      </span>
    </>
  );
}

/** Chủ nuôi kèm số điện thoại */
export function OwnerCell({ item }: { item: AppointmentRow }) {
  return (
    <>
      <span className="block whitespace-nowrap">{item.customer_name}</span>
      {item.customer_phone && (
        <span className="block text-xs tabular-nums text-muted-foreground">
          {item.customer_phone}
        </span>
      )}
    </>
  );
}

export function AppointmentStatusPill({ item }: { item: AppointmentRow }) {
  return (
    <StatusPill tone={APPOINTMENT_TONE[item.status] ?? "neutral"}>
      {APPOINTMENT_STATUS_LABEL[item.status]}
    </StatusPill>
  );
}

export function PaymentStatusPill({ item }: { item: AppointmentRow }) {
  if (item.status === "CANCELLED") return <span className="text-muted-foreground">—</span>;
  return (
    <StatusPill tone={PAYMENT_TONE[item.payment_status] ?? "neutral"}>
      {PAYMENT_STATUS_LABEL[item.payment_status]}
    </StatusPill>
  );
}

/** Nút trên một hàng: check-in, thanh toán (khi còn làm được), mở hồ sơ */
export function RowActions({
  item,
  actions,
  onOpen,
  showCheckIn = true,
  showPayment = false,
}: {
  item: AppointmentRow;
  actions: AppointmentActions;
  onOpen: () => void;
  showCheckIn?: boolean;
  /** Thu tiền ngay trên dòng: mặc định tắt, y tá thu tiền trong trang hồ sơ */
  showPayment?: boolean;
}) {
  const canCheckIn = showCheckIn && item.status === "BOOKED";
  const canPay = showPayment && item.payment_status === "UNPAID" && item.status !== "CANCELLED";
  const busy = actions.checkingInId === item.id;
  return (
    <div className="flex justify-end gap-2 whitespace-nowrap">
      {canCheckIn && (
        <AdminButton
          variant="secondary"
          icon={LogIn}
          disabled={busy || item.payment_status !== "PAID"}
          title={item.payment_status !== "PAID" ? "Cần thanh toán trước khi check-in" : undefined}
          onClick={() => actions.onCheckIn(item)}
        >
          {busy ? "Đang check-in…" : "Check-in"}
        </AdminButton>
      )}
      {canPay && (
        <AdminButton variant="secondary" icon={Wallet} onClick={() => actions.onPayment(item)}>
          Thu tiền
        </AdminButton>
      )}
      <AdminButton variant="secondary" icon={FileText} onClick={onOpen}>
        Hồ sơ
      </AdminButton>
    </div>
  );
}
