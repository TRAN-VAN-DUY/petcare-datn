import type { CSSProperties } from "react";
import {
  Cake,
  Fingerprint,
  Mars,
  NotebookPen,
  PawPrint,
  Pencil,
  Scale,
  ShieldCheck,
  Venus,
} from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { ageText, dateOnly } from "@/FE/components/customer/pet-form";
import type { Pet } from "@/FE/types";
import { formatApiDate } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";

/** Khung thông tin bé ở đầu trang chi tiết: ảnh, loài, giống, tuổi, cân nặng, ghi chú */
export function PetProfile({ pet, onEdit }: { pet: Pet; onEdit: () => void }) {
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
