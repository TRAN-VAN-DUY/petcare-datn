import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarCheck,
  CalendarPlus,
  ClipboardList,
  PawPrint,
  Scale,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Dialog, DialogContent } from "@/FE/components/ui/dialog";
import { AppointmentDetailView } from "@/FE/components/customer/appointment-history";
import { PetFormView } from "@/FE/components/customer/pet-form";
import { PetProfile } from "@/FE/components/customer/pet-detail/pet-profile";
import { RecordsList } from "@/FE/components/customer/pet-detail/records-list";
import { Stat } from "@/FE/components/customer/pet-detail/stat";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { useMyPetDetail } from "@/FE/hooks/queries/use-customer";
import { ApiError } from "@/FE/lib/errors";
import type { Appointment } from "@/FE/types";
import { formatApiDate, formatApiTime, parseApiDate } from "@/FE/lib/format";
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
  const [editing, setEditing] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<number | null>(focusAppt ?? null);

  // GET /me/pets/{id}: thông tin bé và history (lịch hẹn kèm dịch vụ, hồ sơ khám)
  const { data, isLoading, isError, error, refetch } = useMyPetDetail(id);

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
              // Hook lưu bé tự làm mới hồ sơ bé và danh sách thú cưng
              onDone={() => setEditing(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
