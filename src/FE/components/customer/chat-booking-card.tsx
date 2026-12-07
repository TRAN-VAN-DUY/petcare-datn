import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  CalendarCheck,
  CalendarDays,
  Check,
  Clock3,
  CreditCard,
  ExternalLink,
  Loader2,
  PawPrint,
  Pencil,
  Search,
  Stethoscope,
  Store,
  Wallet,
} from "lucide-react";
import type { ChatBookingAction, ChatCard } from "@/FE/types";
import { CLINIC_CLOSED_NOTE } from "@/FE/lib/date";
import { formatVND } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";
// Token "instant" 120ms cho phản hồi khi bấm, "quick" 200ms khi rê vào
const instant = "duration-[120ms] ease-[cubic-bezier(.2,0,.4,1)] motion-reduce:transition-none";
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const label = "text-[11.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground";
// Ô chọn dạng nút (bé, bác sĩ, giờ, ngày…)
const choice = cn(
  "flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border border-border bg-background px-2 text-left text-sm transition-[border-color,background-color,transform] hover:border-primary/60 hover:bg-primary/5 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:active:scale-100",
  instant,
  focusRing,
);
const primaryBtn = cn(
  "inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] hover:bg-primary/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:active:scale-100",
  instant,
  focusRing,
);
const ghostBtn = cn(
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50",
  quick,
  focusRing,
);
const field = cn(
  "min-h-11 w-full rounded-xl border border-input bg-background px-4 text-[15px] placeholder:text-muted-foreground transition-colors",
  quick,
  "focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/30",
);

