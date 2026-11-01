import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, type CSSProperties } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Cake,
  ChevronRight,
  Mars,
  NotebookPen,
  PawPrint,
  Pencil,
  Plus,
  Scale,
  Search,
  Venus,
  X,
} from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Input } from "@/FE/components/ui/input";
import { Dialog, DialogContent } from "@/FE/components/ui/dialog";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { http } from "@/FE/services/http-client";
import type { Pet } from "@/FE/types";
import { formatApiDate } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import { EmptyPets } from "@/FE/components/empty-pets";
import { PetFormView, ageText, dateOnly } from "@/FE/components/pet-form";

export const Route = createFileRoute("/thu-cung")({
  head: () => ({
    meta: [
      { title: "Thú cưng của tôi — PetCare Clinic" },
      { name: "description", content: "Quản lý danh sách thú cưng, cân nặng và ghi chú sức khỏe." },
      { property: "og:title", content: "Thú cưng của tôi" },
      { property: "og:description", content: "Một tài khoản có thể quản lý nhiều bé cưng." },
    ],
  }),
  component: PetsPage,
});

// Token "quick" 200ms và "base" 300ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const base = "duration-300 ease-[cubic-bezier(.3,0,.1,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// Bỏ dấu để tìm "husky", "Mũm" hay "mum" đều ra
const normalize = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

