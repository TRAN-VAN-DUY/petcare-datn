import type { LucideIcon } from "lucide-react";

/** Ô số liệu trong phần tóm tắt hồ sơ khám (số lần khám, lần gần nhất, cân nặng) */
export function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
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
