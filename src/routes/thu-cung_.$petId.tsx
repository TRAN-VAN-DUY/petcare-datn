import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Cake,
  CalendarCheck,
  CalendarPlus,
  ChevronRight,
  ClipboardList,
  Fingerprint,
  Mars,
  NotebookPen,
  PawPrint,
  Pencil,
  Scale,
  ShieldCheck,
  Stethoscope,
  Venus,
} from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Dialog, DialogContent } from "@/FE/components/ui/dialog";
import { Badge } from "@/FE/components/ui/badge";
import { AppointmentDetailView } from "@/FE/components/appointment-history";
import { PetFormView, ageText, dateOnly } from "@/FE/components/pet-form";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { ApiError } from "@/FE/lib/errors";
import { http } from "@/FE/services/http-client";
import type { Appointment, MedicalRecord, Pet } from "@/FE/types";
import {
  APPT_STATUS,
  PAY_STATUS,
  formatApiDate,
  formatApiTime,
  formatVND,
  parseApiDate,
} from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";

// Route không lồng trong /thu-cung (dấu _ ở tên file) nên trang danh sách không cần <Outlet />
export const Route = createFileRoute("/thu-cung_/$petId")({
  // ?appt=123: mở sẵn lịch hẹn đó (đi từ trang Lịch hẹn của tôi)
  validateSearch: (search: Record<string, unknown>): { appt?: number } => {
    const value = Number(search["appt"]);
    return Number.isInteger(value) && value > 0 ? { appt: value } : {};
  },
  head: () => ({
    meta: [
      { title: "Hồ sơ bé cưng — PetCare Clinic" },
      {
        name: "description",
        content: "Thông tin bé cưng và hồ sơ khám bệnh: dịch vụ đã làm, ghi chú của bác sĩ.",
      },
    ],
  }),
  component: PetDetailPage,
});

// Token "quick" 200ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

type HistoryItem = Appointment & { record: MedicalRecord | null };
type Filter = "all" | "done" | "upcoming" | "cancelled";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "done", label: "Đã khám" },
  { id: "upcoming", label: "Sắp tới" },
  { id: "cancelled", label: "Đã hủy" },
];

const filterOf = (a: Appointment): Exclude<Filter, "all"> =>
  a.status === "CANCELLED" ? "cancelled" : a.status === "COMPLETED" ? "done" : "upcoming";

function BackLink() {
  return (
    <Link
      to="/thu-cung"
      className={`-ml-4 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground ${quick} ${focusRing}`}
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Thú cưng của tôi
    </Link>
  );
}

