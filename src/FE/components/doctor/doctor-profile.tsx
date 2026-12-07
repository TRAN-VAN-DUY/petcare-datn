import { ArrowLeft, Pencil, UserRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent } from "@/FE/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/FE/components/ui/dialog";
import { useAuth } from "@/FE/hooks/useAuth";
import { useDoctorProfile, useUpdateDoctorProfileMutation } from "@/FE/hooks/queries/use-doctor";
import { useUploadImage } from "@/FE/hooks/use-upload-image";
import { errorMessage } from "@/FE/lib/errors";
import { formatDateTimeVi } from "@/FE/lib/staff-format";
import type { StaffProfile } from "@/FE/types";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const orEmpty = (value: string | number | null | undefined) =>
  value === null || value === undefined || value === "" ? "Chưa cập nhật" : String(value);

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("") || "BS";

/** Trang thông tin cá nhân của bác sĩ: hiện đầy đủ thông tin trong cơ sở dữ liệu, sửa qua hộp thoại */
export function DoctorProfile({ onBack }: { onBack: () => void }) {
  const profileQuery = useDoctorProfile();
  const [editing, setEditing] = useState(false);
  const profile = profileQuery.data;

  return (
    <section className="space-y-6">
      <div>
        <Button
          type="button"
          variant="ghost"
          onClick={onBack}
          className="mb-3 -ml-3 text-slate-700 hover:bg-card hover:text-slate-950"
        >
          <ArrowLeft className="mr-2 size-4" />
          Quay lại
        </Button>
        <h1 className="text-3xl font-bold text-slate-950">Thông tin cá nhân</h1>
        <p className="mt-2 text-sm text-slate-700">Hồ sơ bác sĩ tại PetCare Clinic</p>
      </div>

      {profileQuery.isLoading && (
        <p className="py-10 text-center text-sm text-slate-700">Đang tải thông tin…</p>
      )}

      {!profileQuery.isLoading && profileQuery.isError && (
        <div className="rounded-[26px] border border-dashed border-slate-300 p-6 text-center text-sm text-slate-700">
          <p>Chưa tải được thông tin cá nhân. Vui lòng thử lại sau.</p>
          <Button
            type="button"
            variant="secondary"
            className="mt-4"
            onClick={() => void profileQuery.refetch()}
          >
            Thử lại
          </Button>
        </div>
      )}

      {!profileQuery.isLoading && !profileQuery.isError && !profile && (
        <div className="flex flex-col items-center gap-2 rounded-[26px] border border-dashed border-slate-300 p-10 text-center text-sm text-slate-700">
          <UserRound className="size-6 text-teal-700" aria-hidden="true" />
          Chưa có thông tin tài khoản.
        </div>
      )}

      {profile && (
        <Card className="rounded-[26px] border-slate-200 bg-card shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
          <CardContent className="p-5 sm:p-8">
            <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-5">
                <ProfileAvatar name={profile.full_name} url={profile.avatar_url} />
                <div>
                  <p className="text-2xl font-bold text-slate-950">
                    BS. {orEmpty(profile.full_name)}
                  </p>
                  <p className="mt-1 text-sm font-medium text-teal-800">Bác sĩ thú y</p>
                  <p className="mt-2 flex items-center gap-2 text-sm text-slate-700">
                    <span
                      className={`size-2 rounded-full ${profile.status === "ACTIVE" ? "bg-emerald-600" : "bg-slate-400"}`}
                    />
                    {profile.status === "ACTIVE" ? "Đang hoạt động" : "Đã khóa"}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                onClick={() => setEditing(true)}
                className="min-h-11 rounded-xl bg-primary text-white hover:bg-primary/90"
              >
                <Pencil className="mr-2 size-4" />
                Chỉnh sửa
              </Button>
            </div>

            <dl className="grid gap-x-8 gap-y-6 pt-6 sm:grid-cols-2">
              <ProfileRow label="Họ và tên" value={orEmpty(profile.full_name)} />
              <ProfileRow label="Email tài khoản" value={orEmpty(profile.email)} />
              <ProfileRow label="Số điện thoại" value={orEmpty(profile.phone)} />
              <ProfileRow label="Địa chỉ" value={orEmpty(profile.address)} />
              <ProfileRow label="Vai trò" value="Bác sĩ" />
              <ProfileRow
                label="Trạng thái"
                value={profile.status === "ACTIVE" ? "Đang hoạt động" : "Đã khóa"}
              />
              <ProfileRow
                label="Đăng nhập bằng Google"
                value={
                  profile.hasGoogleLogin === null ? "—" : profile.hasGoogleLogin ? "Có" : "Không"
                }
              />
              <ProfileRow
                label="Số năm kinh nghiệm"
                value={
                  profile.experience_years === null
                    ? "Chưa cập nhật"
                    : `${profile.experience_years} năm`
                }
              />
              <ProfileRow label="Thành tích" value={orEmpty(profile.achievements)} />
              <ProfileRow
                label="Ngày tạo tài khoản"
                value={profile.created_at ? formatDateTimeVi(profile.created_at) : "—"}
              />
            </dl>
          </CardContent>
        </Card>
      )}

      {profile && editing && (
        <EditDoctorProfileDialog profile={profile} onClose={() => setEditing(false)} />
      )}
    </section>
  );
}

