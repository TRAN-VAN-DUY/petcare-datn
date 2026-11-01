import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { toast } from "sonner";
import { Camera, Loader2, LogOut, UserRound } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Input } from "@/FE/components/ui/input";
import { Label } from "@/FE/components/ui/label";
import { useAuth, canUseCustomerPages } from "@/FE/hooks/useAuth";
import { useUpdateProfileMutation } from "@/FE/hooks/queries/use-customer";
import { useUploadImage } from "@/FE/hooks/use-upload-image";
import { errorMessage } from "@/FE/lib/errors";
import { ROLE_NAME } from "@/FE/lib/format";

export const Route = createFileRoute("/tai-khoan")({
  head: () => ({
    meta: [
      { title: "Thông tin cá nhân — PetCare Clinic" },
      {
        name: "description",
        content: "Cập nhật họ tên, số điện thoại, địa chỉ và ảnh đại diện của bạn.",
      },
      { property: "og:title", content: "Tài khoản của tôi" },
      { property: "og:description", content: "Quản lý thông tin cá nhân tại PetCare Clinic." },
    ],
  }),
  component: AccountPage,
});

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function AccountPage() {
  const { user, profile, loading, setUser, signOut } = useAuth();
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ full_name: "", phone: "", address: "" });
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const upload = useUploadImage();
  const updateProfile = useUpdateProfileMutation();

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name ?? "",
        phone: profile.phone ?? "",
        address: profile.address ?? "",
      });
      setAvatarUrl(profile.avatar_url);
    }
  }, [profile]);

  if (loading) {
    return (
      <div className="flex justify-center px-4 py-24 text-muted-foreground" role="status">
        <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />
        <span className="sr-only">Đang tải…</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Bạn chưa đăng nhập</h1>
        <Button asChild className="mt-6 min-h-11">
          <Link to="/dang-nhap" search={{ returnTo: "/tai-khoan" }}>
            Đăng nhập
          </Link>
        </Button>
      </div>
    );
  }

  const isCustomer = canUseCustomerPages(user);

  const pickAvatar = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      setAvatarUrl(await upload.mutateAsync({ file, folder: "avatars" }));
      toast.success("Đã tải ảnh lên. Bạn bấm Lưu thay đổi để dùng ảnh này.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      toast.error("Bạn nhập họ và tên nhé.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateProfile.mutateAsync({
        fullName: form.full_name.trim(),
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
        avatarUrl: avatarUrl ?? undefined,
      });
      setUser(updated);
      toast.success("Đã cập nhật thông tin");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const displayName = form.full_name || profile?.full_name || user.email;

  return (
    <div className="pb-16">
      {/* Đầu trang: cùng kiểu với Thú cưng, Lịch hẹn, Hồ sơ khám */}
      <section className="bg-[radial-gradient(55%_90%_at_0%_0%,color-mix(in_oklab,var(--color-primary)_14%,transparent),transparent_70%)]">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-12 sm:px-6 md:pt-16">
          <p
            data-reveal
            className="inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-primary"
          >
            <UserRound className="size-3.5" aria-hidden="true" />
            Tài khoản của bạn
          </p>
          <h1
            data-reveal
            style={{ "--reveal-delay": "80ms" } as CSSProperties}
            className="mt-3 font-display text-4xl font-extrabold tracking-[-0.02em] [text-wrap:balance] sm:text-5xl"
          >
            Thông tin <span className="text-gradient">cá nhân</span>
          </h1>
          <p
            data-reveal
            style={{ "--reveal-delay": "120ms" } as CSSProperties}
            className="mt-3 max-w-[65ch] text-muted-foreground"
          >
            Số điện thoại và địa chỉ giúp chúng tôi liên hệ nhanh khi cần đổi lịch hẹn của bé cưng.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
        {/* Thẻ hồ sơ: ảnh đại diện, vai trò, cài đặt */}
        <aside className="space-y-6 rounded-3xl bg-card p-6 ring-1 ring-border lg:sticky lg:top-24">
          <div className="flex flex-col items-center text-center">
            <span className="grid size-28 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 text-primary ring-4 ring-primary/15">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={`Ảnh đại diện của ${displayName}`}
                  width={112}
                  height={112}
                  referrerPolicy="no-referrer"
                  className="size-full object-cover"
                />
              ) : (
                <UserRound className="size-10" aria-hidden />
              )}
            </span>
            <p className="mt-4 max-w-full break-words font-display text-lg font-bold">
              {displayName}
            </p>
            <p className="max-w-full truncate text-sm text-muted-foreground">{user.email}</p>
            <span className="mt-3 inline-flex items-center rounded-full bg-primary/12 px-3 py-1 text-xs font-semibold text-primary">
              {ROLE_NAME[user.role] ?? user.role}
            </span>
            {isCustomer && (
              <div className="mt-5 w-full">
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  id="avatar-file"
                  onChange={(e) => void pickAvatar(e.target.files?.[0])}
                />
                <Button
                  type="button"
                  variant="secondary"
                  className="min-h-11 w-full rounded-xl"
                  disabled={uploading}
                  onClick={() => fileInput.current?.click()}
                >
                  {uploading ? (
                    <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden />
                  ) : (
                    <Camera aria-hidden />
                  )}
                  Đổi ảnh đại diện
                </Button>
                <p className="mt-2 text-xs text-muted-foreground">
                  JPG, PNG hoặc WebP, tối đa 2 MB.
                </p>
              </div>
            )}
          </div>

          <section id="cai-dat" className="scroll-mt-24 border-t border-border pt-6">
            <h2 className="font-display text-base font-bold">Cài đặt</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Mỗi tài khoản chỉ đăng nhập trên một thiết bị. Đăng nhập ở nơi khác thì phiên trên
              thiết bị này tự hết hiệu lực.
            </p>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                void navigate({ to: "/" });
              }}
              className={`mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-destructive/40 px-4 text-sm font-semibold text-destructive transition-colors duration-200 ease-[cubic-bezier(.2,0,.2,1)] hover:bg-destructive/10 motion-reduce:transition-none ${focusRing}`}
            >
              <LogOut className="size-4" aria-hidden />
              Đăng xuất
            </button>
          </section>
        </aside>

        {/* Form thông tin */}
        <form
          onSubmit={(e) => void save(e)}
          className="rounded-3xl bg-card p-6 ring-1 ring-border sm:p-8"
          aria-labelledby="info-title"
        >
          <h2 id="info-title" className="font-display text-xl font-bold">
            Thông tin liên hệ
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {isCustomer
              ? "Bạn sửa rồi bấm Lưu thay đổi."
              : "Thông tin tài khoản nhân viên do quản trị viên cập nhật."}
          </p>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="name">Họ và tên</Label>
              <Input
                id="name"
                className="min-h-11 rounded-xl"
                value={form.full_name}
                disabled={!isCustomer}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Số điện thoại</Label>
              <Input
                id="phone"
                type="tel"
                inputMode="tel"
                className="min-h-11 rounded-xl"
                value={form.phone}
                disabled={!isCustomer}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                className="min-h-11 rounded-xl"
                value={user.email}
                readOnly
                disabled
                aria-describedby="email-hint"
              />
              <p id="email-hint" className="text-xs text-muted-foreground">
                Email đăng nhập Google, không đổi được.
              </p>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="address">Địa chỉ</Label>
              <Input
                id="address"
                className="min-h-11 rounded-xl"
                value={form.address}
                disabled={!isCustomer}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
          </div>

          {isCustomer && (
            <div className="mt-8 flex justify-end border-t border-border pt-6">
              <Button
                type="submit"
                size="lg"
                className="h-12 w-full rounded-xl px-6 sm:w-auto"
                disabled={saving || uploading}
              >
                {saving && (
                  <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden />
                )}
                Lưu thay đổi
              </Button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
