import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/FE/lib/errors";
import type { AccountStatus, Role, User } from "@/FE/types";
import { ROLE_NAME } from "@/FE/lib/format";
import { useAuth } from "@/FE/hooks/useAuth";
import { useLookupUserMutation, useSaveStaffMutation } from "@/FE/hooks/queries/use-admin";
import { cn } from "@/FE/lib/utils";
import { AdminButton, AdminDialog, Field, fieldClass } from "@/FE/components/admin/admin-ui";
import { ImageUpload } from "@/FE/components/admin/image-upload";

const ROLES: Role[] = ["DOCTOR", "NURSE", "ADMIN", "CUSTOMER"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FormState = {
  email: string;
  fullName: string;
  phone: string;
  role: Role;
  status: AccountStatus;
  experienceYears: string;
  achievements: string;
  avatarUrl: string;
};

const fromUser = (u: User): FormState => ({
  email: u.email,
  fullName: u.full_name ?? "",
  phone: u.phone ?? "",
  role: u.role,
  status: u.status,
  experienceYears: u.experience_years != null ? String(u.experience_years) : "",
  achievements: u.achievements ?? "",
  avatarUrl: u.avatar_url ?? "",
});

/** Hộp thoại thêm / sửa tài khoản bác sĩ, y tá, quản trị viên (staff = null là thêm mới) */
export function StaffDialog({ staff, onClose }: { staff: User | null; onClose: () => void }) {
  const save = useSaveStaffMutation();
  const lookupUser = useLookupUserMutation();
  const saving = save.isPending;
  const { user: me } = useAuth();
  const isSelf = !!staff && staff.id === me?.id;
  const [form, setForm] = useState<FormState>(
    staff
      ? fromUser(staff)
      : {
          email: "",
          fullName: "",
          phone: "",
          role: "DOCTOR",
          status: "ACTIVE",
          experienceYears: "",
          achievements: "",
          avatarUrl: "",
        },
  );
  const [error, setError] = useState("");
  const [lookupNote, setLookupNote] = useState("");

  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  // Email đã có tài khoản (thường là khách đã đăng nhập) thì điền sẵn và báo sẽ đổi vai trò
  const lookup = async () => {
    const email = form.email.trim().toLowerCase();
    if (staff || !EMAIL.test(email)) return;
    try {
      const found = await lookupUser.mutateAsync(email);
      if (found) {
        setForm((f) => ({ ...fromUser(found), role: f.role === "CUSTOMER" ? "DOCTOR" : f.role }));
        setLookupNote(
          `Email này đã có tài khoản (${ROLE_NAME[found.role] ?? found.role}). Lưu lại sẽ đổi vai trò tài khoản đó.`,
        );
      } else setLookupNote("");
    } catch {
      setLookupNote("");
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const email = form.email.trim().toLowerCase();
    if (!staff && !EMAIL.test(email)) return setError("Email chưa đúng định dạng.");
    if (!form.fullName.trim()) return setError("Bạn nhập họ tên.");
    const years = form.experienceYears ? Number(form.experienceYears) : undefined;
    if (years !== undefined && (!Number.isInteger(years) || years < 0))
      return setError("Số năm kinh nghiệm phải là số nguyên không âm.");
    setError("");
    const doctorFields =
      form.role === "DOCTOR"
        ? {
            experienceYears: years,
            achievements: form.achievements.trim(),
            avatarUrl: form.avatarUrl || undefined,
          }
        : { avatarUrl: form.avatarUrl || undefined };
    try {
      if (staff) {
        await save.mutateAsync({
          id: staff.id,
          input: {
            fullName: form.fullName.trim(),
            phone: form.phone.trim() || undefined,
            role: form.role,
            status: form.status,
            ...doctorFields,
          },
        });
      } else {
        await save.mutateAsync({
          id: null,
          input: {
            email,
            fullName: form.fullName.trim(),
            phone: form.phone.trim() || undefined,
            role: form.role,
            ...doctorFields,
          },
        });
      }
      toast.success(
        staff
          ? "Đã lưu tài khoản"
          : "Đã tạo tài khoản. Nhân viên đăng nhập bằng Google với email này.",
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
      title={staff ? `Sửa tài khoản ${staff.full_name || staff.email}` : "Thêm nhân viên"}
      wide
    >
      <form onSubmit={(e) => void submit(e)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field
          label="Gmail đăng nhập"
          htmlFor="st-email"
          className="sm:col-span-2"
          hint={staff ? "Email là định danh tài khoản nên không đổi được." : undefined}
        >
          <input
            id="st-email"
            type="email"
            autoComplete="off"
            className={fieldClass}
            value={form.email}
            disabled={!!staff}
            onChange={(e) => set({ email: e.target.value })}
            onBlur={() => void lookup()}
            autoFocus={!staff}
          />
        </Field>
        {lookupNote && (
          <p className="rounded-xl bg-warning/10 p-4 text-sm text-warning sm:col-span-2">
            {lookupNote}
          </p>
        )}
        <Field label="Họ tên" htmlFor="st-name">
          <input
            id="st-name"
            className={fieldClass}
            value={form.fullName}
            onChange={(e) => set({ fullName: e.target.value })}
          />
        </Field>
        <Field label="Số điện thoại" htmlFor="st-phone">
          <input
            id="st-phone"
            type="tel"
            inputMode="tel"
            className={fieldClass}
            value={form.phone}
            onChange={(e) => set({ phone: e.target.value })}
          />
        </Field>
        <Field
          label="Vai trò"
          htmlFor="st-role"
          hint={isSelf ? "Bạn không thể tự đổi vai trò của mình." : undefined}
        >
          <select
            id="st-role"
            className={fieldClass}
            value={form.role}
            disabled={isSelf}
            onChange={(e) => set({ role: e.target.value as Role })}
          >
            {ROLES.filter((r) => r !== "CUSTOMER" || staff).map((r) => (
              <option key={r} value={r}>
                {ROLE_NAME[r]}
              </option>
            ))}
          </select>
        </Field>
        {staff && (
          <Field
            label="Trạng thái"
            htmlFor="st-status"
            hint={isSelf ? "Bạn không thể tự khoá tài khoản của mình." : undefined}
          >
            <select
              id="st-status"
              className={fieldClass}
              value={form.status}
              disabled={isSelf}
              onChange={(e) => set({ status: e.target.value as AccountStatus })}
            >
              <option value="ACTIVE">Hoạt động</option>
              <option value="LOCKED">Vô hiệu hoá</option>
            </select>
          </Field>
        )}
        {form.role === "DOCTOR" && (
          <>
            <Field label="Số năm kinh nghiệm" htmlFor="st-years">
              <input
                id="st-years"
                type="number"
                min={0}
                inputMode="numeric"
                className={fieldClass}
                value={form.experienceYears}
                onChange={(e) => set({ experienceYears: e.target.value })}
              />
            </Field>
            <Field label="Thành tựu" htmlFor="st-achievements" className="sm:col-span-2">
              <textarea
                id="st-achievements"
                rows={3}
                className={cn(fieldClass, "py-2")}
                value={form.achievements}
                onChange={(e) => set({ achievements: e.target.value })}
              />
            </Field>
          </>
        )}
        <div className="sm:col-span-2">
          <ImageUpload
            label="Ảnh chân dung"
            folder="avatars"
            value={form.avatarUrl}
            onChange={(avatarUrl) => set({ avatarUrl })}
            alt={`Ảnh chân dung ${form.fullName}`}
          />
        </div>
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
            {staff ? "Lưu tài khoản" : "Tạo tài khoản"}
          </AdminButton>
        </div>
      </form>
    </AdminDialog>
  );
}
