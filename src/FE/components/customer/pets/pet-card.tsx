import { Link } from "@tanstack/react-router";
import {
  Cake,
  ChevronRight,
  Mars,
  NotebookPen,
  PawPrint,
  Pencil,
  Scale,
  Venus,
} from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { ageText, dateOnly } from "@/FE/components/customer/pet-form";
import type { Pet } from "@/FE/types";
import { formatApiDate } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";

// Token "quick" 200ms và "base" 300ms
const quick = "duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const base = "duration-300 ease-[cubic-bezier(.3,0,.1,1)] motion-reduce:transition-none";

/** Thẻ một bé trong trang Thú cưng của tôi: ảnh, loài, tuổi, cân nặng, nút sửa */
export function PetCard({ pet, onEdit }: { pet: Pet; onEdit: () => void }) {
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
