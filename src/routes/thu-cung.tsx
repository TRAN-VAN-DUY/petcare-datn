import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { PawPrint, Plus } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Dialog, DialogContent } from "@/FE/components/ui/dialog";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { useMyPets } from "@/FE/hooks/queries/use-customer";
import type { Pet } from "@/FE/types";
import { EmptyPets } from "@/FE/components/customer/empty-pets";
import { PetFormView } from "@/FE/components/customer/pet-form";
import { PetCard } from "@/FE/components/customer/pets/pet-card";
import { PetFilterBar } from "@/FE/components/customer/pets/pet-filter-bar";
import { ReturnToBookingBar } from "@/FE/components/customer/return-to-booking";
import { safeReturnTo } from "@/FE/lib/return-to";

export const Route = createFileRoute("/thu-cung")({
  // returnTo: đi từ form đặt lịch sang thì hiện thanh Quay lại đặt lịch; add=1: mở sẵn form thêm bé
  validateSearch: (search: Record<string, unknown>): { returnTo?: string; add?: boolean } => {
    const returnTo = safeReturnTo(search["returnTo"]);
    const add = search["add"] === true || search["add"] === 1 || search["add"] === "1";
    return { ...(returnTo ? { returnTo } : {}), ...(add ? { add: true } : {}) };
  },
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

// Bỏ dấu để tìm "husky", "Mũm" hay "mum" đều ra
const normalize = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

function PetsPage() {
  const { user, loading } = useAuth();
  const [search, setSearch] = useState("");
  const [species, setSpecies] = useState("all");
  const [editing, setEditing] = useState<Pet | "new" | null>(null);
  const { returnTo, add } = Route.useSearch();
  // Vừa thêm bé xong khi đi từ form đặt lịch: thanh quay lại đổi sang lời mời đặt tiếp
  const [addedForBooking, setAddedForBooking] = useState(false);

  // Bấm "Thêm thú cưng" ở form đặt lịch: mở sẵn form thêm bé một lần
  const autoOpened = useRef(false);
  useEffect(() => {
    if (!add || autoOpened.current || !user) return;
    autoOpened.current = true;
    setEditing("new");
  }, [add, user]);

  const isCustomer = canUseCustomerPages(user);
  const { data: pets = [], isLoading, isError, refetch } = useMyPets();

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
        <ReturnToBookingBar
          returnTo={returnTo}
          done={addedForBooking}
          doneText="Đã thêm bé cưng"
          className="mb-6"
        />
        {/* Thanh tìm kiếm + lọc theo loài */}
        {pets.length > 0 && (
          <PetFilterBar
            search={search}
            onSearchChange={setSearch}
            species={species}
            onSpeciesChange={setSpecies}
            total={pets.length}
            speciesCounts={speciesCounts}
          />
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
              // Hook lưu bé tự làm mới danh sách
              onDone={() => {
                if (editing === "new") setAddedForBooking(true);
                setEditing(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      {/* TODO: API chưa có endpoint xoá thú cưng (chỉ GET/POST/PUT /me/pets) nên chưa có nút xoá. */}
    </div>
  );
}
