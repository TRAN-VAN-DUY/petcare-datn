import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, ListFilter, Stethoscope } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { http } from "@/FE/services/http-client";
import type { Appointment, AppointmentStatus, MedicalRecord, Pet } from "@/FE/types";
import { APPT_STATUS } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import { AppointmentCard, RecordBody } from "@/FE/components/appointment-history";

export const Route = createFileRoute("/ho-so-kham")({
  head: () => ({
    meta: [
      { title: "Hồ sơ khám bệnh — PetCare Clinic" },
      {
        name: "description",
        content: "Theo dõi lịch hẹn, tiến độ dịch vụ, ghi chú khám và trạng thái thanh toán.",
      },
      { property: "og:title", content: "Hồ sơ khám bệnh của thú cưng" },
      { property: "og:description", content: "Lịch sử khám của bé cưng luôn sẵn sàng." },
    ],
  }),
  component: RecordsPage,
});

// Token "quick" 200ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const STATUS_FILTERS: { value: AppointmentStatus | ""; label: string }[] = [
  { value: "", label: "Mọi trạng thái" },
  { value: "BOOKED", label: APPT_STATUS["BOOKED"]! },
  { value: "CHECKED_IN", label: APPT_STATUS["CHECKED_IN"]! },
  { value: "IN_PROGRESS", label: APPT_STATUS["IN_PROGRESS"]! },
  { value: "COMPLETED", label: APPT_STATUS["COMPLETED"]! },
  { value: "CANCELLED", label: APPT_STATUS["CANCELLED"]! },
];

const chip = (active: boolean) =>
  cn(
    `inline-flex min-h-11 shrink-0 items-center rounded-xl px-4 text-sm font-semibold transition-colors ${quick} ${focusRing}`,
    active
      ? "bg-primary text-primary-foreground"
      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
  );

