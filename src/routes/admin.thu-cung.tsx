import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PawPrint, SearchX } from "lucide-react";
import type { Pet } from "@/FE/types";
import {
  APPT_STATUS,
  PET_GENDER,
  SPECIES,
  formatApiDate,
  formatApiDateTime,
  formatVND,
} from "@/FE/lib/format";
import { useAdminPets, usePetDetail } from "@/FE/hooks/queries/use-admin";
import { useDebounced } from "@/FE/hooks/use-debounced";
import { cn } from "@/FE/lib/utils";
import {
  APPOINTMENT_TONE,
  AdminButton,
  AdminDialog,
  DataTable,
  Pagination,
  usePaged,
  EmptyState,
  FilterSelect,
  ErrorBlock,
  InfoRow,
  LoadingBlock,
  PageHeader,
  Panel,
  SearchBox,
  StatusPill,
  tdClass,
  thClass,
  TableEmptyRow,
  ClearFiltersButton,
  sttThClass,
  SttCell,
  trClass,
  rowProps,
} from "@/FE/components/admin/admin-ui";

/** Loài do khách tự gõ ("chó", "Chó "…): gom về một cách viết để lọc và đếm */
const speciesKey = (s: string) => s.trim().toLocaleLowerCase("vi");
const speciesLabel = (s: string) => {
  const t = s.trim();
  return t ? t.charAt(0).toLocaleUpperCase("vi") + t.slice(1) : "Chưa ghi loài";
};

export const Route = createFileRoute("/admin/thu-cung")({
  component: PetsPage,
});

