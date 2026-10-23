import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, type CSSProperties } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Cake,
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
import { toast } from "sonner";
import { Button } from "@/FE/components/ui/button";
import { Input } from "@/FE/components/ui/input";
import { Label } from "@/FE/components/ui/label";
import { Textarea } from "@/FE/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/FE/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/FE/components/ui/dialog";
import { useAuth } from "@/FE/hooks/useAuth";
import { ApiError, api, errorMessage, uploadImage } from "@/FE/lib/api";
import type { Pet, PetInput } from "@/FE/lib/api-types";
import { formatApiDate, todayVN } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import { PetPhotoPicker, shrinkPhoto } from "@/FE/components/pet-photo-picker";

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

// API lưu loài là chữ tự do (ví dụ "Chó"); gợi ý hai loài phòng khám nhận chính
const SPECIES_SUGGESTIONS = ["Chó", "Mèo"];

type PetForm = {
  name: string;
  species: string;
  breed: string;
  gender: "MALE" | "FEMALE";
  birth_date: string;
  weight_kg: string;
  identifying_marks: string;
  is_neutered: boolean;
  note: string;
};

const empty: PetForm = {
  name: "",
  species: "Chó",
  breed: "",
  gender: "MALE",
  birth_date: "",
  weight_kg: "",
  identifying_marks: "",
  is_neutered: false,
  note: "",
};

/** Ngày từ API có thể kèm giờ ("2023-05-01 00:00:00"); ô date chỉ nhận YYYY-MM-DD */
const dateOnly = (value: string | null) => (value ? value.slice(0, 10) : "");

// Bỏ dấu để tìm "husky", "Mũm" hay "mum" đều ra
const normalize = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

// Tuổi tính từ ngày sinh: "2 tuổi 3 tháng", "5 tháng", "Dưới 1 tháng"
function ageText(birth: string) {
  const [y = 1970, m = 1, d = 1] = dateOnly(birth).split("-").map(Number);
  const born = new Date(y, m - 1, d);
  const now = new Date();
  let months = (now.getFullYear() - born.getFullYear()) * 12 + (now.getMonth() - born.getMonth());
  if (now.getDate() < born.getDate()) months -= 1;
  if (months < 1) return "Dưới 1 tháng";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (!years) return `${rest} tháng`;
  return rest ? `${years} tuổi ${rest} tháng` : `${years} tuổi`;
}

// Hết thời gian chờ thì báo lỗi thay vì treo mãi
const withTimeout = <T,>(promise: Promise<T>, ms: number) =>
  Promise.race([
    promise,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ]);

function PetsPage() {
  const { user, loading } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [species, setSpecies] = useState("all");
  const [editing, setEditing] = useState<Pet | "new" | null>(null);

  const isCustomer = user?.role === "CUSTOMER";
  const {
    data: pets = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["my-pets", user?.id],
    enabled: isCustomer,
    queryFn: () => api.get<Pet[]>("/me/pets"),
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
          <div
            data-reveal
            className="mx-auto mt-4 flex max-w-lg flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-12 text-center"
          >
            <img
              src="/petcare-images/png/rong-01-chua-co-thu-cung.png"
              alt="Chưa có bé cưng nào trong danh sách"
              width={240}
              height={180}
              loading="lazy"
              className="h-36 w-auto"
            />
            <p className="mt-5 font-display text-xl font-bold tracking-[-0.01em]">
              Bạn chưa thêm bé cưng nào
            </p>
            <p className="mt-2 max-w-[40ch] text-sm leading-[1.65] text-muted-foreground">
              Thêm bé để đặt lịch khám và theo dõi hồ sơ sức khỏe của bé.
            </p>
            <Button className="mt-6 h-11 gap-2 rounded-xl px-6" onClick={() => setEditing("new")}>
              <Plus className="size-4" />
              Thêm bé đầu tiên
            </Button>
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
      className={`group flex h-full flex-col overflow-hidden rounded-3xl bg-card shadow-[0_16px_40px_-32px_rgb(0_0_0/0.5)] ring-1 ring-border transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-[0_28px_56px_-32px_rgb(0_0_0/0.55)] motion-reduce:hover:translate-y-0 ${base}`}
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
          <h2 className="truncate font-display text-xl font-bold tracking-[-0.01em]">{pet.name}</h2>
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

        <div className="mt-auto flex gap-2 pt-5">
          <Button variant="outline" className="h-11 flex-1 gap-2 rounded-xl" onClick={onEdit}>
            <Pencil className="size-4" />
            Sửa thông tin
          </Button>
        </div>
      </div>
    </article>
  );
}