const WEEKDAY = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
const dateOf = (key: string) => {
  const [y = 1970, m = 1, d = 1] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const keyOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** "Thứ 3, 17/11" */
const shortDate = (key: string) => {
  const d = dateOf(key);
  return `${WEEKDAY[d.getDay()]}, ${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
};
/** Backend đánh số thứ: 1 = thứ Hai … 7 = Chủ nhật */
const isoWeekday = (d: Date) => (d.getDay() === 0 ? 7 : d.getDay());

/** Các loại thẻ có nút bấm (bước đang đặt dở) */
export const ACTIVE_CARD_TYPES = new Set<ChatCard["type"]>([
  "pick_services",
  "pick_pet",
  "pick_date",
  "pick_slot",
  "pick_doctor",
  "pick_payment",
  "need_contact",
  "summary",
  "payment_qr",
]);

/** Tên ngắn của từng bước, hiện khi thẻ đã qua (thu gọn) */
const STEP_TITLE: Record<ChatCard["type"], string> = {
  pick_services: "Chọn dịch vụ",
  pick_pet: "Chọn bé cưng",
  pick_date: "Chọn ngày khám",
  pick_slot: "Chọn giờ khám",
  pick_doctor: "Chọn bác sĩ",
  pick_payment: "Chọn cách thanh toán",
  need_contact: "Thông tin liên hệ",
  summary: "Xác nhận lịch hẹn",
  payment_qr: "Thanh toán QR",
  booked: "Đặt lịch thành công",
  no_pet: "Chưa có bé cưng",
  booking_cancelled: "Đã hủy đặt lịch",
};

type Props = {
  card: ChatCard;
  /** Thẻ của bước hiện tại thì bấm được; thẻ cũ thu gọn */
  active: boolean;
  busy: boolean;
  onAction: (body: ChatBookingAction) => void;
};

/** Khung chung của mọi thẻ: viền, tiêu đề nhỏ, nội dung */
function Shell({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="mt-2 w-full rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-[0_12px_32px_-24px_rgb(0_0_0/0.45)]">
      <p className={cn("mb-2 flex items-center gap-2", label)}>
        <span className="text-primary" aria-hidden>
          {icon}
        </span>
        {title}
      </p>
      {children}
    </div>
  );
}

/** Thẻ đặt lịch trong khung chat. Mọi giá trị khách chọn đều được backend kiểm tra lại. */
export function ChatBookingCard({ card, active, busy, onAction }: Props) {
  // Thẻ của bước đã qua: chỉ hiện một dòng tóm tắt, không bấm được nữa
  if (!active && ACTIVE_CARD_TYPES.has(card.type)) {
    return (
      <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-background/70 px-3 py-1 text-xs text-muted-foreground">
        <Check className="size-3.5 text-primary" aria-hidden />
        {STEP_TITLE[card.type]}
      </p>
    );
  }

  switch (card.type) {
    case "pick_services":
      return <PickServices card={card} busy={busy} onAction={onAction} />;
    case "pick_pet":
      return (
        <Shell icon={<PawPrint className="size-4" />} title="Chọn bé cưng">
          <div className="grid gap-2">
            {card.pets.map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={busy}
                onClick={() => onAction({ action: "pick_pet", petId: p.id })}
                className={choice}
              >
                <Avatar url={p.avatarUrl} name={p.name} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{p.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {[p.species, p.breed].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </Shell>
      );
    case "pick_date":
      return <PickDate card={card} busy={busy} onAction={onAction} />;
    case "pick_slot":
      return (
        <Shell icon={<Clock3 className="size-4" />} title={`Giờ trống · ${shortDate(card.date)}`}>
          {card.slots.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Ngày này đã kín giờ, bạn chọn ngày khác nhé.
            </p>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {card.slots.map((s) => {
                const suggested = card.suggested.includes(s.time);
                return (
                  <button
                    key={s.time}
                    type="button"
                    disabled={busy}
                    onClick={() => onAction({ action: "pick_slot", startTime: s.time })}
                    aria-label={`${s.time}, ${s.doctorCount} bác sĩ trống${suggested ? ", gần giờ bạn muốn" : ""}`}
                    className={cn(
                      choice,
                      "justify-center px-0 font-semibold tabular-nums",
                      suggested && "border-primary bg-primary/10 text-primary",
                    )}
                  >
                    {s.time}
                  </button>
                );
              })}
            </div>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            Dịch vụ kéo dài {card.totalDuration} phút.
            {card.suggested.length > 0 && " Giờ tô màu là giờ gần giờ bạn muốn nhất."}
          </p>
          <EditRow busy={busy} onAction={onAction} field="date" text="Đổi ngày" />
        </Shell>
      );
    case "pick_doctor":
      return (
        <Shell
          icon={<Stethoscope className="size-4" />}
          title={`Bác sĩ trống · ${card.startTime} ${shortDate(card.date)}`}
        >
          <div className="grid gap-2">
            {card.doctors.map((d) => (
              <button
                key={d.id}
                type="button"
                disabled={busy}
                onClick={() => onAction({ action: "pick_doctor", doctorId: d.id })}
                className={choice}
              >
                <Avatar url={d.avatarUrl} name={d.name} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">BS. {d.name}</span>
                  {d.experienceYears ? (
                    <span className="block text-xs text-muted-foreground">
                      {d.experienceYears} năm kinh nghiệm
                    </span>
                  ) : null}
                </span>
              </button>
            ))}
          </div>
          <EditRow busy={busy} onAction={onAction} field="slot" text="Đổi giờ" />
        </Shell>
      );
    case "pick_payment":
      return (
        <Shell icon={<Wallet className="size-4" />} title="Cách thanh toán">
          <div className="grid gap-2">
            {card.options.map((o) => (
              <button
                key={o.value}
                type="button"
                disabled={busy}
                onClick={() => onAction({ action: "pick_payment", paymentMethod: o.value })}
                className={choice}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  {o.value === "ONLINE" ? (
                    <CreditCard className="size-4" aria-hidden />
                  ) : (
                    <Store className="size-4" aria-hidden />
                  )}
                </span>
                <span className="font-semibold">{o.label}</span>
              </button>
            ))}
          </div>
        </Shell>
      );
    case "need_contact":
      return <NeedContact card={card} busy={busy} onAction={onAction} />;
    case "summary":
      return <Summary card={card} busy={busy} onAction={onAction} />;
    case "payment_qr":
      return <PaymentQr card={card} busy={busy} onAction={onAction} />;
    case "booked":
      return (
        <div className="mt-2 w-full rounded-2xl border border-primary/30 bg-primary/10 p-4">
          <p className="flex items-center gap-2 font-display text-base font-bold text-primary">
            <CalendarCheck className="size-5" aria-hidden />
            Đặt lịch thành công
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Mã lịch hẹn TC{card.appointmentId} ·{" "}
            {card.paymentStatus === "PAID" ? "Đã thanh toán" : "Thanh toán tại quầy"}
          </p>
          <Link
            to="/lich-hen/$appointmentId"
            params={{ appointmentId: String(card.appointmentId) }}
            className={cn(primaryBtn, "mt-2 w-full flex-none")}
          >
            Xem lịch hẹn
          </Link>
        </div>
      );
    case "no_pet":
      return (
        <Shell icon={<PawPrint className="size-4" />} title="Chưa có bé cưng">
          <Link to="/thu-cung" className={cn(primaryBtn, "w-full flex-none")}>
            Thêm bé cưng
          </Link>
        </Shell>
      );
    case "booking_cancelled":
      return null;
  }
}

/* ---------------- Các thẻ có trạng thái riêng ---------------- */

function PickServices({
  card,
  busy,
  onAction,
}: {
  card: Extract<ChatCard, { type: "pick_services" }>;
  busy: boolean;
  onAction: Props["onAction"];
}) {
  const [selected, setSelected] = useState<number[]>(card.selected ?? []);
  const [keyword, setKeyword] = useState("");
  const list = useMemo(() => {
    const k = keyword.trim().toLocaleLowerCase("vi");
    return k
      ? card.services.filter((s) =>
          `${s.name} ${s.categoryName ?? ""}`.toLocaleLowerCase("vi").includes(k),
        )
      : card.services;
  }, [card.services, keyword]);
  const chosen = card.services.filter((s) => selected.includes(s.id));
  const total = chosen.reduce((sum, s) => sum + s.price, 0);
  const minutes = chosen.reduce((sum, s) => sum + s.durationMinutes, 0);
  const toggle = (id: number) =>
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  return (
    <Shell icon={<Stethoscope className="size-4" />} title="Chọn dịch vụ">
      <label className="relative block">
        <span className="sr-only">Tìm dịch vụ</span>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Tìm dịch vụ, ví dụ: tiêm phòng"
          className={cn(field, "pl-9 text-sm")}
        />
      </label>
      <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto overscroll-contain pr-1">
        {list.length === 0 && (
          <li className="py-4 text-center text-sm text-muted-foreground">
            Không có dịch vụ khớp “{keyword}”.
          </li>
        )}
        {list.map((s) => {
          const on = selected.includes(s.id);
          return (
            <li key={s.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(s.id)}
                className={cn(choice, "border-transparent", on && "border-primary bg-primary/10")}
              >
                <span
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-md border transition-colors",
                    quick,
                    on ? "border-primary bg-primary text-primary-foreground" : "border-input",
                  )}
                  aria-hidden
                >
                  {on && <Check className="size-3.5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{s.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {s.durationMinutes} phút{s.categoryName ? ` · ${s.categoryName}` : ""}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-semibold tabular-nums">
                  {formatVND(s.price)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-2 flex items-center gap-2 border-t border-border pt-2">
        <p className="min-w-0 flex-1 text-xs text-muted-foreground" aria-live="polite">
          {chosen.length ? (
            <>
              <span className="font-semibold text-foreground">{chosen.length} dịch vụ</span> ·{" "}
              {minutes} phút ·{" "}
              <span className="font-semibold text-foreground">{formatVND(total)}</span>
            </>
          ) : (
            "Chọn một hoặc nhiều dịch vụ"
          )}
        </p>
        <button
          type="button"
          disabled={busy || !selected.length}
          onClick={() => onAction({ action: "pick_services", serviceIds: selected })}
          className={cn(primaryBtn, "flex-none")}
        >
          {busy && (
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
          )}
          Tiếp tục
        </button>
      </div>
    </Shell>
  );
}

function PickDate({
  card,
  busy,
  onAction,
}: {
  card: Extract<ChatCard, { type: "pick_date" }>;
  busy: boolean;
  onAction: Props["onAction"];
}) {
  const [custom, setCustom] = useState("");
  // 8 ngày mở cửa gần nhất (bỏ ngày nghỉ) để chọn nhanh
  const quickDays = useMemo(() => {
    const out: string[] = [];
    const d = dateOf(card.minDate);
    while (out.length < 8 && keyOf(d) <= card.maxDate) {
      if (!card.closedWeekdays.includes(isoWeekday(d))) out.push(keyOf(d));
      d.setDate(d.getDate() + 1);
    }
    return out;
  }, [card]);
  const customClosed = custom !== "" && card.closedWeekdays.includes(isoWeekday(dateOf(custom)));

  return (
    <Shell icon={<CalendarDays className="size-4" />} title="Chọn ngày khám">
      <div className="grid grid-cols-4 gap-2">
        {quickDays.map((key, i) => {
          const d = dateOf(key);
          return (
            <button
              key={key}
              type="button"
              disabled={busy}
              onClick={() => onAction({ action: "pick_date", date: key })}
              aria-label={shortDate(key)}
              className={cn(choice, "flex-col justify-center gap-0 px-0 py-1 text-center")}
            >
              <span className="text-[11px] text-muted-foreground">
                {i === 0 && key === card.minDate ? "Hôm nay" : WEEKDAY[d.getDay()]}
              </span>
              <span className="font-display text-base font-bold tabular-nums">
                {String(d.getDate()).padStart(2, "0")}/{String(d.getMonth() + 1).padStart(2, "0")}
              </span>
            </button>
          );
        })}
      </div>
      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (custom && !customClosed) onAction({ action: "pick_date", date: custom });
        }}
      >
        <label className="min-w-0 flex-1">
          <span className="sr-only">Ngày khác</span>
          <input
            type="date"
            min={card.minDate}
            max={card.maxDate}
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            aria-invalid={customClosed}
            className={cn(field, "text-sm")}
          />
        </label>
        <button
          type="submit"
          disabled={busy || !custom || customClosed}
          className={cn(primaryBtn, "flex-none")}
        >
          Chọn
        </button>
      </form>
      {customClosed && (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {CLINIC_CLOSED_NOTE} Bạn chọn ngày khác nhé.
        </p>
      )}
    </Shell>
  );
}

function NeedContact({
  card,
  busy,
  onAction,
}: {
  card: Extract<ChatCard, { type: "need_contact" }>;
  busy: boolean;
  onAction: Props["onAction"];
}) {
  const [phone, setPhone] = useState(card.phone ?? "");
  const [address, setAddress] = useState(card.address ?? "");
  const phoneOk = /^(0|\+84)\d{9,10}$/.test(phone.replace(/\s/g, ""));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!phoneOk || !address.trim()) return;
    onAction({ action: "set_contact", phone: phone.replace(/\s/g, ""), address: address.trim() });
  };
  return (
    <Shell icon={<PawPrint className="size-4" />} title="Thông tin liên hệ">
      <form className="space-y-2" onSubmit={submit}>
        <label className="block text-xs font-semibold text-muted-foreground">
          Số điện thoại
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0912 345 678"
            aria-invalid={phone !== "" && !phoneOk}
            className={cn(field, "mt-1 text-sm font-normal text-foreground")}
          />
        </label>
        <label className="block text-xs font-semibold text-muted-foreground">
          Địa chỉ
          <input
            autoComplete="street-address"
            maxLength={255}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Số nhà, đường, quận"
            className={cn(field, "mt-1 text-sm font-normal text-foreground")}
          />
        </label>
        {phone !== "" && !phoneOk && (
          <p role="alert" className="text-xs text-destructive">
            Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.
          </p>
        )}
        <button
          type="submit"
          disabled={busy || !phoneOk || !address.trim()}
          className={cn(primaryBtn, "w-full")}
        >
          Lưu và tiếp tục
        </button>
      </form>
    </Shell>
  );
}

function Summary({
  card,
  busy,
  onAction,
}: {
  card: Extract<ChatCard, { type: "summary" }>;
  busy: boolean;
  onAction: Props["onAction"];
}) {
  const rows: {
    label: string;
    value: ReactNode;
    edit: Extract<ChatBookingAction, { action: "edit" }>["field"];
  }[] = [
    { label: "Dịch vụ", value: card.services.map((s) => s.name).join(", "), edit: "services" },
    { label: "Bé cưng", value: card.pet.name, edit: "pet" },
    {
      label: "Thời gian",
      value: `${card.startTime} · ${shortDate(card.date)} · ${card.totalDuration} phút`,
      edit: "date",
    },
    { label: "Bác sĩ", value: `BS. ${card.doctor.name}`, edit: "doctor" },
    { label: "Thanh toán", value: card.paymentLabel, edit: "payment" },
    { label: "Liên hệ", value: `${card.phone} · ${card.address}`, edit: "contact" },
  ];
  return (
    <Shell icon={<CalendarCheck className="size-4" />} title="Xác nhận lịch hẹn">
      <dl className="divide-y divide-border">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-2 py-1">
            <dt className="w-20 shrink-0 text-xs text-muted-foreground">{r.label}</dt>
            <dd className="min-w-0 flex-1 text-sm font-medium [overflow-wrap:anywhere]">
              {r.value}
            </dd>
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction({ action: "edit", field: r.edit })}
              aria-label={`Sửa ${r.label.toLocaleLowerCase("vi")}`}
              className={cn(ghostBtn, "size-11 shrink-0 px-0")}
            >
              <Pencil className="size-4" aria-hidden />
            </button>
          </div>
        ))}
      </dl>
      {card.note && <p className="mt-1 text-xs text-muted-foreground">Ghi chú: {card.note}</p>}
      <div className="mt-2 flex items-baseline justify-between border-t border-border pt-2">
        <span className="text-sm text-muted-foreground">Tổng tiền</span>
        <span className="font-display text-lg font-bold tabular-nums text-primary">
          {formatVND(card.totalAmount)}
        </span>
      </div>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => onAction({ action: "cancel" })}
          className={ghostBtn}
        >
          Hủy
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onAction({ action: "confirm" })}
          className={primaryBtn}
        >
          {busy && (
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
          )}
          Xác nhận đặt lịch
        </button>
      </div>
    </Shell>
  );
}

function PaymentQr({
  card,
  busy,
  onAction,
}: {
  card: Extract<ChatCard, { type: "payment_qr" }>;
  busy: boolean;
  onAction: Props["onAction"];
}) {
  // Tự hỏi trạng thái thanh toán mỗi 4 giây; tiền vào thì backend gửi thẻ đặt lịch thành công
  useEffect(() => {
    const timer = window.setInterval(() => onAction({ action: "check_payment" }), 4000);
    return () => window.clearInterval(timer);
  }, [onAction]);

  return (
    <Shell
      icon={<CreditCard className="size-4" />}
      title={`Thanh toán lịch hẹn TC${card.appointmentId}`}
    >
      {card.qrImageUrl ? (
        <div className="mx-auto w-fit rounded-2xl bg-white p-2 ring-1 ring-border">
          <img
            src={card.qrImageUrl}
            alt={`Mã QR chuyển khoản ${card.amount ? formatVND(card.amount) : ""} cho lịch hẹn TC${card.appointmentId}`}
            width={192}
            height={192}
            className="size-48 object-contain"
          />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Bạn bấm “Mở trang thanh toán” để quét mã QR.
        </p>
      )}
      {card.amount !== undefined && (
        <p className="mt-2 text-center text-sm">
          Số tiền{" "}
          <span className="font-display text-base font-bold tabular-nums">
            {formatVND(card.amount)}
          </span>
        </p>
      )}
      {card.bank && (
        <dl className="mt-1 space-y-0.5 text-xs text-muted-foreground">
          <div>
            Ngân hàng: <span className="text-foreground">{card.bank.name}</span>
          </div>
          <div>
            Số tài khoản: <span className="text-foreground">{card.bank.accountNumber}</span>
          </div>
          <div>
            Nội dung: <span className="font-semibold text-foreground">{card.bank.content}</span>
          </div>
        </dl>
      )}
      <p
        role="status"
        className="mt-2 flex items-center gap-2 rounded-xl bg-secondary/60 p-2 text-xs text-muted-foreground"
      >
        <span
          className="size-2 shrink-0 animate-pulse rounded-full bg-primary motion-reduce:animate-none"
          aria-hidden
        />
        Đang chờ ngân hàng báo tiền vào…
      </p>
      {card.checkoutUrl && (
        <a
          href={card.checkoutUrl}
          target="_blank"
          rel="noreferrer"
          className={cn(ghostBtn, "mt-2 w-full border border-border text-foreground")}
        >
          <ExternalLink className="size-4" aria-hidden />
          Mở trang thanh toán
        </a>
      )}
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => onAction({ action: "cancel" })}
          className={ghostBtn}
        >
          Hủy lịch
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onAction({ action: "check_payment" })}
          className={primaryBtn}
        >
          Tôi đã chuyển khoản
        </button>
      </div>
    </Shell>
  );
}

/* ---------------- Phần nhỏ dùng chung ---------------- */

function Avatar({ url, name }: { url: string | null; name: string }) {
  return url ? (
    <img
      src={url}
      alt=""
      width={36}
      height={36}
      loading="lazy"
      className="size-9 shrink-0 rounded-lg object-cover"
    />
  ) : (
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
      {name.trim().charAt(0).toLocaleUpperCase("vi")}
    </span>
  );
}

function EditRow({
  busy,
  onAction,
  field: target,
  text,
}: {
  busy: boolean;
  onAction: Props["onAction"];
  field: Extract<ChatBookingAction, { action: "edit" }>["field"];
  text: string;
}) {
  return (
    <div className="mt-1 flex justify-end">
      <button
        type="button"
        disabled={busy}
        onClick={() => onAction({ action: "edit", field: target })}
        className={cn(ghostBtn, "text-xs")}
      >
        <Pencil className="size-3.5" aria-hidden />
        {text}
      </button>
    </div>
  );
}