function PetsPage() {
  const [keyword, setKeyword] = useState("");
  const [species, setSpecies] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const { data, isLoading, isError, refetch, isPlaceholderData } = useAdminPets(
    useDebounced(keyword),
  );
  const all = useMemo(() => data ?? [], [data]);

  // Luôn hiện đủ các loài trong danh sách chọn ở form thú cưng (SPECIES), loài chưa có bé nào ghi (0).
  // Loài khách gõ khác danh sách thì thêm vào cuối. Sắp theo số bé, nhiều nhất lên đầu.
  const speciesOptions = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>(
      Object.values(SPECIES).map((s) => [speciesKey(s), { label: s, count: 0 }]),
    );
    for (const p of all) {
      const key = speciesKey(p.species ?? "");
      const cur = counts.get(key);
      if (cur) cur.count += 1;
      else counts.set(key, { label: speciesLabel(p.species ?? ""), count: 1 });
    }
    return [
      { value: "", label: "Mọi loài", count: all.length },
      ...[...counts.entries()]
        .sort((a, b) => b[1].count - a[1].count)
        .map(([value, o]) => ({ value, label: o.label, count: o.count })),
    ];
  }, [all]);

  const list = species ? all.filter((p) => speciesKey(p.species ?? "") === species) : all;
  const paged = usePaged(list, 20, species);
  const filtered = !!(keyword || species);
  /** Xoá hết bộ lọc một lần để xem tất cả */
  const clearFilters = () => {
    setKeyword("");
    setSpecies("");
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Thú cưng" />

      <Panel bodyClassName="flex flex-wrap items-center gap-4">
        <SearchBox
          value={keyword}
          onChange={setKeyword}
          label="Tìm thú cưng"
          placeholder="Tên bé, tên chủ nuôi"
          className="lg:max-w-md"
        />
        <FilterSelect
          label="Loài"
          className="min-w-[240px]"
          value={species}
          onChange={setSpecies}
          options={speciesOptions}
        />
        <span className="ml-auto text-sm text-muted-foreground">{list.length} bé cưng</span>
        <ClearFiltersButton active={filtered} onClear={clearFilters} />
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {isLoading ? (
          <LoadingBlock />
        ) : isError ? (
          <ErrorBlock onRetry={() => void refetch()} />
        ) : list.length === 0 && !filtered ? (
          <EmptyState
            icon={filtered ? SearchX : PawPrint}
            title={filtered ? "Không tìm thấy bé cưng" : "Chưa có bé cưng nào"}
          />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={760} scrollKey={paged.page} busy={isPlaceholderData}>
              <thead>
                <tr>
                  <th className={sttThClass}>STT</th>
                  <th className={thClass}>Bé cưng</th>
                  <th className={thClass}>Loài</th>
                  <th className={thClass}>Giống</th>
                  <th className={thClass}>Giới tính</th>
                  <th className={thClass}>Chủ nuôi</th>
                  <th className={thClass}>
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.items.length === 0 && (
                  <TableEmptyRow
                    colSpan={7}
                    icon={SearchX}
                    title={"Không tìm thấy bé cưng"}
                    onClear={filtered ? clearFilters : undefined}
                  />
                )}
                {paged.items.map((p, i) => (
                  <tr
                    key={p.id}
                    {...rowProps(() => setOpenId(p.id))}
                    className={cn(trClass, "cursor-pointer")}
                  >
                    <SttCell n={paged.offset + i + 1} />
                    <td className={tdClass}>
                      <div className="flex items-center gap-2">
                        <PetAvatar pet={p} />
                        <span className="font-semibold">{p.name}</span>
                      </div>
                    </td>
                    <td className={tdClass}>{p.species ? speciesLabel(p.species) : "—"}</td>
                    <td className={cn(tdClass, "text-muted-foreground")}>{p.breed || "—"}</td>
                    <td className={tdClass}>{PET_GENDER[p.gender] ?? "—"}</td>
                    <td className={tdClass}>
                      {p.owner_name ?? "—"}
                      {p.owner_email && (
                        <span className="block text-xs text-muted-foreground">{p.owner_email}</span>
                      )}
                    </td>
                    <td className={cn(tdClass, "text-right")}>
                      <AdminButton variant="secondary" onClick={() => setOpenId(p.id)}>
                        Hồ sơ
                      </AdminButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination {...paged} />
          </div>
        )}
      </Panel>

      {openId !== null && <PetDialog id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function PetAvatar({ pet, size = 40 }: { pet: Pet; size?: number }) {
  return pet.avatar_url ? (
    <img
      src={pet.avatar_url}
      alt={`Ảnh bé ${pet.name}`}
      width={size}
      height={size}
      loading="lazy"
      className="shrink-0 rounded-xl object-cover"
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      className="grid shrink-0 place-items-center rounded-xl bg-accent text-primary"
      style={{ width: size, height: size }}
    >
      <PawPrint className="size-4" aria-hidden />
    </span>
  );
}

function PetDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, isLoading, isError, refetch } = usePetDetail(id);
  const pet = data?.pet;
  const appts = data?.appointments ?? [];

  return (
    <AdminDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={pet ? `Hồ sơ bé ${pet.name}` : "Hồ sơ bé cưng"}
      wide
    >
      {isLoading ? (
        <LoadingBlock />
      ) : isError || !pet ? (
        <ErrorBlock onRetry={() => void refetch()} />
      ) : (
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <div>
            <div className="flex items-center gap-4">
              <PetAvatar pet={pet} size={64} />
              <div>
                <p className="font-display text-lg font-bold">{pet.name}</p>
                <p className="text-sm text-muted-foreground">
                  {pet.species}
                  {pet.breed ? ` · ${pet.breed}` : ""}
                </p>
              </div>
            </div>
            <dl className="mt-4">
              <InfoRow label="Giới tính">{PET_GENDER[pet.gender] ?? "—"}</InfoRow>
              <InfoRow label="Ngày sinh">
                {pet.birth_date ? formatApiDate(pet.birth_date) : "—"}
              </InfoRow>
              <InfoRow label="Cân nặng">{pet.weight_kg ? `${pet.weight_kg} kg` : "—"}</InfoRow>
              <InfoRow label="Triệt sản">{pet.is_neutered ? "Đã triệt sản" : "Chưa"}</InfoRow>
              <InfoRow label="Đặc điểm nhận dạng">{pet.identifying_marks || "—"}</InfoRow>
              <InfoRow label="Chủ nuôi">{pet.owner_name ?? "—"}</InfoRow>
              <InfoRow label="Email">{pet.owner_email ?? "—"}</InfoRow>
              <InfoRow label="Điện thoại">{pet.owner_phone || "—"}</InfoRow>
            </dl>
            {pet.note && <p className="mt-4 rounded-xl bg-secondary p-4 text-sm">{pet.note}</p>}
          </div>
          <div>
            <p className="admin-label text-muted-foreground">Lịch sử dùng dịch vụ</p>
            {appts.length === 0 ? (
              <p className="mt-2 rounded-xl bg-secondary p-4 text-sm text-muted-foreground">
                Bé chưa có lịch hẹn nào.
              </p>
            ) : (
              <ol className="mt-2 space-y-2">
                {appts.map((a) => (
                  <li key={a.id} className="rounded-xl border border-border p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold tabular-nums">
                        {formatApiDateTime(a.start_at)}
                      </p>
                      <StatusPill tone={APPOINTMENT_TONE[a.status] ?? "neutral"}>
                        {APPT_STATUS[a.status] ?? a.status}
                      </StatusPill>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">
                      #{a.id} · {a.doctor_name} · {a.total_duration} phút ·{" "}
                      {formatVND(a.total_amount)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </AdminDialog>
  );
}
