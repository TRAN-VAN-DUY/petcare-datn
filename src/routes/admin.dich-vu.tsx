import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { FolderPlus, PackageSearch, Pencil, Plus, Star, SearchX } from "lucide-react";
import type { Service } from "@/FE/types";
import { formatVND } from "@/FE/lib/format";
import { useAdminServices, useCategories } from "@/FE/hooks/queries/use-admin";
import { useDebounced } from "@/FE/hooks/use-debounced";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  DataTable,
  Pagination,
  usePaged,
  EmptyState,
  ErrorBlock,
  IconButton,
  LoadingBlock,
  PageHeader,
  Panel,
  SearchBox,
  StatusPill,
  fieldClass,
  tdClass,
  thClass,
  TableEmptyRow,
  ClearFiltersButton,
  sttThClass,
  SttCell,
  trClass,
  rowProps,
} from "@/FE/components/admin/admin-ui";
import { CategoryDialog } from "@/FE/components/admin/dich-vu/category-dialog";
import { ServiceDialog } from "@/FE/components/admin/dich-vu/service-dialog";

export const Route = createFileRoute("/admin/dich-vu")({
  component: ServicesPage,
});

function ServicesPage() {
  const [keyword, setKeyword] = useState("");
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [editing, setEditing] = useState<Service | "new" | null>(null);
  const [addingCategory, setAddingCategory] = useState(false);

  const { data: categories } = useCategories();
  const { data, isLoading, isError, refetch, isPlaceholderData } = useAdminServices({
    keyword: useDebounced(keyword),
    categoryId,
  });
  const list = data ?? [];
  const paged = usePaged(list);
  const filtered = !!(keyword || categoryId);
  /** Xoá hết bộ lọc một lần để xem tất cả */
  const clearFilters = () => {
    setKeyword("");
    setCategoryId("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dịch vụ"
        actions={
          <>
            <AdminButton
              variant="secondary"
              icon={FolderPlus}
              onClick={() => setAddingCategory(true)}
            >
              Thêm loại
            </AdminButton>
            <AdminButton icon={Plus} onClick={() => setEditing("new")}>
              Thêm dịch vụ
            </AdminButton>
          </>
        }
      />

      <Panel bodyClassName="flex flex-wrap items-center gap-4">
        <SearchBox
          value={keyword}
          onChange={setKeyword}
          label="Tìm dịch vụ"
          placeholder="Tên dịch vụ"
          className="lg:max-w-md"
        />
        <label htmlFor="svc-cat" className="sr-only">
          Loại dịch vụ
        </label>
        <select
          id="svc-cat"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : "")}
          className={cn(fieldClass, "w-full sm:w-auto sm:min-w-56 sm:flex-1")}
        >
          <option value="">Mọi loại dịch vụ</option>
          {(categories ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <span className="text-sm text-muted-foreground">{list.length} dịch vụ</span>
        <ClearFiltersButton active={filtered} onClear={clearFilters} />
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {isLoading ? (
          <LoadingBlock />
        ) : isError ? (
          <ErrorBlock onRetry={() => void refetch()} />
        ) : list.length === 0 && !filtered ? (
          <EmptyState
            icon={PackageSearch}
            title={filtered ? "Không có dịch vụ khớp bộ lọc" : "Chưa có dịch vụ nào"}
            action={
              !filtered && (
                <AdminButton icon={Plus} onClick={() => setEditing("new")}>
                  Thêm dịch vụ
                </AdminButton>
              )
            }
          />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={1180} scrollKey={paged.page} busy={isPlaceholderData}>
              <thead>
                <tr>
                  <th className={sttThClass}>STT</th>
                  <th className={thClass}>Tên dịch vụ</th>
                  <th className={thClass}>Mô tả</th>
                  <th className={thClass}>Loại</th>
                  <th className={cn(thClass, "text-right")}>Thời lượng</th>
                  <th className={cn(thClass, "text-right")}>Giá</th>
                  <th className={thClass}>Đánh giá</th>
                  <th className={thClass}>Trạng thái</th>
                  <th className={thClass}>
                    <span className="sr-only">Sửa</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.items.length === 0 && (
                  <TableEmptyRow
                    colSpan={9}
                    icon={SearchX}
                    title={"Không có dịch vụ khớp bộ lọc"}
                    onClear={filtered ? clearFilters : undefined}
                  />
                )}
                {paged.items.map((s, i) => (
                  <tr
                    key={s.id}
                    {...rowProps(() => setEditing(s))}
                    className={cn(
                      trClass,
                      "cursor-pointer",
                      s.status === "INACTIVE" && "text-muted-foreground",
                    )}
                  >
                    <SttCell n={paged.offset + i + 1} />
                    <td className={tdClass}>
                      <div className="flex items-center gap-2">
                        {s.image_url ? (
                          <img
                            src={s.image_url}
                            alt={`Ảnh dịch vụ ${s.name}`}
                            width={48}
                            height={40}
                            loading="lazy"
                            className="h-10 w-12 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <span
                            className="h-10 w-12 shrink-0 rounded-lg bg-secondary"
                            aria-hidden
                          />
                        )}
                        <div className="min-w-0">
                          <span className="font-semibold">{s.name}</span>
                          {!!s.is_featured && (
                            <span className="mt-1 block">
                              <StatusPill tone="accent">Nổi bật</StatusPill>
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    {/* Mô tả cột riêng, tối đa 2 dòng; đầy đủ xem trong hộp sửa dịch vụ */}
                    <td className={cn(tdClass, "min-w-[280px] max-w-[420px]")}>
                      {s.description ? (
                        <p
                          title={s.description}
                          className="line-clamp-2 text-xs leading-5 text-muted-foreground"
                        >
                          {s.description}
                        </p>
                      ) : (
                        <span className="text-xs text-muted-foreground">Chưa có mô tả</span>
                      )}
                    </td>
                    <td className={tdClass}>{s.category_name}</td>
                    <td className={cn(tdClass, "text-right tabular-nums")}>
                      {s.duration_minutes} phút
                    </td>
                    <td className={cn(tdClass, "text-right font-semibold tabular-nums")}>
                      {formatVND(s.price)}
                    </td>
                    <td className={cn(tdClass, "whitespace-nowrap tabular-nums")}>
                      {s.rating_count > 0 ? (
                        <span className="inline-flex items-center gap-2">
                          <Star className="size-4 fill-warning text-warning" aria-hidden />
                          {s.rating_avg}
                          <span className="text-xs text-muted-foreground">({s.rating_count})</span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Chưa có</span>
                      )}
                    </td>
                    <td className={tdClass}>
                      <StatusPill tone={s.status === "ACTIVE" ? "accent" : "neutral"}>
                        {s.status === "ACTIVE" ? "Đang cung cấp" : "Ngừng cung cấp"}
                      </StatusPill>
                    </td>
                    <td className={cn(tdClass, "text-right")}>
                      <IconButton
                        icon={Pencil}
                        label={`Sửa ${s.name}`}
                        onClick={() => setEditing(s)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination {...paged} />
          </div>
        )}
      </Panel>

      {editing && (
        <ServiceDialog
          service={editing === "new" ? null : editing}
          categories={categories ?? []}
          onClose={() => setEditing(null)}
        />
      )}
      {addingCategory && <CategoryDialog onClose={() => setAddingCategory(false)} />}
    </div>
  );
}
