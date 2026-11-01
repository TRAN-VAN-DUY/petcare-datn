import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FolderPlus, PackageSearch, Pencil, Plus, Star } from "lucide-react";
import { http } from "@/FE/services/http-client";
import { errorMessage } from "@/FE/lib/errors";
import type { Category, Service } from "@/FE/types";
import { formatVND } from "@/FE/lib/format";
import { useAdminRefresh, useAdminServices, useCategories } from "@/FE/hooks/queries/use-admin";
import { useDebounced } from "@/FE/hooks/use-debounced";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  AdminDialog,
  DataTable,
  Pagination,
  usePaged,
  EmptyState,
  ErrorBlock,
  Field,
  IconButton,
  LoadingBlock,
  PageHeader,
  Panel,
  SearchBox,
  StatusPill,
  fieldClass,
  focusRing,
  quick,
  tdClass,
  thClass,
  trClass,
  rowProps,
} from "@/FE/components/admin/admin-ui";
import { ImageUpload } from "@/FE/components/admin/image-upload";

export const Route = createFileRoute("/admin/dich-vu")({
  component: ServicesPage,
});

function ServicesPage() {
  const [keyword, setKeyword] = useState("");
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [editing, setEditing] = useState<Service | "new" | null>(null);
  const [addingCategory, setAddingCategory] = useState(false);

  const { data: categories } = useCategories();
  const { data, isLoading, isError, refetch } = useAdminServices({
    keyword: useDebounced(keyword),
    categoryId,
  });
  const list = data ?? [];
  const paged = usePaged(list);
  const filtered = !!(keyword || categoryId);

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
        />
        <label htmlFor="svc-cat" className="sr-only">
          Loại dịch vụ
        </label>
        <select
          id="svc-cat"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : "")}
          className={cn(fieldClass, "w-full sm:w-64")}
        >
          <option value="">Mọi loại dịch vụ</option>
          {(categories ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <span className="text-sm text-muted-foreground">{list.length} dịch vụ</span>
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {isLoading ? (
          <LoadingBlock />
        ) : isError ? (
          <ErrorBlock onRetry={() => void refetch()} />
        ) : list.length === 0 ? (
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
            <DataTable minWidth={860} scrollKey={paged.page}>
              <thead>
                <tr>
                  <th className={thClass}>Dịch vụ</th>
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
                {paged.items.map((s) => (
                  <tr
                    key={s.id}
                    {...rowProps(() => setEditing(s))}
                    className={cn(
                      trClass,
                      "cursor-pointer",
                      s.status === "INACTIVE" && "text-muted-foreground",
                    )}
                  >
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
                            <span className="ml-2 align-middle">
                              <StatusPill tone="accent">Nổi bật</StatusPill>
                            </span>
                          )}
                          <span className="line-clamp-1 block max-w-[40ch] text-xs text-muted-foreground">
                            {s.description}
                          </span>
                        </div>
                      </div>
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

function ServiceDialog({
  service,
  categories,
  onClose,
}: {
  service: Service | null;
  categories: Category[];
  onClose: () => void;
}) {
  const refresh = useAdminRefresh();
  const [form, setForm] = useState({
    name: service?.name ?? "",
    categoryId: service ? String(service.category_id) : "",
    price: service ? String(service.price) : "",
    durationMinutes: service ? String(service.duration_minutes) : "30",
    description: service?.description ?? "",
    imageUrl: service?.image_url ?? "",
    isFeatured: !!service?.is_featured,
    status: service?.status ?? "ACTIVE",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const price = Number(form.price);
    const duration = Number(form.durationMinutes);
    if (!form.name.trim()) return setError("Bạn nhập tên dịch vụ.");
    if (!form.categoryId) return setError("Bạn chọn loại dịch vụ.");
    if (!Number.isInteger(price) || price < 0) return setError("Giá phải là số nguyên không âm.");
    if (!Number.isInteger(duration) || duration <= 0)
      return setError("Thời lượng phải là số phút lớn hơn 0.");
    setError("");
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      categoryId: Number(form.categoryId),
      description: form.description.trim(),
      price,
      durationMinutes: duration,
      imageUrl: form.imageUrl || undefined,
      isFeatured: form.isFeatured,
      status: form.status,
    };
    try {
      if (service) await http.put(`/admin/services/${service.id}`, payload);
      else await http.post("/admin/services", payload);
      refresh("services", "public-services", "public-home");
      toast.success(
        service ? "Đã lưu dịch vụ. Lịch hẹn đã tạo vẫn giữ giá cũ." : "Đã thêm dịch vụ",
      );
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={service ? `Sửa “${service.name}”` : "Thêm dịch vụ"}
      wide
    >
      <form onSubmit={(e) => void submit(e)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Tên dịch vụ" htmlFor="svc-name" className="sm:col-span-2">
          <input
            id="svc-name"
            className={fieldClass}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            autoFocus
          />
        </Field>
        <Field label="Loại dịch vụ" htmlFor="svc-category">
          <select
            id="svc-category"
            className={fieldClass}
            value={form.categoryId}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
          >
            <option value="" disabled>
              Chọn loại
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Trạng thái" htmlFor="svc-status">
          <select
            id="svc-status"
            className={fieldClass}
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as "ACTIVE" | "INACTIVE" })}
          >
            <option value="ACTIVE">Đang cung cấp</option>
            <option value="INACTIVE">Ngừng cung cấp</option>
          </select>
        </Field>
        <Field label="Giá (đồng)" htmlFor="svc-price">
          <input
            id="svc-price"
            type="number"
            inputMode="numeric"
            min={0}
            step={1000}
            className={fieldClass}
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
          />
        </Field>
        <Field label="Thời lượng (phút)" htmlFor="svc-duration">
          <input
            id="svc-duration"
            type="number"
            inputMode="numeric"
            min={5}
            step={5}
            className={fieldClass}
            value={form.durationMinutes}
            onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
          />
        </Field>
        <Field label="Mô tả" htmlFor="svc-desc" className="sm:col-span-2">
          <textarea
            id="svc-desc"
            rows={3}
            className={cn(fieldClass, "py-2")}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>
        <div className="sm:col-span-2">
          <ImageUpload
            label="Ảnh dịch vụ"
            folder="services"
            value={form.imageUrl}
            onChange={(imageUrl) => setForm({ ...form, imageUrl })}
            alt={`Ảnh dịch vụ ${form.name}`}
          />
        </div>
        <label
          className={cn(
            "flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-2 hover:bg-secondary sm:col-span-2",
            quick,
          )}
        >
          <input
            type="checkbox"
            className={cn("size-5 accent-[var(--primary)]", focusRing)}
            checked={form.isFeatured}
            onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
          />
          <span className="text-sm font-semibold">Hiện ở trang chủ (dịch vụ nổi bật)</span>
        </label>
        {error && (
          <p role="alert" className="text-sm font-semibold text-destructive sm:col-span-2">
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 pt-2 sm:col-span-2 sm:flex-row sm:justify-end">
          <AdminButton variant="secondary" onClick={onClose}>
            Huỷ
          </AdminButton>
          <AdminButton type="submit" loading={saving}>
            {service ? "Lưu thay đổi" : "Thêm dịch vụ"}
          </AdminButton>
        </div>
      </form>
    </AdminDialog>
  );
}

function CategoryDialog({ onClose }: { onClose: () => void }) {
  const refresh = useAdminRefresh();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Bạn nhập tên loại dịch vụ.");
      return;
    }
    setSaving(true);
    try {
      await http.post("/admin/categories", { name: name.trim() });
      refresh("public-categories");
      toast.success("Đã thêm loại dịch vụ");
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminDialog open onOpenChange={(o) => !o && onClose()} title="Thêm loại dịch vụ">
      <form onSubmit={(e) => void submit(e)} className="space-y-4">
        <Field
          label="Tên loại"
          htmlFor="cat-name"
          hint="Ví dụ: Khám bệnh, Tiêm phòng, Spa và làm đẹp."
        >
          <input
            id="cat-name"
            className={fieldClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </Field>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <AdminButton variant="secondary" onClick={onClose}>
            Huỷ
          </AdminButton>
          <AdminButton type="submit" loading={saving}>
            Thêm loại
          </AdminButton>
        </div>
      </form>
    </AdminDialog>
  );
}
