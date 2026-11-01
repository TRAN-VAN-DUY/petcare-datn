import { useState } from "react";
import { Check, ChevronDown, Search, Users } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/FE/components/ui/popover";
import { cn } from "@/FE/lib/utils";
import { fieldClass, focusRing, quick } from "@/FE/components/admin/admin-ui";
import { fold } from "./fold";

/** Ô chọn bác sĩ / y tá có tìm kiếm (tìm không phân biệt dấu, chọn bằng phím mũi tên) */
export function PersonPicker({
  label,
  people,
  value,
  onChange,
}: {
  label: string;
  people: { id: number; name: string }[];
  value: number;
  onChange: (id: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const selected = people.find((p) => p.id === value);
  const matches = people.filter((p) => fold(p.name).includes(fold(query.trim())));
  const pick = (id: number) => {
    onChange(id);
    setOpen(false);
  };

  return (
    // Ô chọn có tìm kiếm: gọn khi có nhiều người
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setQuery("");
        setCursor(
          Math.max(
            0,
            people.findIndex((p) => p.id === value),
          ),
        );
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${selected?.name ?? ""}`}
          className={cn(
            fieldClass,
            "flex w-full cursor-pointer items-center gap-2 text-left font-semibold",
          )}
        >
          <Users className="size-4 shrink-0 text-primary" aria-hidden />
          <span className="min-w-0 flex-1 truncate">{selected?.name}</span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              quick,
              open && "rotate-180",
            )}
            aria-hidden
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(20rem,calc(100vw-2rem))] p-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setCursor((c) => Math.min(c + 1, matches.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCursor((c) => Math.max(c - 1, 0));
              } else if (e.key === "Enter" && matches[cursor]) {
                e.preventDefault();
                pick(matches[cursor].id);
              }
            }}
            placeholder="Gõ tên để tìm…"
            aria-label={`Tìm trong danh sách ${label.toLowerCase()}`}
            aria-controls="person-options"
            className={cn(fieldClass, "pl-9 text-sm")}
          />
        </div>
        <ul
          id="person-options"
          role="listbox"
          aria-label={label}
          className="mt-2 max-h-72 space-y-0.5 overflow-y-auto [scrollbar-width:thin]"
        >
          {matches.length === 0 ? (
            <li className="px-3 py-4 text-center text-sm text-muted-foreground">
              Không tìm thấy ai khớp "{query.trim()}"
            </li>
          ) : (
            matches.map((p, i) => {
              const active = p.id === value;
              return (
                <li key={p.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onClick={() => pick(p.id)}
                    onMouseEnter={() => setCursor(i)}
                    className={cn(
                      "flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm transition-colors",
                      quick,
                      focusRing,
                      i === cursor ? "bg-secondary" : "",
                      active ? "font-semibold text-primary" : "text-foreground",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                    {active && <Check className="size-4 shrink-0" aria-hidden />}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