function PetsPage() {
  const { user, loading } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [species, setSpecies] = useState("all");
  const [editing, setEditing] = useState<Pet | "new" | null>(null);

  const isCustomer = canUseCustomerPages(user);
  const {
    data: pets = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["my-pets", user?.id],
    enabled: isCustomer,
    queryFn: () => http.get<Pet[]>("/me/pets"),
  });

  // Các loài đang có trong danh sách, kèm số lượng (chỉ hiện nút lọc cho loài có bé)
  const speciesCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const pet of pets) map.set(pet.species, (map.get(pet.species) ?? 0) + 1);
    return Array.from(map, ([id, count]) => ({ id, count }));
  }, [pets]);

  const filtered = useMemo(() => {
    const keyword = normalize(search.trim());
    return pets.filter(
      (pet) =>
        (species === "all" || pet.species === species) &&
        (!keyword || normalize(`${pet.name} ${pet.breed ?? ""}`).includes(keyword)),
    );
  }, [pets, search, species]);

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để quản lý thú cưng</h1>
        <Button asChild className="mt-6">
          <Link to="/dang-nhap" search={{ returnTo: "/thu-cung" }}>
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
          Tài khoản nhân viên xem thông tin thú cưng trong khu làm việc.
        </p>
      </div>
    );
  }

  const filtering = search.trim() !== "" || species !== "all";

  return (
    <div className="pb-16">
      {/* Đầu trang: tiêu đề, số bé, nút thêm */}
      <section className="bg-[radial-gradient(55%_90%_at_0%_0%,color-mix(in_oklab,var(--color-primary)_14%,transparent),transparent_70%)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-5 px-4 pb-6 pt-12 sm:px-6 md:pt-16">
          <div>
            <p
              data-reveal
              className="inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary"
            >
              <PawPrint className="size-3.5" aria-hidden="true" />
              Gia đình nhỏ của bạn
            </p>
            <h1
              data-reveal
              style={{ "--reveal-delay": "80ms" } as CSSProperties}
              className="mt-3 font-display text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl"
            >
              Thú cưng <span className="text-gradient">của tôi</span>
              {pets.length > 0 && (
                <span className="ml-3 inline-flex translate-y-[-0.35em] items-center rounded-full bg-primary/12 px-3 py-1 align-middle font-sans text-sm font-semibold tracking-normal text-primary">
                  {pets.length} bé
                </span>
              )}
            </h1>
          </div>
          {/* Chưa có bé thì thẻ trống bên dưới đã có nút "Thêm bé đầu tiên", không lặp nút ở đây */}
          {pets.length > 0 && (
            <Button
              data-reveal
              style={{ "--reveal-delay": "160ms" } as CSSProperties}
              size="lg"
              className="h-12 gap-2 rounded-xl px-5"
              onClick={() => setEditing("new")}
            >
              <Plus className="size-4" />
              Thêm thú cưng
            </Button>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Thanh tìm kiếm + lọc theo loài */}
        {pets.length > 0 && (
          <div
            data-reveal
            className="flex flex-col gap-3 rounded-2xl bg-card p-3 ring-1 ring-border sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Tìm theo tên hoặc giống, ví dụ: Mũm Mĩm, Husky…"
                aria-label="Tìm thú cưng"
                className="h-11 rounded-xl pl-10 pr-11"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Xóa từ khóa"
                  onClick={() => setSearch("")}
                  className={`absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground ${focusRing}`}
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
            <div
              className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]"
              role="tablist"
              aria-label="Lọc theo loài"
            >
              {[{ id: "all", count: pets.length }, ...speciesCounts].map((item) => {
                const active = species === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSpecies(item.id)}
                    className={cn(
                      `inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold transition-colors ${quick} ${focusRing}`,
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                    )}
                  >
                    {item.id === "all" ? "Tất cả" : item.id}
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-xs tabular-nums",
                        active ? "bg-primary-foreground/20" : "bg-secondary",
                      )}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Danh sách */}
        {isLoading || loading ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((key) => (
              <div key={key} className="h-80 animate-pulse rounded-3xl bg-surface-2" />
            ))}
          </div>
        ) : isError ? (
          <div
            role="alert"
            className="mx-auto mt-4 flex max-w-lg flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-12 text-center"
          >
            <p className="font-semibold">Chưa tải được danh sách bé cưng</p>
            <p className="mt-2 text-sm text-muted-foreground">Bạn kiểm tra mạng rồi thử lại nhé.</p>
            <Button
              variant="outline"
              className="mt-4 h-11 rounded-xl"
              onClick={() => void refetch()}
            >
              Thử lại
            </Button>
          </div>
        ) : pets.length === 0 ? (
          <div className="mt-4">
            <EmptyPets onAdd={() => setEditing("new")} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-6 flex flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-10 text-center">
            <img
              src="/petcare-images/png/rong-04-khong-tim-thay.png"
              alt="Không tìm thấy bé cưng phù hợp"
              width={240}
              height={180}
              loading="lazy"
              className="h-28 w-auto"
            />
            <p className="mt-4 font-semibold">Không tìm thấy bé nào phù hợp</p>
            {filtering && (
              <Button
                variant="outline"
                className="mt-4 h-11 rounded-xl"
                onClick={() => {
                  setSearch("");
                  setSpecies("all");
                }}
              >
                Xóa bộ lọc
              </Button>
            )}
          </div>
        ) : (
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((pet, index) => (
              <li
                key={pet.id}
                className="care-card-in"
                style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
              >
                <PetCard pet={pet} onEdit={() => setEditing(pet)} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Form thêm / sửa thông tin bé */}
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[92dvh] max-w-lg overflow-y-auto rounded-3xl">
          {editing !== null && user && (
            <PetFormView
              key={editing === "new" ? "new" : editing.id}
              pet={editing === "new" ? null : editing}
              onDone={() => {
                setEditing(null);
                void qc.invalidateQueries({ queryKey: ["my-pets"] });
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      {/* TODO: API chưa có endpoint xoá thú cưng (chỉ GET/POST/PUT /me/pets) nên chưa có nút xoá. */}
    </div>
  );
}

function PetCard({ pet, onEdit }: { pet: Pet; onEdit: () => void }) {
  const male = pet.gender === "MALE";
  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-3xl focus-within:ring-2 focus-within:ring-ring bg-card shadow-[0_16px_40px_-32px_rgb(0_0_0/0.5)] ring-1 ring-border transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-[0_28px_56px_-32px_rgb(0_0_0/0.55)] motion-reduce:hover:translate-y-0 ${base}`}
    >
      <div className="relative overflow-hidden">
        {pet.avatar_url ? (
          <img
            src={pet.avatar_url}
            alt={`Ảnh bé ${pet.name}`}
            width={800}
            height={600}
            loading="lazy"
            className={`aspect-[4/3] w-full object-cover transition-transform group-hover:scale-105 motion-reduce:group-hover:scale-100 ${base}`}
          />
        ) : (
          <div className="flex aspect-[4/3] w-full items-center justify-center bg-linear-to-br from-primary/15 to-primary/5 text-primary">
            <PawPrint className="size-12 opacity-70" aria-hidden="true" />
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-primary shadow-sm backdrop-blur">
          {pet.species}
          {pet.is_neutered ? " · đã triệt sản" : ""}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2">
          <h2 className="truncate font-display text-xl font-bold tracking-[-0.01em]">
            {/* Link phủ cả thẻ (after:inset-0): bấm vào đâu trên thẻ cũng mở trang chi tiết của bé */}
            <Link
              to="/thu-cung/$petId"
              params={{ petId: String(pet.id) }}
              className="outline-none after:absolute after:inset-0 after:content-['']"
            >
              {pet.name}
            </Link>
          </h2>
          {pet.gender && (
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full",
                male ? "bg-primary/12 text-primary" : "bg-destructive/10 text-destructive",
              )}
              title={male ? "Đực" : "Cái"}
            >
              {male ? (
                <Mars className="size-3.5" aria-label="Đực" />
              ) : (
                <Venus className="size-3.5" aria-label="Cái" />
              )}
            </span>
          )}
        </div>
        {pet.breed && <p className="mt-0.5 text-sm text-muted-foreground">{pet.breed}</p>}

        <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-xl bg-surface-2/60 px-3 py-2">
            <dt className="flex items-center gap-1 text-xs text-muted-foreground">
              <Cake className="size-3.5" aria-hidden="true" />
              Tuổi
            </dt>
            <dd
              className="mt-0.5 font-semibold"
              title={
                pet.birth_date ? `Sinh ngày ${formatApiDate(dateOnly(pet.birth_date))}` : undefined
              }
            >
              {pet.birth_date ? ageText(pet.birth_date) : "Chưa rõ"}
            </dd>
          </div>
          <div className="rounded-xl bg-surface-2/60 px-3 py-2">
            <dt className="flex items-center gap-1 text-xs text-muted-foreground">
              <Scale className="size-3.5" aria-hidden="true" />
              Cân nặng
            </dt>
            <dd className="mt-0.5 font-semibold">
              {pet.weight_kg ? `${Number(pet.weight_kg)} kg` : "Chưa rõ"}
            </dd>
          </div>
        </dl>

        {(pet.note || pet.identifying_marks) && (
          <p className="mt-3 flex gap-2 text-sm leading-[1.6] text-muted-foreground">
            <NotebookPen className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="line-clamp-2">
              {[pet.identifying_marks && `Đặc điểm: ${pet.identifying_marks}`, pet.note]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </p>
        )}

        <div className="mt-auto flex items-center gap-2 pt-5">
          {/* Chỉ để nhìn: cả thẻ đã là link sang trang chi tiết */}
          <span
            aria-hidden="true"
            className="inline-flex h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-primary text-sm font-semibold text-primary-foreground"
          >
            Xem hồ sơ
            <ChevronRight
              className={`size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0 ${quick}`}
            />
          </span>
          {/* relative z-10: nằm trên link phủ thẻ để bấm Sửa không mở trang chi tiết */}
          <Button
            variant="outline"
            className="relative z-10 h-11 flex-1 gap-2 rounded-xl"
            onClick={onEdit}
          >
            <Pencil className="size-4" aria-hidden="true" />
            Sửa thông tin
          </Button>
        </div>
      </div>
    </article>
  );
}
