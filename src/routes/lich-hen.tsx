import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type CSSProperties, type MouseEvent } from "react";
import { CalendarCheck, CalendarPlus, ClipboardList, Search, SearchX, X } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/FE/components/ui/select";
import {
  CancelAppointmentButton,
  canCancelAppointment,
} from "@/FE/components/customer/cancel-appointment";
import {
  RebookAppointmentButton,
  canBookForOtherPet,
  canRebookAppointment,
} from "@/FE/components/customer/rebook-appointment";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { useMyAppointments } from "@/FE/hooks/queries/use-customer";
import type { Appointment } from "@/FE/types";
import {
  APPT_STATUS,
  PAY_METHOD,
  PAY_STATUS,
  formatApiTime,
  formatVND,
  parseApiDate,
} from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";

export const Route = createFileRoute("/lich-hen")({
  // ?focus=11169: mở từ thông báo, cuộn tới lịch hẹn đó và làm nổi bật
  validateSearch: (search: Record<string, unknown>): { focus?: number } => {
    const n = Number(search["focus"]);
    return Number.isInteger(n) && n > 0 ? { focus: n } : {};
  },
  head: () => ({
    meta: [
      { title: "Lịch hẹn của tôi — PetCare Clinic" },
      { name: "description", content: "Xem các lịch hẹn sắp tới, đã khám và tự hủy lịch khi cần." },
      { property: "og:title", content: "Lịch hẹn của tôi" },
      { property: "og:description", content: "Theo dõi lịch hẹn của bé cưng tại PetCare Clinic." },
    ],
  }),
  component: MyAppointmentsPage,
});

// Token "quick" 200ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

type StatusFilter = "upcoming" | "done" | "cancelled" | "all";
type PayFilter = "all" | "PAID" | "UNPAID";

const STATUS_OPTIONS: { id: StatusFilter; label: string; empty: string }[] = [
  { id: "upcoming", label: "Sắp tới", empty: "Bạn chưa có lịch hẹn nào sắp tới" },
  { id: "done", label: "Đã khám", empty: "Bé cưng chưa có lần khám nào hoàn thành" },
  { id: "cancelled", label: "Đã hủy", empty: "Không có lịch hẹn nào bị hủy" },
  { id: "all", label: "Tất cả", empty: "Bạn chưa có lịch hẹn nào" },
];

const groupOf = (a: Appointment): Exclude<StatusFilter, "all"> =>
  a.status === "CANCELLED" ? "cancelled" : a.status === "COMPLETED" ? "done" : "upcoming";

// Bỏ dấu để tìm "mico" ra "Mico", "thanh van" ra "Thanh Vân"
const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

const vnDate = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const vnWeekday = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  weekday: "long",
});

// Lưới cột dùng chung cho dòng tên cột và từng dòng lịch hẹn (máy tính)
const columns =
  "md:grid md:grid-cols-[32px_96px_100px_minmax(72px,0.8fr)_minmax(104px,1fr)_108px_120px_84px_92px_128px] md:items-center md:gap-3";

/** Nhãn trạng thái nhỏ trong bảng: cùng cỡ chữ, khác màu theo trạng thái */
const pill = (tone: "ok" | "warn" | "info" | "danger" | "muted") =>
  cn(
    "inline-flex w-fit items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1",
    tone === "ok" && "bg-primary/10 text-primary ring-primary/25",
    tone === "warn" && "bg-warning/12 text-warning ring-warning/30",
    tone === "info" && "bg-sky-500/10 text-sky-700 ring-sky-500/25 dark:text-sky-300",
    tone === "danger" && "bg-destructive/10 text-destructive ring-destructive/25",
    tone === "muted" && "bg-secondary text-muted-foreground ring-border",
  );

/** Trạng thái khám cho khách: hoàn thành, đang khám, chờ khám, đã hủy */
const EXAM_LABEL: Record<string, { label: string; tone: Parameters<typeof pill>[0] }> = {
  BOOKED: { label: "Chờ khám", tone: "muted" },
  CHECKED_IN: { label: "Chờ khám", tone: "muted" },
  IN_PROGRESS: { label: "Đang khám", tone: "info" },
  COMPLETED: { label: "Hoàn tất", tone: "ok" },
  CANCELLED: { label: "Đã hủy", tone: "danger" },
};

