import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, Loader2, LogOut, UserRound } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Input } from "@/FE/components/ui/input";
import { Label } from "@/FE/components/ui/label";
import { useAuth } from "@/FE/hooks/useAuth";
import { api, errorMessage, uploadImage } from "@/FE/lib/api";
import type { AuthUser } from "@/FE/lib/api-types";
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

  const isCustomer = user.role === "CUSTOMER";

  const pickAvatar = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      setAvatarUrl(await uploadImage(file, "avatars"));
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
      const updated = await api.put<AuthUser>("/me/profile", {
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

  return (
    <div className="page-aura mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="animate-rise text-4xl font-bold">Thông tin cá nhân</h1>
      <p className="mt-4 text-sm text-muted-foreground">
        Vai trò: {ROLE_NAME[user.role] ?? user.role}
      </p>

      <form onSubmit={(e) => void save(e)} className="mt-8 space-y-4 rounded-2xl p-6 glass-card">
        <div className="flex flex-wrap items-center gap-4">
          <span className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 text-primary">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={`Ảnh đại diện của ${form.full_name || user.email}`}
                width={80}
                height={80}
                referrerPolicy="no-referrer"
                className="size-full object-cover"
              />
            ) : (
              <UserRound className="size-8" aria-hidden />
            )}
          </span>
          {isCustomer && (
            <div>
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
                className="min-h-11"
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
              <p className="mt-2 text-xs text-muted-foreground">JPG, PNG hoặc WebP, tối đa 2 MB.</p>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" className="min-h-11" value={user.email} readOnly disabled />
          <p className="text-xs text-muted-foreground">
            Email Google dùng để đăng nhập là định danh tài khoản nên không đổi được.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="name">Họ và tên</Label>
          <Input
            id="name"
            className="min-h-11"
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
            className="min-h-11"
            value={form.phone}
            disabled={!isCustomer}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="address">Địa chỉ</Label>
          <Input
            id="address"
            className="min-h-11"
            value={form.address}
            disabled={!isCustomer}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>
        {isCustomer ? (
          <Button type="submit" className="min-h-11" disabled={saving || uploading}>
            {saving && <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden />}
            Lưu thay đổi
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">
            Thông tin tài khoản nhân viên do quản trị viên cập nhật.
          </p>
        )}
      </form>

      {isCustomer && (
        <div className="mt-6 flex flex-wrap gap-2">
          <Button asChild variant="secondary" className="min-h-11">
            <Link to="/thu-cung">Thú cưng của tôi</Link>
          </Button>
          <Button asChild variant="secondary" className="min-h-11">
            <Link to="/ho-so-kham">Hồ sơ khám bệnh</Link>
          </Button>
        </div>
      )}

      <section id="cai-dat" className="mt-10 scroll-mt-24 rounded-2xl p-6 glass-card">
        <h2 className="font-display text-xl font-bold">Cài đặt</h2>
        <p className="mt-2 max-w-[65ch] text-sm text-muted-foreground">
          Mỗi tài khoản chỉ đăng nhập trên một thiết bị. Đăng nhập ở nơi khác thì phiên trên thiết
          bị này tự hết hiệu lực.
        </p>
        <button
          type="button"
          onClick={async () => {
            await signOut();
            void navigate({ to: "/" });
          }}
          className={`mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-destructive/40 px-4 text-sm font-semibold text-destructive transition-colors duration-200 ease-[cubic-bezier(.2,0,.2,1)] hover:bg-destructive/10 motion-reduce:transition-none ${focusRing}`}
        >
          <LogOut className="size-4" aria-hidden />
          Đăng xuất
        </button>
      </section>
    </div>
  );
}