function PetFormView({ pet, onDone }: { pet: Pet | null; onDone: () => void }) {
  const [form, setForm] = useState<PetForm>(
    pet
      ? {
          name: pet.name,
          species: pet.species,
          breed: pet.breed ?? "",
          gender: pet.gender ?? "MALE",
          birth_date: dateOnly(pet.birth_date),
          weight_kg: pet.weight_kg ? String(Number(pet.weight_kg)) : "",
          identifying_marks: pet.identifying_marks ?? "",
          is_neutered: !!pet.is_neutered,
          note: pet.note ?? "",
        }
      : empty,
  );
  const [photo, setPhoto] = useState<File | null>(null);
  const [existingPhoto, setExistingPhoto] = useState<string | null>(pet?.avatar_url ?? null);
  const [saving, setSaving] = useState(false);
  const today = todayVN();

  // Thu nhỏ ảnh rồi tải lên qua POST /uploads/image?folder=pets, trả về URL ảnh
  const uploadPhoto = async (file: File): Promise<{ url: string } | { error: string }> => {
    try {
      const blob = await shrinkPhoto(file);
      const ext = blob.type === "image/webp" ? "webp" : "jpg";
      const shrunk = new File([blob], `be-cung.${ext}`, { type: blob.type });
      return { url: await withTimeout(uploadImage(shrunk, "pets"), 30_000) };
    } catch (error) {
      if (error instanceof ApiError) return { error: error.message };
      return {
        error:
          error instanceof Error && error.message === "timeout"
            ? "Tải ảnh quá lâu, bạn kiểm tra mạng rồi thử lại nhé."
            : "Không đọc được ảnh này, bạn chọn ảnh khác nhé.",
      };
    }
  };

  const save = async () => {
    if (!form.name.trim()) {
      toast.error("Bạn nhập tên bé nhé.");
      return;
    }
    if (!form.species.trim()) {
      toast.error("Bạn nhập loài của bé nhé.");
      return;
    }
    setSaving(true);
    let photoUrl = existingPhoto;
    if (photo) {
      const result = await uploadPhoto(photo);
      if ("error" in result) {
        setSaving(false);
        toast.error(result.error);
        return;
      }
      photoUrl = result.url;
    }

    const body: PetInput = {
      name: form.name.trim(),
      species: form.species.trim(),
      gender: form.gender,
      isNeutered: form.is_neutered,
    };
    if (form.breed.trim()) body.breed = form.breed.trim();
    if (form.birth_date) body.birthDate = form.birth_date;
    if (form.weight_kg) body.weightKg = Number(form.weight_kg);
    if (form.identifying_marks.trim()) body.identifyingMarks = form.identifying_marks.trim();
    if (form.note.trim()) body.note = form.note.trim();
    if (photoUrl) body.avatarUrl = photoUrl;

    try {
      if (pet) await api.put<Pet>(`/me/pets/${pet.id}`, body);
      else await api.post<Pet>("/me/pets", body);
      toast.success(pet ? `Đã cập nhật thông tin bé ${body.name}` : `Đã thêm bé ${body.name}`);
      onDone();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div>
        <DialogTitle className="font-display text-xl font-bold">
          {pet ? `Sửa thông tin bé ${pet.name}` : "Thêm thú cưng"}
        </DialogTitle>
        <DialogDescription className="mt-2">
          Thông tin giúp bác sĩ chăm bé tốt hơn khi đến khám.
        </DialogDescription>
      </div>

      <PetPhotoPicker
        file={photo}
        onChange={setPhoto}
        existingUrl={existingPhoto}
        onRemoveExisting={() => setExistingPhoto(null)}
      />

      <div className="space-y-2">
        <Label htmlFor="p-name">Tên bé</Label>
        <Input
          id="p-name"
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="h-11 rounded-xl"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="p-species">Loài</Label>
          <Input
            id="p-species"
            list="p-species-list"
            required
            value={form.species}
            onChange={(e) => setForm({ ...form, species: e.target.value })}
            className="h-11 rounded-xl"
          />
          <datalist id="p-species-list">
            {SPECIES_SUGGESTIONS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-gender">Giới tính</Label>
          <Select
            value={form.gender}
            onValueChange={(v) => setForm({ ...form, gender: v as PetForm["gender"] })}
          >
            <SelectTrigger id="p-gender" className="h-11 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MALE">Đực</SelectItem>
              <SelectItem value="FEMALE">Cái</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="p-breed">Giống</Label>
        <Input
          id="p-breed"
          value={form.breed}
          onChange={(e) => setForm({ ...form, breed: e.target.value })}
          className="h-11 rounded-xl"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="p-birth">Ngày sinh</Label>
          <Input
            id="p-birth"
            type="date"
            max={today}
            value={form.birth_date}
            onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
            className="h-11 rounded-xl"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-weight">Cân nặng (kg)</Label>
          <Input
            id="p-weight"
            type="number"
            min="0"
            step="0.1"
            value={form.weight_kg}
            onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
            className="h-11 rounded-xl"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="p-marks">Đặc điểm nhận dạng</Label>
        <Input
          id="p-marks"
          value={form.identifying_marks}
          placeholder="Màu lông, vết bớt, vòng cổ…"
          onChange={(e) => setForm({ ...form, identifying_marks: e.target.value })}
          className="h-11 rounded-xl"
        />
      </div>
      <label
        className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-2 transition-colors hover:bg-secondary/60 ${quick}`}
      >
        <input
          type="checkbox"
          className={`size-5 accent-[var(--primary)] ${focusRing}`}
          checked={form.is_neutered}
          onChange={(e) => setForm({ ...form, is_neutered: e.target.checked })}
        />
        <span className="text-sm font-semibold">Bé đã triệt sản</span>
      </label>
      <div className="space-y-2">
        <Label htmlFor="p-notes">Ghi chú</Label>
        <Textarea
          id="p-notes"
          value={form.note}
          placeholder="Tính cách, dị ứng, bệnh nền…"
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          className="rounded-xl"
        />
      </div>

      <Button type="submit" className="h-12 w-full rounded-xl" disabled={saving} aria-busy={saving}>
        {saving
          ? photo
            ? "Đang tải ảnh lên…"
            : "Đang lưu…"
          : pet
            ? "Lưu thay đổi"
            : "Thêm thú cưng"}
      </Button>
    </form>
  );
}
