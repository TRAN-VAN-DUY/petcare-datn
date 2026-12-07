import { Pencil, UserRound, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  AdminButton,
  EmptyState,
  ErrorBlock,
  Field,
  LoadingBlock,
  fieldClass,
} from "@/FE/components/admin/admin-ui";
import { NurseTabHeading } from "@/FE/components/nurse/tab-heading";
import { useAuth } from "@/FE/hooks/useAuth";
import { useStaffProfile, useUpdateStaffProfileMutation } from "@/FE/hooks/queries/use-staff";
import { useUploadImage } from "@/FE/hooks/use-upload-image";
import { errorMessage } from "@/FE/lib/errors";
import { formatDateTimeVi } from "@/FE/lib/staff-format";
import type { StaffProfile } from "@/FE/types";

const ROLE_LABEL: Record<StaffProfile["role"], string> = {
  DOCTOR: "Bác sĩ",
  NURSE: "Y tá",
  ADMIN: "Quản trị viên",
};

const STATUS_LABEL: Record<StaffProfile["status"], string> = {
  ACTIVE: "Đang hoạt động",
  LOCKED: "Đã khóa",
};

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const orEmpty = (value: string | number | null | undefined) =>
  value === null || value === undefined || value === "" ? "Chưa cập nhật" : String(value);

/** Trang thông tin cá nhân của y tá: xem đầy đủ thông tin trong cơ sở dữ liệu và sửa phần được phép */
export function NurseProfile() {
  const { refreshProfile } = useAuth();
  const profileQuery = useStaffProfile();
  const [editing, setEditing] = useState(false);

  return (
    <div className="space-y-6">
      <NurseTabHeading eyebrow="Tài khoản" title="Thông tin cá nhân" />

      {profileQuery.isLoading && <LoadingBlock label="Đang tải thông tin…" />}

      {!profileQuery.isLoading && profileQuery.isError && (
        <div className="rounded-[24px] border border-slate-200 bg-card">
          <ErrorBlock onRetry={() => void profileQuery.refetch()} />
        </div>
      )}

      {!profileQuery.isLoading && !profileQuery.isError && !profileQuery.data && (
        <div className="rounded-[24px] border border-dashed border-slate-300 bg-card">
          <EmptyState icon={UserRound} title="Chưa có thông tin tài khoản" />
        </div>
      )}

      {profileQuery.data && (
        <section className="rounded-[24px] border border-slate-200 bg-card p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px] sm:p-6">
          {editing ? (
            <EditProfileForm
              profile={profileQuery.data}
              onCancel={() => setEditing(false)}
              onSaved={async () => {
                setEditing(false);
                await refreshProfile();
              }}
            />
          ) : (
            <ProfileDetails profile={profileQuery.data} onEdit={() => setEditing(true)} />
          )}
        </section>
      )}
    </div>
  );
}

function Avatar({ name, url, size }: { name: string; url: string | null; size: number }) {
  if (url) {
    return (
      <img
        src={url}
        alt={`Ảnh đại diện ${name}`}
        width={size}
        height={size}
        loading="lazy"
        className="rounded-full object-cover ring-4 ring-teal-50"
        style={{ width: size, height: size }}
      />
    );
  }
  const initials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(-2)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .join("") || "YT";
  return (
    <span
      role="img"
      aria-label={`Ảnh đại diện ${name}`}
      className="flex items-center justify-center rounded-full bg-primary text-xl font-semibold text-white ring-4 ring-teal-50"
      style={{ width: size, height: size }}
    >
      {initials}
    </span>
  );
}