function ProfileAvatar({ name, url }: { name: string; url: string | null }) {
  if (url) {
    return (
      <img
        src={url}
        alt={`Ảnh đại diện BS. ${name}`}
        width={80}
        height={80}
        loading="lazy"
        className="size-20 rounded-full object-cover ring-4 ring-teal-50"
      />
    );
  }
  return (
    <span
      role="img"
      aria-label={`Ảnh đại diện BS. ${name}`}
      className="flex size-20 items-center justify-center rounded-full bg-primary text-xl font-semibold text-white ring-4 ring-teal-50"
    >
      {initialsOf(name)}
    </span>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">{label}</dt>
      <dd className="mt-2 break-words text-base font-semibold text-slate-950">{value}</dd>
    </div>
  );
}

/** Hộp thoại chỉnh sửa: họ tên, số điện thoại, địa chỉ, ảnh đại diện. Email và vai trò không sửa được. */
function EditDoctorProfileDialog({
  profile,
  onClose,
}: {
  profile: StaffProfile;
  onClose: () => void;
}) {
  const { refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile.full_name);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [address, setAddress] = useState(profile.address ?? "");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url);
  const [preview, setPreview] = useState<string | null>(null);
  const upload = useUploadImage();
  const updateProfile = useUpdateDoctorProfileMutation({
    onSuccess: async () => {
      toast.success("Đã lưu thông tin cá nhân.");
      await refreshProfile();
      onClose();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const pickAvatar = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > MAX_AVATAR_BYTES) {
      toast.error("Vui lòng chọn ảnh tối đa 2 MB.");
      return;
    }
    setPreview(URL.createObjectURL(file));
    try {
      setAvatarUrl(await upload.mutateAsync({ file, folder: "avatars" }));
    } catch (error) {
      setPreview(null);
      toast.error(errorMessage(error));
    }
  };

  const save = () => {
    if (!fullName.trim()) {
      toast.error("Vui lòng nhập họ tên.");
      return;
    }
    updateProfile.mutate({
      fullName: fullName.trim(),
      phone: phone.trim() || undefined,
      address: address.trim() || undefined,
      avatarUrl: avatarUrl ?? undefined,
    });
  };

  const busy = updateProfile.isPending || upload.isPending;
  const inputClass =
    "min-h-11 w-full rounded-xl border border-slate-300 bg-card px-4 text-[15px] text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 disabled:opacity-60";

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-slate-200 bg-card text-slate-900 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Chỉnh sửa thông tin cá nhân</DialogTitle>
          <DialogDescription className="text-slate-700">
            Email và vai trò tài khoản không thay đổi được tại đây.
          </DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <div className="flex items-center gap-4">
            {preview || avatarUrl ? (
              <img
                src={preview ?? avatarUrl ?? ""}
                alt="Ảnh đại diện đang chọn"
                width={64}
                height={64}
                className="size-16 rounded-full object-cover ring-4 ring-teal-50"
              />
            ) : (
              <span className="flex size-16 items-center justify-center rounded-full bg-primary text-lg font-semibold text-white">
                {initialsOf(fullName)}
              </span>
            )}
            <div className="space-y-2">
              <label htmlFor="doctor-avatar" className="block text-sm font-semibold">
                Ảnh đại diện
              </label>
              <input
                id="doctor-avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={(event) => void pickAvatar(event.target.files?.[0])}
                className="block text-sm text-slate-700 file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-xl file:border-0 file:bg-accent file:px-4 file:font-semibold file:text-teal-900"
              />
              <p className="text-xs text-slate-600">JPG, PNG hoặc WebP, tối đa 2 MB.</p>
            </div>
          </div>

          <div>
            <label htmlFor="doctor-full-name" className="mb-2 block text-sm font-semibold">
              Họ và tên
            </label>
            <input
              id="doctor-full-name"
              className={inputClass}
              value={fullName}
              required
              maxLength={150}
              disabled={busy}
              onChange={(event) => setFullName(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="doctor-phone" className="mb-2 block text-sm font-semibold">
              Số điện thoại
            </label>
            <input
              id="doctor-phone"
              className={inputClass}
              value={phone}
              inputMode="tel"
              disabled={busy}
              onChange={(event) => setPhone(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="doctor-address" className="mb-2 block text-sm font-semibold">
              Địa chỉ
            </label>
            <input
              id="doctor-address"
              className={inputClass}
              value={address}
              maxLength={255}
              disabled={busy}
              onChange={(event) => setAddress(event.target.value)}
            />
          </div>

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={busy}
              className="min-h-11 border-slate-200 bg-muted text-slate-900 hover:bg-border"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={busy}
              className="min-h-11 bg-primary text-white hover:bg-primary/90"
            >
              {busy ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