function RecordsPage() {
  const { user, loading } = useAuth();
  const isCustomer = canUseCustomerPages(user);
  const [petId, setPetId] = useState<number | null>(null);
  const [status, setStatus] = useState<AppointmentStatus | "">("");
  const [openId, setOpenId] = useState<number | null>(null);

  const { data: pets = [] } = useQuery({
    queryKey: ["my-pets", user?.id],
    enabled: isCustomer,
    queryFn: () => http.get<Pet[]>("/me/pets"),
  });

  const {
    data: appts = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["my-appointments", user?.id, petId, status],
    enabled: isCustomer,
    queryFn: () => http.get<Appointment[]>("/me/appointments", { petId, status }),
  });

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để xem hồ sơ</h1>
        <Button asChild className="mt-6 min-h-11">
          <Link to="/dang-nhap" search={{ returnTo: "/ho-so-kham" }}>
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

  const selectedPet = pets.find((p) => p.id === petId) ?? null;

  return (
    <div className="pb-16">
      {/* Đầu trang: cùng kiểu với Thú cưng, Lịch hẹn, Thông tin cá nhân */}
      <section className="bg-[radial-gradient(55%_90%_at_0%_0%,color-mix(in_oklab,var(--color-primary)_14%,transparent),transparent_70%)]">
        <div className="mx-auto max-w-6xl px-4 pb-6 pt-12 sm:px-6 md:pt-16">
          <p
            data-reveal
            className="inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary"
          >
            <Stethoscope className="size-3.5" aria-hidden="true" />
            Sức khỏe bé cưng
          </p>
          <h1
            data-reveal
            style={{ "--reveal-delay": "80ms" } as CSSProperties}
            className="mt-3 font-display text-4xl font-extrabold tracking-[-0.02em] [text-wrap:balance] sm:text-5xl"
          >
            Hồ sơ <span className="text-gradient">khám bệnh</span>
          </h1>
          <p
            data-reveal
            style={{ "--reveal-delay": "120ms" } as CSSProperties}
            className="mt-3 max-w-[65ch] text-muted-foreground"
          >
            Xem lại lịch hẹn, dịch vụ đã làm, cân nặng và ghi chú của bác sĩ trong từng lần khám.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Lọc theo bé cưng và trạng thái */}
        <div
          data-reveal
          className="flex flex-col gap-2 rounded-2xl bg-card p-2 ring-1 ring-border sm:flex-row sm:items-center"
        >
          {pets.length > 0 && (
            <div
              role="radiogroup"
              aria-label="Chọn bé cưng"
              className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]"
            >
              <button
                type="button"
                role="radio"
                aria-checked={petId === null}
                className={chip(petId === null)}
                onClick={() => setPetId(null)}
              >
                Tất cả bé
              </button>
              {pets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={petId === p.id}
                  className={chip(petId === p.id)}
                  onClick={() => setPetId(p.id)}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}
          <div className="relative shrink-0 sm:ml-auto">
            <label htmlFor="appt-status" className="sr-only">
              Lọc theo trạng thái
            </label>
            <ListFilter
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <select
              id="appt-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as AppointmentStatus | "")}
              className={`min-h-11 w-full cursor-pointer rounded-xl bg-secondary py-2 pl-10 pr-4 text-sm font-semibold text-foreground sm:w-auto ${focusRing}`}
            >
              {STATUS_FILTERS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedPet && <PetRecords pet={selectedPet} />}

        <h2 className="mt-10 flex items-center gap-3 font-display text-2xl font-bold">
          Lịch sử khám
          {appts.length > 0 && (
            <span className="rounded-full bg-primary/12 px-3 py-1 font-sans text-sm font-semibold text-primary">
              {appts.length}
            </span>
          )}
        </h2>
        <div className="mt-4 space-y-4">
          {isLoading || loading ? (
            <div className="space-y-4" aria-busy="true">
              {[0, 1, 2].map((k) => (
                <div
                  key={k}
                  className="h-28 animate-pulse rounded-3xl bg-surface-2 motion-reduce:animate-none"
                />
              ))}
            </div>
          ) : isError ? (
            <div
              role="alert"
              className="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-12 text-center"
            >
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
          ) : appts.length === 0 ? (
            <div className="flex flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-10 text-center">
              <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                {petId || status ? (
                  <ListFilter className="size-7" aria-hidden />
                ) : (
                  <ClipboardList className="size-7" aria-hidden />
                )}
              </span>
              <p className="mt-4 font-semibold">
                {petId || status ? "Không có lịch hẹn nào khớp bộ lọc" : "Bạn chưa có lịch hẹn nào"}
              </p>
              {petId || status ? (
                <Button
                  variant="outline"
                  className="mt-4 h-11 rounded-xl"
                  onClick={() => {
                    setPetId(null);
                    setStatus("");
                  }}
                >
                  Xóa bộ lọc
                </Button>
              ) : (
                <Button asChild className="mt-4 h-11 rounded-xl">
                  <Link to="/dich-vu">Chọn dịch vụ để đặt lịch</Link>
                </Button>
              )}
            </div>
          ) : (
            appts.map((a) => (
              <AppointmentCard
                key={a.id}
                appt={a}
                open={openId === a.id}
                onToggle={() => setOpenId(openId === a.id ? null : a.id)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/** Hồ sơ khám của một bé: GET /me/pets/{id} trả bé, lịch hẹn và hồ sơ khám */
function PetRecords({ pet }: { pet: Pet }) {
  const { data, isLoading } = useQuery({
    queryKey: ["my-pet-detail", pet.id],
    queryFn: () =>
      http.get<{ pet: Pet; appointments: Appointment[]; records: MedicalRecord[] }>(
        `/me/pets/${pet.id}`,
      ),
  });
  const records = data?.records ?? [];

  return (
    <section className="mt-8 rounded-2xl p-6 glass-card" aria-labelledby="pet-records-title">
      <h2 id="pet-records-title" className="flex items-center gap-2 font-display text-xl font-bold">
        <ClipboardList className="size-5 text-primary" aria-hidden />
        Hồ sơ khám của bé {pet.name}
      </h2>
      {isLoading ? (
        <div className="mt-4 h-16 animate-pulse rounded-xl bg-surface-2 motion-reduce:animate-none" />
      ) : records.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Bé chưa có hồ sơ khám nào. Sau mỗi lần khám, ghi chú của bác sĩ sẽ hiện ở đây.
        </p>
      ) : (
        <ol className="mt-4 space-y-2">
          {records.map((r) => (
            <li key={r.id} className="rounded-xl bg-surface-2 p-4 text-sm">
              <RecordBody record={r} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