function ProfileDetails({ profile, onEdit }: { profile: StaffProfile; onEdit: () => void }) {
  const rows: { label: string; value: string }[] = [
    { label: "Họ và tên", value: orEmpty(profile.full_name) },
    { label: "Email tài khoản", value: orEmpty(profile.email) },
    { label: "Số điện thoại", value: orEmpty(profile.phone) },
    { label: "Địa chỉ", value: orEmpty(profile.address) },
    { label: "Vai trò", value: ROLE_LABEL[profile.role] ?? orEmpty(profile.role) },
    { label: "Trạng thái", value: STATUS_LABEL[profile.status] ?? orEmpty(profile.status) },
    {
      label: "Đăng nhập bằng Google",
      value: profile.hasGoogleLogin === null ? "—" : profile.hasGoogleLogin ? "Có" : "Không",
    },
    {
      label: "Số năm kinh nghiệm",
      value:
        profile.experience_years === null ? "Chưa cập nhật" : `${profile.experience_years} năm`,
    },
    { label: "Thành tích", value: orEmpty(profile.achievements) },
    {
      label: "Ngày tạo tài khoản",
      value: profile.created_at ? formatDateTimeVi(profile.created_at) : "—",
    },
  ];

  return (
    <>
      <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-5">
          <Avatar name={profile.full_name} url={profile.avatar_url} size={80} />
          <div>
            <p className="text-2xl font-bold text-slate-950">{orEmpty(profile.full_name)}</p>
            <p className="mt-1 text-sm font-medium text-teal-800">{ROLE_LABEL[profile.role]}</p>
          </div>
        </div>
        <AdminButton icon={Pencil} onClick={onEdit}>
          Chỉnh sửa
        </AdminButton>
      </div>

      <dl className="grid gap-x-8 gap-y-6 pt-6 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className="min-w-0">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              {row.label}
            </dt>
            <dd className="mt-2 break-words text-base font-semibold text-slate-950">{row.value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function EditProfileForm({
  profile,
  onCancel,
  onSaved,
}: {
  profile: StaffProfile;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}) {
  const [fullName, setFullName] = useState(profile.full_name);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [address, setAddress] = useState(profile.address ?? "");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const upload = useUploadImage();
  const updateProfile = useUpdateStaffProfileMutation();

  const onPickAvatar = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > MAX_AVATAR_BYTES) {
      toast.error("Vui lòng chọn ảnh tối đa 2 MB.");
      return;
    }
    setPreview(URL.createObjectURL(file));
    void uploadAvatar(file);
  };

  const uploadAvatar = async (file: File) => {
    try {
      setAvatarUrl(await upload.mutateAsync({ file, folder: "avatars" }));
    } catch (error) {
      setPreview(null);
      toast.error(errorMessage(error));
    }
  };

  const save = async () => {
    if (!fullName.trim()) {
      toast.error("Vui lòng nhập họ tên.");
      return;
    }
    setSaving(true);
    try {
      await updateProfile.mutateAsync({
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
        avatarUrl: avatarUrl ?? undefined,
      });
      toast.success("Đã lưu thông tin cá nhân.");
      await onSaved();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const busy = saving || upload.isPending;

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div className="flex items-center gap-5 border-b border-slate-200 pb-6">
        <Avatar name={fullName || profile.full_name} url={preview ?? avatarUrl} size={80} />
        <div className="space-y-2">
          <label htmlFor="nurse-avatar" className="block text-sm font-semibold">
            Ảnh đại diện
          </label>
          <input
            id="nurse-avatar"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            onChange={(event) => onPickAvatar(event.target.files?.[0])}
            className="block text-sm text-slate-700 file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-xl file:border-0 file:bg-accent file:px-4 file:font-semibold file:text-teal-900"
          />
          <p className="text-xs text-slate-600">JPG, PNG hoặc WebP, tối đa 2 MB.</p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Họ và tên" htmlFor="nurse-full-name">
          <input
            id="nurse-full-name"
            className={fieldClass}
            value={fullName}
            required
            maxLength={150}
            onChange={(event) => setFullName(event.target.value)}
          />
        </Field>
        <Field label="Email tài khoản" htmlFor="nurse-email" hint="Email không thể đổi.">
          <input id="nurse-email" className={fieldClass} value={profile.email} disabled readOnly />
        </Field>
        <Field label="Số điện thoại" htmlFor="nurse-phone">
          <input
            id="nurse-phone"
            className={fieldClass}
            value={phone}
            inputMode="tel"
            onChange={(event) => setPhone(event.target.value)}
          />
        </Field>
        <Field label="Địa chỉ" htmlFor="nurse-address">
          <input
            id="nurse-address"
            className={fieldClass}
            value={address}
            maxLength={255}
            onChange={(event) => setAddress(event.target.value)}
          />
        </Field>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <AdminButton variant="secondary" icon={X} onClick={onCancel} disabled={busy}>
          Hủy
        </AdminButton>
        <AdminButton type="submit" loading={saving} disabled={busy}>
          Lưu thay đổi
        </AdminButton>
      </div>
    </form>
  );
}