function PetDetailPage() {
  const { petId } = Route.useParams();
  const { appt: focusAppt } = Route.useSearch();
  const id = Number(petId);
  const { user, loading } = useAuth();
  const isCustomer = canUseCustomerPages(user);
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<number | null>(focusAppt ?? null);

  // GET /me/pets/{id}: thông tin bé và history (lịch hẹn kèm dịch vụ, hồ sơ khám)
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["my-pet-detail", id],
    enabled: isCustomer && Number.isInteger(id),
    queryFn: () => http.get<{ pet: Pet; history: HistoryItem[] }>(`/me/pets/${id}`),
  });

  const history = useMemo(
    () =>
      [...(data?.history ?? [])].sort(
        (x, y) => parseApiDate(y.start_at).getTime() - parseApiDate(x.start_at).getTime(),
      ),
    [data],
  );
  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: history.length, done: 0, upcoming: 0, cancelled: 0 };
    for (const h of history) c[filterOf(h)] += 1;
    return c;
  }, [history]);
  const shown = filter === "all" ? history : history.filter((h) => filterOf(h) === filter);
  // Thẻ đang chọn; đổi bộ lọc mà thẻ không còn trong danh sách thì chọn thẻ đầu tiên
  const selected = shown.find((h) => h.id === selectedId) ?? shown[0] ?? null;

  // Đi từ trang Lịch hẹn: cuộn tới khung hồ sơ, thẻ của lịch hẹn đó đã được chọn sẵn
  const hasHistory = history.length > 0;
  useEffect(() => {
    if (!focusAppt || !hasHistory) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById("ho-so-kham")
      ?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }, [focusAppt, hasHistory]);
  const lastVisit = history.find((h) => h.status === "COMPLETED");
  const lastWeight = history.find((h) => h.record?.weight_kg)?.record?.weight_kg;

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để xem hồ sơ bé cưng</h1>
        <Button asChild className="mt-6 min-h-11">
          <Link to="/dang-nhap" search={{ returnTo: `/thu-cung/${petId}` }}>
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
          Tài khoản nhân viên xem hồ sơ bệnh án trong khu làm việc.
        </p>
      </div>
    );
  }

  const notFound =
    !Number.isInteger(id) ||
    (error instanceof ApiError && (error.status === 404 || error.status === 403));

  if (notFound) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <PawPrint className="size-7" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold">Không tìm thấy bé cưng này</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Bé có thể đã bị đổi hoặc không thuộc tài khoản của bạn.
        </p>
        <Button asChild className="mt-6 h-11 rounded-xl">
          <Link to="/thu-cung">Về danh sách thú cưng</Link>
        </Button>
      </div>
    );
  }

  const pet = data?.pet;

  return (
    <div className="pb-16">
      <section className="bg-[radial-gradient(55%_90%_at_0%_0%,color-mix(in_oklab,var(--color-primary)_14%,transparent),transparent_70%)]">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-8 sm:px-6 md:pt-10">
          <BackLink />

          {isLoading || loading || !pet ? (
            isError ? (
              <div
                role="alert"
                className="mt-6 flex flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-12 text-center"
              >
                <p className="font-semibold">Chưa tải được thông tin bé cưng</p>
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
            ) : (
              <div
                className="mt-6 h-72 animate-pulse rounded-3xl bg-surface-2 motion-reduce:animate-none"
                aria-busy="true"
              />
            )
          ) : (
            <PetProfile pet={pet} onEdit={() => setEditing(true)} />
          )}
        </div>
      </section>

      {pet && (
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {/* Hồ sơ khám bệnh: khung riêng, thẻ lịch hẹn lướt ngang, chi tiết hiện bên dưới */}
          <section
            id="ho-so-kham"
            aria-labelledby="records-title"
            className="scroll-mt-24 rounded-3xl bg-card p-4 ring-1 ring-border sm:p-6 lg:p-8"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary">
                  <Stethoscope className="size-3.5" aria-hidden="true" />
                  Sức khỏe của bé
                </p>
                <h2
                  id="records-title"
                  className="mt-2 font-display text-3xl font-extrabold tracking-[-0.02em]"
                >
                  Hồ sơ khám bệnh
                </h2>
              </div>
              <Button asChild className="h-11 gap-2 rounded-xl">
                <Link to="/dat-lich">
                  <CalendarPlus className="size-4" aria-hidden />
                  Đặt lịch cho bé
                </Link>
              </Button>
            </div>

            {/* Tóm tắt */}
            <dl className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
              <Stat icon={ClipboardList} label="Số lần khám" value={String(counts.done)} />
              <Stat
                icon={CalendarCheck}
                label="Lần khám gần nhất"
                value={lastVisit ? formatApiDate(lastVisit.start_at) : "Chưa có"}
              />
              <Stat
                icon={Scale}
                label="Cân nặng đo khi khám"
                value={lastWeight ? `${Number(lastWeight)} kg` : "Chưa có"}
              />
            </dl>

            {history.length > 0 && (
              <div
                role="tablist"
                aria-label="Lọc lịch sử khám"
                className="mt-6 flex gap-1.5 overflow-x-auto rounded-2xl bg-surface-2/60 p-1.5 [scrollbar-width:none]"
              >
                {FILTERS.map((f) => {
                  const active = filter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFilter(f.id)}
                      className={cn(
                        `inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors ${quick} ${focusRing}`,
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-card hover:text-foreground",
                      )}
                    >
                      {f.label}
                      <span
                        className={cn(
                          "rounded-full px-1.5 text-xs tabular-nums",
                          active ? "bg-primary-foreground/20" : "bg-card",
                        )}
                      >
                        {counts[f.id]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {shown.length === 0 ? (
              <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-10 text-center">
                <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <ClipboardList className="size-7" aria-hidden />
                </span>
                <p className="mt-4 font-semibold">
                  {history.length === 0
                    ? `Bé ${pet.name} chưa có lần khám nào`
                    : "Không có lịch hẹn nào trong mục này"}
                </p>
                {history.length === 0 && (
                  <p className="mt-1 max-w-[50ch] text-sm text-muted-foreground">
                    Sau mỗi lần khám, dịch vụ đã làm và ghi chú của bác sĩ sẽ hiện ở đây.
                  </p>
                )}
              </div>
            ) : (
              // Desktop: danh sách bên trái, chi tiết bên phải, mỗi cột cuộn riêng
              <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
                <RecordsList
                  items={shown}
                  selectedId={selected?.id ?? null}
                  onSelect={setSelectedId}
                />
                {selected && (
                  <div
                    id="record-detail"
                    className="rounded-2xl bg-surface-2/50 p-4 sm:p-6 lg:max-h-[560px] lg:overflow-y-auto lg:overscroll-contain"
                    aria-live="polite"
                  >
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                      <h3 className="font-display text-lg font-bold">
                        Lần khám {formatApiDate(selected.start_at)} ·{" "}
                        {formatApiTime(selected.start_at)}
                      </h3>
                      <span className="text-sm text-muted-foreground">
                        {selected.doctor_name} · Mã TC{selected.id}
                      </span>
                    </div>
                    <AppointmentDetailView key={selected.id} id={selected.id} />
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-h-[92dvh] max-w-lg overflow-y-auto rounded-3xl">
          {editing && pet && (
            <PetFormView
              pet={pet}
              onDone={() => {
                setEditing(false);
                void qc.invalidateQueries({ queryKey: ["my-pet-detail", id] });
                void qc.invalidateQueries({ queryKey: ["my-pets"] });
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PetProfile({ pet, onEdit }: { pet: Pet; onEdit: () => void }) {
  const male = pet.gender === "MALE";
  const facts: { icon: typeof Cake; label: string; value: string }[] = [
    {
      icon: Cake,
      label: "Tuổi",
      value: pet.birth_date ? ageText(pet.birth_date) : "Chưa rõ",
    },
    {
      icon: Cake,
      label: "Ngày sinh",
      value: pet.birth_date ? formatApiDate(dateOnly(pet.birth_date)) : "Chưa rõ",
    },
    {
      icon: Scale,
      label: "Cân nặng",
      value: pet.weight_kg ? `${Number(pet.weight_kg)} kg` : "Chưa rõ",
    },
    {
      icon: ShieldCheck,
      label: "Triệt sản",
      value: pet.is_neutered ? "Đã triệt sản" : "Chưa triệt sản",
    },
  ];

  return (
    <article
      data-reveal
      className="mt-4 grid gap-6 rounded-3xl bg-card p-4 ring-1 ring-border sm:p-6 md:grid-cols-[minmax(0,280px)_1fr]"
    >
      <div className="overflow-hidden rounded-2xl">
        {pet.avatar_url ? (
          <img
            src={pet.avatar_url}
            alt={`Ảnh bé ${pet.name}`}
            width={560}
            height={560}
            className="aspect-[4/3] w-full md:aspect-square object-cover"
          />
        ) : (
          <div className="flex aspect-[4/3] w-full md:aspect-square items-center justify-center bg-linear-to-br from-primary/15 to-primary/5 text-primary">
            <PawPrint className="size-16 opacity-70" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-primary/12 px-3 py-1 text-xs font-semibold text-primary">
                {pet.species}
              </span>
              {pet.breed && (
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-muted-foreground">
                  {pet.breed}
                </span>
              )}
            </div>
            <h1
              className="mt-3 flex items-center gap-3 font-display text-4xl font-extrabold tracking-[-0.02em] [text-wrap:balance] sm:text-5xl"
              style={{ "--reveal-delay": "80ms" } as CSSProperties}
            >
              <span className="min-w-0 break-words">{pet.name}</span>
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full",
                  male ? "bg-primary/12 text-primary" : "bg-destructive/10 text-destructive",
                )}
                title={male ? "Đực" : "Cái"}
              >
                {male ? (
                  <Mars className="size-5" aria-label="Đực" />
                ) : (
                  <Venus className="size-5" aria-label="Cái" />
                )}
              </span>
            </h1>
          </div>
          <Button variant="outline" className="h-11 gap-2 rounded-xl" onClick={onEdit}>
            <Pencil className="size-4" aria-hidden />
            Sửa thông tin
          </Button>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-2 text-sm lg:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="rounded-xl bg-surface-2/60 px-3 py-2.5">
              <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                <f.icon className="size-3.5" aria-hidden="true" />
                {f.label}
              </dt>
              <dd className="mt-0.5 font-semibold">{f.value}</dd>
            </div>
          ))}
        </dl>

        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex gap-2">
            <dt className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
              <Fingerprint className="size-4" aria-hidden="true" />
              Đặc điểm:
            </dt>
            <dd>{pet.identifying_marks || "Chưa ghi"}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
              <NotebookPen className="size-4" aria-hidden="true" />
              Ghi chú:
            </dt>
            <dd className="whitespace-pre-line">{pet.note || "Chưa ghi"}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

/** Danh sách thẻ lịch hẹn nằm ngang, tự cuộn dọc trong khung riêng (không kéo cả trang) */
function RecordsList({
  items,
  selectedId,
  onSelect,
}: {
  items: HistoryItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  const track = useRef<HTMLUListElement>(null);
  // Còn thẻ phía dưới chưa thấy thì hiện lớp mờ ở đáy khung để báo cuộn được
  const [moreBelow, setMoreBelow] = useState(false);

  const updateEdge = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setMoreBelow(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  }, []);

  useEffect(() => {
    updateEdge();
    const el = track.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateEdge);
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateEdge, items.length]);

  // Thẻ đang chọn luôn nằm trong vùng nhìn thấy của khung (chỉ cuộn khung, không cuộn trang)
  useEffect(() => {
    const el = track.current;
    const card = el?.querySelector<HTMLElement>(`[data-appt="${selectedId}"]`);
    if (!el || !card) return;
    const outside =
      card.offsetTop < el.scrollTop ||
      card.offsetTop + card.offsetHeight > el.scrollTop + el.clientHeight;
    if (outside) el.scrollTo({ top: card.offsetTop - 4, behavior: scrollBehavior() });
  }, [selectedId]);

  return (
    <div>
      <p className="mb-2 text-sm text-muted-foreground">
        {items.length} lịch hẹn
        <span className="hidden sm:inline"> · chọn một thẻ để xem chi tiết</span>
      </p>
      <div className="relative">
        <ul
          ref={track}
          onScroll={updateEdge}
          aria-label="Các lần khám của bé"
          className="relative max-h-[360px] space-y-2 overflow-y-auto overscroll-contain p-1 [scrollbar-width:thin] lg:max-h-[528px]"
        >
          {items.map((a) => {
            const active = a.id === selectedId;
            const cancelled = a.status === "CANCELLED";
            const start = parseApiDate(a.start_at);
            return (
              <li key={a.id} data-appt={a.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  aria-controls="record-detail"
                  onClick={() => onSelect(a.id)}
                  className={cn(
                    `flex w-full items-center gap-3 rounded-2xl p-3 text-left ring-1 transition-[background-color,box-shadow] sm:gap-4 sm:p-4 ${quick} ${focusRing}`,
                    active
                      ? "bg-primary/8 shadow-md ring-2 ring-primary"
                      : "bg-card ring-border hover:bg-surface-2/50 hover:shadow-sm",
                    cancelled && !active && "opacity-75",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-14 shrink-0 place-items-center rounded-xl text-center",
                      cancelled
                        ? "bg-surface-2 text-muted-foreground"
                        : "bg-primary/10 text-primary",
                    )}
                    aria-hidden
                  >
                    <span>
                      <span className="block font-display text-xl font-extrabold leading-none tabular-nums">
                        {vnDay.format(start)}
                      </span>
                      <span className="mt-1 block text-[11.5px] font-semibold uppercase tracking-[0.12em]">
                        Th{vnMonth.format(start)}
                      </span>
                    </span>
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="sr-only">{formatApiDate(a.start_at)}, </span>
                    <span className="flex items-center gap-2">
                      <span className="font-display text-base font-bold tabular-nums sm:text-lg">
                        {formatApiTime(a.start_at)} – {formatApiTime(a.end_at)}
                      </span>
                      {a.record && (
                        <Stethoscope
                          className="size-4 shrink-0 text-primary"
                          aria-label="Có ghi chú của bác sĩ"
                        />
                      )}
                    </span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {a.doctor_name}
                    </span>
                    {/* Màn hẹp: số tiền và mã nằm ở đây thay cho cột bên phải */}
                    <span className="block text-sm text-muted-foreground sm:hidden">
                      {formatVND(a.total_amount)} · Mã TC{a.id}
                    </span>
                    <span className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Badge variant={cancelled ? "outline" : "secondary"}>
                        {APPT_STATUS[a.status] ?? a.status}
                      </Badge>
                      {!cancelled && (
                        <Badge variant={a.payment_status === "PAID" ? "default" : "outline"}>
                          {PAY_STATUS[a.payment_status] ?? a.payment_status}
                        </Badge>
                      )}
                    </span>
                  </span>

                  <span className="hidden shrink-0 flex-col items-end gap-1 text-right sm:flex">
                    <span className="font-semibold tabular-nums">{formatVND(a.total_amount)}</span>
                    <span className="text-xs text-muted-foreground">Mã TC{a.id}</span>
                  </span>
                  <ChevronRight
                    className={cn(
                      "size-5 shrink-0",
                      active ? "text-primary" : "text-muted-foreground/60",
                    )}
                    aria-hidden
                  />
                </button>
              </li>
            );
          })}
        </ul>
        {moreBelow && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 rounded-b-2xl bg-linear-to-t from-card to-transparent"
            aria-hidden
          />
        )}
      </div>
    </div>
  );
}

const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

const vnDay = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit" });
const vnMonth = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  month: "2-digit",
});

function Stat({ icon: Icon, label, value }: { icon: typeof Cake; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-surface-2/60 px-3 py-2.5 sm:p-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary sm:size-11">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="font-display text-lg font-bold">{value}</dd>
      </div>
    </div>
  );
}