function MyAppointmentsPage() {
  const { user, loading } = useAuth();
  const isCustomer = canUseCustomerPages(user);
  const { focus } = Route.useSearch();
  const navigate = useNavigate();

  const [status, setStatus] = useState<StatusFilter>("upcoming");
  const [pay, setPay] = useState<PayFilter>("all");
  const [pet, setPet] = useState("all");
  const [keyword, setKeyword] = useState("");
  const [highlightId, setHighlightId] = useState<number | null>(null);

  const { data: appts = [], isLoading, isError, refetch } = useMyAppointments();

  const counts = useMemo(() => {
    const c: Record<StatusFilter, number> = {
      upcoming: 0,
      done: 0,
      cancelled: 0,
      all: appts.length,
    };
    for (const a of appts) c[groupOf(a)] += 1;
    return c;
  }, [appts]);

  const pets = useMemo(
    () => [...new Set(appts.map((a) => a.pet_name))].sort((x, y) => x.localeCompare(y, "vi")),
    [appts],
  );

  const list = useMemo(() => {
    const q = normalize(keyword.trim()).replace(/^tc/, "");
    const time = (a: Appointment) => parseApiDate(a.start_at).getTime();
    return appts
      .filter((a) => status === "all" || groupOf(a) === status)
      .filter((a) => pay === "all" || (a.status !== "CANCELLED" && a.payment_status === pay))
      .filter((a) => pet === "all" || a.pet_name === pet)
      .filter(
        (a) =>
          !q ||
          String(a.id).includes(q) ||
          normalize(a.pet_name).includes(q) ||
          normalize(a.doctor_name ?? "").includes(q),
      )
      .sort((x, y) =>
        // Sắp tới: gần nhất lên đầu; còn lại: mới nhất lên đầu
        status === "upcoming" ? time(x) - time(y) : time(y) - time(x),
      );
  }, [appts, status, pay, pet, keyword]);

  const filtered = pay !== "all" || pet !== "all" || keyword.trim() !== "";
  const clearFilters = () => {
    setPay("all");
    setPet("all");
    setKeyword("");
  };

  // Mở từ thông báo: chọn đúng trạng thái của lịch, bỏ các bộ lọc khác để lịch chắc chắn hiện ra,
  // rồi xóa ?focus khỏi URL (thay thế, không thêm lịch sử) để bấm lại cùng thông báo vẫn chạy lại hiệu ứng
  useEffect(() => {
    if (!focus || isLoading) return;
    const target = appts.find((a) => a.id === focus);
    if (target) {
      setStatus(groupOf(target));
      clearFilters();
      setHighlightId(target.id);
    }
    void navigate({ to: "/lich-hen", search: {}, replace: true, resetScroll: false });
  }, [focus, isLoading, appts, navigate]);

  // Dòng đã có trên bảng: cuộn ra giữa vùng danh sách, giữ nổi bật khoảng 3 giây
  useEffect(() => {
    if (highlightId === null) return;
    const frame = requestAnimationFrame(() => {
      const el = document.getElementById(`appt-${highlightId}`);
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    });
    const timer = window.setTimeout(() => setHighlightId(null), 3200);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [highlightId, status]);

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để xem lịch hẹn</h1>
        <Button asChild className="mt-6 min-h-11">
          <Link to="/dang-nhap" search={{ returnTo: "/lich-hen" }}>
            Đăng nhập
          </Link>
        </Button>
      </div>
    );
  }

  if (user && !isCustomer) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Mục này dành cho tài khoản khách</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tài khoản nhân viên xem lịch hẹn trong khu làm việc.
        </p>
      </div>
    );
  }

  const current = STATUS_OPTIONS.find((o) => o.id === status)!;

  return (
    <div className="pb-16">
      {/* Đầu trang: tiêu đề, số lịch sắp tới, nút đặt lịch */}
      <section className="bg-[radial-gradient(55%_90%_at_0%_0%,color-mix(in_oklab,var(--color-primary)_14%,transparent),transparent_70%)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-5 px-4 pb-6 pt-12 sm:px-6 md:pt-16">
          <div>
            <p
              data-reveal
              className="inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary"
            >
              <CalendarCheck className="size-3.5" aria-hidden="true" />
              Lịch của bé cưng
            </p>
            <h1
              data-reveal
              style={{ "--reveal-delay": "80ms" } as CSSProperties}
              className="mt-3 font-display text-4xl font-extrabold tracking-[-0.02em] [text-wrap:balance] sm:text-5xl"
            >
              Lịch hẹn <span className="text-gradient">của tôi</span>
              {counts.upcoming > 0 && (
                <span className="ml-3 inline-flex translate-y-[-0.35em] items-center rounded-full bg-primary/12 px-3 py-1 align-middle font-sans text-sm font-semibold tracking-normal text-primary">
                  {counts.upcoming} sắp tới
                </span>
              )}
            </h1>
            <p
              data-reveal
              style={{ "--reveal-delay": "120ms" } as CSSProperties}
              className="mt-3 max-w-[65ch] text-muted-foreground"
            >
              Lịch chưa thanh toán và chưa tới giờ hẹn thì bạn tự hủy được. Lịch đã thanh toán, bạn
              liên hệ phòng khám để được hỗ trợ.
            </p>
          </div>
          <Button
            asChild
            data-reveal
            style={{ "--reveal-delay": "160ms" } as CSSProperties}
            size="lg"
            className="h-12 gap-2 rounded-xl px-5"
          >
            <Link to="/dat-lich">
              <CalendarPlus className="size-4" aria-hidden />
              Đặt lịch mới
            </Link>
          </Button>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Thanh tìm kiếm và bộ lọc: đứng yên phía trên bảng */}
        <div
          data-reveal
          className="flex flex-wrap items-center gap-2 rounded-2xl bg-card p-2 ring-1 ring-border"
        >
          <label className="relative min-w-[220px] flex-[2_1_260px]">
            <span className="sr-only">Tìm lịch hẹn</span>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm theo mã lịch, tên bé hoặc bác sĩ"
              className={`h-11 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-[15px] placeholder:text-muted-foreground transition-colors ${quick} focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30`}
            />
          </label>

          <Select value={status} onValueChange={(v) => setStatus(v as StatusFilter)}>
            <SelectTrigger
              className="h-11 flex-[1_1_150px] rounded-xl"
              aria-label="Lọc theo trạng thái"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.label} ({counts[o.id]})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={pay} onValueChange={(v) => setPay(v as PayFilter)}>
            <SelectTrigger
              className="h-11 flex-[1_1_150px] rounded-xl"
              aria-label="Lọc theo thanh toán"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Mọi thanh toán</SelectItem>
              <SelectItem value="PAID">Đã thanh toán</SelectItem>
              <SelectItem value="UNPAID">Chưa thanh toán</SelectItem>
            </SelectContent>
          </Select>

          <Select value={pet} onValueChange={setPet}>
            <SelectTrigger
              className="h-11 flex-[1_1_140px] rounded-xl"
              aria-label="Lọc theo bé cưng"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả bé cưng</SelectItem>
              {pets.map((name) => (
                <SelectItem key={name} value={name}>
                  Bé {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {filtered && (
            <button
              type="button"
              onClick={clearFilters}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground ${quick} ${focusRing}`}
            >
              <X className="size-4" aria-hidden="true" />
              Xóa lọc
            </button>
          )}
        </div>

        <p className="mt-3 px-1 text-sm text-muted-foreground" aria-live="polite">
          {isLoading ? "Đang tải…" : `${list.length} lịch hẹn · ${current.label.toLowerCase()}`}
        </p>

        {/* Bảng: dòng tên cột đứng yên, danh sách cuộn bên trong */}
        <div
          data-reveal
          className="mt-3 overflow-hidden rounded-[28px] bg-card shadow-[0_28px_64px_-44px_rgb(0_0_0/0.55)] ring-1 ring-border"
        >
          {/* Nhiều cột: màn hẹp thì cuộn ngang ở đúng một chỗ (khung ngoài). Khung trong rộng bằng bảng (w-max) và chỉ cuộn dọc, nên không hiện thanh cuộn ngang thứ hai */}
          <div className="md:overflow-x-auto md:[scrollbar-width:thin]">
            <div className="md:w-max md:min-w-full">
              <div
                className={cn(
                  "hidden border-b border-border bg-surface-2/70 px-5 py-3.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground",
                  columns,
                )}
              >
                <span className="text-center">STT</span>
                <span>Ngày</span>
                <span>Giờ</span>
                <span>Bé cưng</span>
                <span>Bác sĩ</span>
                <span>Check-in</span>
                <span>Thanh toán</span>
                <span className="text-right">Tổng tiền</span>
                <span>Trạng thái</span>
                <span className="text-right">Thao tác</span>
              </div>

              <div
                role="region"
                aria-label="Danh sách lịch hẹn"
                tabIndex={0}
                className="max-h-[max(360px,calc(100dvh-420px))] overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-width:thin] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                {isLoading || loading ? (
                  <div className="space-y-3 p-4" aria-busy="true">
                    {[0, 1, 2].map((k) => (
                      <div
                        key={k}
                        className="h-20 animate-pulse rounded-2xl bg-surface-2 motion-reduce:animate-none"
                      />
                    ))}
                  </div>
                ) : isError ? (
                  <div role="alert" className="flex flex-col items-center px-6 py-12 text-center">
                    <p className="font-semibold">Chưa tải được lịch hẹn của bạn</p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Bạn kiểm tra mạng rồi thử lại nhé.
                    </p>
                    <Button
                      variant="outline"
                      className="mt-4 h-11 rounded-xl"
                      onClick={() => void refetch()}
                    >
                      Thử lại
                    </Button>
                  </div>
                ) : list.length === 0 ? (
                  <div className="flex flex-col items-center px-6 py-12 text-center">
                    <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                      {filtered ? (
                        <SearchX className="size-7" aria-hidden />
                      ) : (
                        <CalendarCheck className="size-7" aria-hidden />
                      )}
                    </span>
                    <p className="mt-4 font-semibold">
                      {filtered ? "Không có lịch hẹn nào khớp bộ lọc" : current.empty}
                    </p>
                    {filtered ? (
                      <Button
                        variant="outline"
                        className="mt-4 h-11 rounded-xl"
                        onClick={clearFilters}
                      >
                        Xóa lọc
                      </Button>
                    ) : (
                      status === "upcoming" && (
                        <Button asChild className="mt-4 h-11 rounded-xl">
                          <Link to="/dich-vu">Chọn dịch vụ để đặt lịch</Link>
                        </Button>
                      )
                    )}
                  </div>
                ) : (
                  <ul className="divide-y divide-border/60">
                    {list.map((a, i) => (
                      <AppointmentRow
                        key={a.id}
                        appt={a}
                        index={i}
                        highlighted={a.id === highlightId}
                      />
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Một dòng lịch hẹn. Bấm chỗ trống trong dòng thì mở chi tiết; nút Hủy lịch, Đặt lại lịch hẹn làm việc riêng */
function AppointmentRow({
  appt,
  index,
  highlighted,
}: {
  appt: Appointment;
  /** Vị trí trong danh sách, hiện ở cột STT */
  index: number;
  highlighted: boolean;
}) {
  const navigate = useNavigate();
  const start = parseApiDate(appt.start_at);
  const cancelled = appt.status === "CANCELLED";
  const openDetail = (e: MouseEvent<HTMLLIElement>) => {
    // Hộp hủy lịch nằm trong portal (ngoài thẻ li) nhưng sự kiện React vẫn nổi lên tới đây:
    // bấm trong hộp đó (ô lý do, nút xác nhận, nền mờ) thì không mở chi tiết.
    if (!e.currentTarget.contains(e.target as Node)) return;
    if ((e.target as HTMLElement).closest("a, button, [role=dialog], [role=alertdialog]")) return;
    if (window.getSelection()?.toString()) return;
    void navigate({ to: "/lich-hen/$appointmentId", params: { appointmentId: String(appt.id) } });
  };

  return (
    <li
      id={`appt-${appt.id}`}
      onClick={openDetail}
      aria-current={highlighted ? "true" : undefined}
      className={cn(
        `relative flex cursor-pointer flex-col gap-3 px-5 py-4 transition-colors hover:bg-surface-2/50 ${quick}`,
        columns,
        cancelled && !highlighted && "text-muted-foreground",
        highlighted && "appt-focus z-10 rounded-2xl",
      )}
    >
      {/* STT */}
      <span className="hidden text-center text-sm tabular-nums text-muted-foreground md:block">
        {index + 1}
      </span>

      {/* Ngày */}
      <p className="text-sm">
        <span className="text-muted-foreground md:hidden">Ngày: </span>
        <span className="font-semibold tabular-nums text-foreground">{vnDate.format(start)}</span>
        <span className="block text-xs capitalize text-muted-foreground">
          {vnWeekday.format(start)}
        </span>
      </p>

      {/* Giờ */}
      <p className="text-sm">
        <span className="text-muted-foreground md:hidden">Giờ: </span>
        <span className="font-display font-bold tabular-nums text-foreground">
          {formatApiTime(appt.start_at)} – {formatApiTime(appt.end_at)}
        </span>
      </p>

      <p className="text-sm">
        <span className="text-muted-foreground md:hidden">Bé cưng: </span>
        <span className="font-semibold">{appt.pet_name}</span>
      </p>

      <p className="text-sm">
        <span className="text-muted-foreground md:hidden">Bác sĩ: </span>
        {appt.doctor_name}
      </p>

      {/* Check-in: khách đã tới quầy chưa */}
      <p className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground md:hidden">Check-in:</span>
        {cancelled ? (
          <span className="text-muted-foreground">—</span>
        ) : appt.status === "BOOKED" ? (
          <span className={pill("muted")}>Chưa check-in</span>
        ) : (
          <span className={pill("ok")}>Đã check-in</span>
        )}
      </p>

      {/* Thanh toán: trạng thái và cách thanh toán */}
      <div className="flex flex-col gap-1 text-sm">
        <span className="text-muted-foreground md:hidden">Thanh toán:</span>
        <span
          className={pill(cancelled ? "muted" : appt.payment_status === "PAID" ? "ok" : "warn")}
        >
          {PAY_STATUS[appt.payment_status] ?? appt.payment_status}
        </span>
        <span className="text-xs text-muted-foreground">
          {PAY_METHOD[appt.payment_method] ?? appt.payment_method}
        </span>
      </div>

      {/* Tổng tiền */}
      <p className="text-sm md:text-right">
        <span className="text-muted-foreground md:hidden">Tổng tiền: </span>
        <span className="font-semibold tabular-nums">{formatVND(appt.total_amount)}</span>
      </p>

      {/* Trạng thái: chờ khám, đang khám, hoàn tất, đã hủy */}
      <p className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground md:hidden">Trạng thái:</span>
        <span className={pill(EXAM_LABEL[appt.status]?.tone ?? "muted")}>
          {EXAM_LABEL[appt.status]?.label ?? APPT_STATUS[appt.status] ?? appt.status}
        </span>
      </p>

      <div className="flex flex-wrap gap-2 md:flex-col md:items-stretch">
        <Button
          asChild
          variant="secondary"
          size="sm"
          className="min-h-11 flex-1 gap-1.5 rounded-xl md:flex-none"
        >
          <Link to="/lich-hen/$appointmentId" params={{ appointmentId: String(appt.id) }}>
            <ClipboardList className="size-4" aria-hidden />
            Chi tiết
          </Link>
        </Button>
        {canCancelAppointment(appt) && (
          <CancelAppointmentButton appt={appt} className="min-h-11 flex-1 md:flex-none" />
        )}
        {canRebookAppointment(appt) && (
          <RebookAppointmentButton
            appt={appt}
            className="flex-1 whitespace-normal leading-tight md:flex-none"
          />
        )}
        {canBookForOtherPet(appt) && (
          <RebookAppointmentButton
            appt={appt}
            otherPet
            className="flex-1 whitespace-normal leading-tight md:flex-none"
          />
        )}
      </div>
    </li>
  );
}
