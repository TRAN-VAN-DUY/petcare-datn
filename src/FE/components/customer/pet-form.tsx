import { useState } from "react";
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
import { DialogDescription, DialogTitle } from "@/FE/components/ui/dialog";
import { ApiError, errorMessage } from "@/FE/lib/errors";
import { useSavePetMutation } from "@/FE/hooks/queries/use-customer";
import { useUploadImage } from "@/FE/hooks/use-upload-image";
import type { Pet, PetInput } from "@/FE/types";
import { SPECIES, todayVN } from "@/FE/lib/format";
import { PetPhotoPicker, shrinkPhoto } from "@/FE/components/customer/pet-photo-picker";

// Form thêm / sửa bé cưng, dùng ở trang Thú cưng của tôi và trang chi tiết từng bé

// Token "quick" 200ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// API lưu loài bằng tên tiếng Việt (ví dụ "Chó"); danh sách chọn lấy từ SPECIES như nhánh hang
const SPECIES_OPTIONS = Object.values(SPECIES);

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
export const dateOnly = (value: string | null) => (value ? value.slice(0, 10) : "");

// Tuổi tính từ ngày sinh: "2 tuổi 3 tháng", "5 tháng", "Dưới 1 tháng"
export function ageText(birth: string) {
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

export function PetFormView({ pet, onDone }: { pet: Pet | null; onDone: () => void }) {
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
  const upload = useUploadImage();
  const savePet = useSavePetMutation();
  const today = todayVN();

  // Thu nhỏ ảnh rồi tải lên qua POST /uploads/image?folder=pets, trả về URL ảnh
  const uploadPhoto = async (file: File): Promise<{ url: string } | { error: string }> => {
    try {
      const blob = await shrinkPhoto(file);
      const ext = blob.type === "image/webp" ? "webp" : "jpg";
      const shrunk = new File([blob], `be-cung.${ext}`, { type: blob.type });
      return {
        url: await withTimeout(upload.mutateAsync({ file: shrunk, folder: "pets" }), 30_000),
      };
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
      await savePet.mutateAsync({ petId: pet?.id, body });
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
          <Select value={form.species} onValueChange={(v) => setForm({ ...form, species: v })}>
            <SelectTrigger id="p-species" className="h-11 rounded-xl">
              <SelectValue placeholder="Chọn loài" />
            </SelectTrigger>
            <SelectContent>
              {/* Bé cũ có loài ngoài danh sách thì vẫn giữ để không mất dữ liệu khi sửa */}
              {(SPECIES_OPTIONS.includes(form.species) || !form.species
                ? SPECIES_OPTIONS
                : [form.species, ...SPECIES_OPTIONS]
              ).map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
