import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Pencil, SearchX, UserCog, UserPlus } from "lucide-react";
import { http } from "@/FE/services/http-client";
import { errorMessage } from "@/FE/lib/errors";
import type { AccountStatus, Role, User } from "@/FE/types";
import { ROLE_NAME } from "@/FE/lib/format";
import { useAuth } from "@/FE/hooks/useAuth";
import { useAdminRefresh, useStaff } from "@/FE/hooks/queries/use-admin";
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
  FilterChips,
  IconButton,
  LoadingBlock,
  PageHeader,
  Panel,
  SearchBox,
  StatusPill,
  fieldClass,
  tdClass,
  thClass,
  trClass,
  rowProps,
} from "@/FE/components/admin/admin-ui";
import { ImageUpload } from "@/FE/components/admin/image-upload";

export const Route = createFileRoute("/admin/nhan-vien")({
  component: StaffPage,
});

type RoleFilter = "all" | Exclude<Role, "CUSTOMER">;
const ROLES: Role[] = ["DOCTOR", "NURSE", "ADMIN", "CUSTOMER"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function StaffPage() {
  const [keyword, setKeyword] = useState("");
  const [role, setRole] = useState<RoleFilter>("all");
  const [editing, setEditing] = useState<User | "new" | null>(null);
  const { data, isLoading, isError, refetch } = useStaff({ keyword: useDebounced(keyword) });

  const list = data ?? [];
  const rows = list.filter((u) => role === "all" || u.role === role);
  const paged = usePaged(rows);
  const count = (r: Role) => list.filter((u) => u.role === r).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bác sĩ và y tá"
        actions={
          <AdminButton icon={UserPlus} onClick={() => setEditing("new")}>
            Thêm nhân viên
          </AdminButton>
        }
      />

      <Panel bodyClassName="space-y-4">
        <SearchBox
          value={keyword}
          onChange={setKeyword}
          label="Tìm nhân viên"
          placeholder="Tên hoặc email"
        />
        <FilterChips
          label="Vai trò"
          value={role}
          onChange={setRole}
          options={[
            { value: "all", label: "Tất cả", count: list.length },
            { value: "DOCTOR", label: "Bác sĩ", count: count("DOCTOR") },
            { value: "NURSE", label: "Y tá", count: count("NURSE") },
            { value: "ADMIN", label: "Quản trị viên", count: count("ADMIN") },
          ]}
        />
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {isLoading ? (
          <LoadingBlock />
        ) : isError ? (
          <ErrorBlock onRetry={() => void refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={keyword || role !== "all" ? SearchX : UserCog}
            title={
              keyword || role !== "all" ? "Không tìm thấy nhân viên" : "Chưa có tài khoản nhân viên"
            }
          />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={820} scrollKey={paged.page}>
              <thead>
                <tr>
                  <th className={thClass}>Nhân viên</th>
                  <th className={thClass}>Vai trò</th>
                  <th className={thClass}>Kinh nghiệm · thành tựu</th>
                  <th className={thClass}>Trạng thái</th>
                  <th className={thClass}>
                    <span className="sr-only">Sửa</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.items.map((u) => (
                  <tr
                    key={u.id}
                    {...rowProps(() => setEditing(u))}
                    className={cn(trClass, "cursor-pointer")}
                  >
                    <td className={tdClass}>
                      <div className="flex items-center gap-2">
                        {u.avatar_url ? (
                          <img
                            src={u.avatar_url}
                            alt={`Ảnh chân dung ${u.full_name}`}
                            width={40}
                            height={40}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="size-10 shrink-0 rounded-xl object-cover"
                          />
                        ) : (
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent font-display font-bold text-primary">
                            {(u.full_name || u.email).charAt(0).toUpperCase()}
                          </span>
                        )}
                        <div className="min-w-0">
                          <span className="font-semibold">{u.full_name || "Chưa đặt tên"}</span>
                          <span className="block text-xs text-muted-foreground">{u.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className={tdClass}>{ROLE_NAME[u.role] ?? u.role}</td>
                    <td className={cn(tdClass, "max-w-[36ch]")}>
                      {u.role === "DOCTOR" ? (
                        <>
                          <span className="font-semibold">
                            {u.experience_years ? `${u.experience_years} năm` : "Chưa nhập"}
                          </span>
                          {u.achievements && (
                            <span className="line-clamp-1 block text-xs text-muted-foreground">
                              {u.achievements}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className={tdClass}>
                      <StatusPill tone={u.status === "ACTIVE" ? "accent" : "danger"}>
                        {u.status === "ACTIVE" ? "Hoạt động" : "Vô hiệu hoá"}
                      </StatusPill>
                    </td>
                    <td className={cn(tdClass, "text-right")}>
                      <IconButton
                        icon={Pencil}
                        label={`Sửa tài khoản ${u.full_name || u.email}`}
                        onClick={() => setEditing(u)}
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
        <StaffDialog staff={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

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

function StaffDialog({ staff, onClose }: { staff: User | null; onClose: () => void }) {
  const refresh = useAdminRefresh();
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
  const [saving, setSaving] = useState(false);
  const [lookupNote, setLookupNote] = useState("");

  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  // Email đã có tài khoản (thường là khách đã đăng nhập) thì điền sẵn và báo sẽ đổi vai trò
  const lookup = async () => {
    const email = form.email.trim().toLowerCase();
    if (staff || !EMAIL.test(email)) return;
    try {
      const found = await http.get<User | null>("/admin/users/lookup", { email });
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
    setSaving(true);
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
        await http.put(`/admin/staff/${staff.id}`, {
          fullName: form.fullName.trim(),
          phone: form.phone.trim() || undefined,
          role: form.role,
          status: form.status,
          ...doctorFields,
        });
      } else {
        await http.post("/admin/staff", {
          email,
          fullName: form.fullName.trim(),
          phone: form.phone.trim() || undefined,
          role: form.role,
          ...doctorFields,
        });
      }
      refresh("staff", "customers", "public-doctors", "public-home");
      toast.success(
        staff
          ? "Đã lưu tài khoản"
          : "Đã tạo tài khoản. Nhân viên đăng nhập bằng Google với email này.",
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
