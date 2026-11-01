import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/FE/lib/errors";
import { useCreateCategoryMutation } from "@/FE/hooks/queries/use-admin";
import { AdminButton, AdminDialog, Field, fieldClass } from "@/FE/components/admin/admin-ui";

/** Hộp thoại thêm loại dịch vụ */
export function CategoryDialog({ onClose }: { onClose: () => void }) {
  const create = useCreateCategoryMutation();
  const saving = create.isPending;
  const [name, setName] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Bạn nhập tên loại dịch vụ.");
      return;
    }
    try {
      await create.mutateAsync(name.trim());
      toast.success("Đã thêm loại dịch vụ");
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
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
