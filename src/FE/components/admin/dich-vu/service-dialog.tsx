import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/FE/lib/errors";
import type { Category, Service } from "@/FE/types";
import { useSaveServiceMutation } from "@/FE/hooks/queries/use-admin";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  AdminDialog,
  Field,
  fieldClass,
  focusRing,
  quick,
} from "@/FE/components/admin/admin-ui";
import { ImageUpload } from "@/FE/components/admin/image-upload";

/** Hộp thoại thêm / sửa dịch vụ (service = null là thêm mới) */
export function ServiceDialog({
  service,
  categories,
  onClose,
}: {
  service: Service | null;
  categories: Category[];
  onClose: () => void;
}) {
  const save = useSaveServiceMutation();
  const saving = save.isPending;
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
    const input = {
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
      await save.mutateAsync({ id: service?.id ?? null, input });
      toast.success(
        service ? "Đã lưu dịch vụ. Lịch hẹn đã tạo vẫn giữ giá cũ." : "Đã thêm dịch vụ",
      );
      onClose();
    } catch (err) {
      setError(errorMessage(err));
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
