import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/FE/components/ui/button";
import { Input } from "@/FE/components/ui/input";
import { Label } from "@/FE/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/FE/hooks/useAuth";

export const Route = createFileRoute("/tai-khoan")({
  head: () => ({
    meta: [
      { title: "Thông tin cá nhân — PetCare Clinic" },
      { name: "description", content: "Cập nhật họ tên, số điện thoại và địa chỉ của bạn." },
      { property: "og:title", content: "Tài khoản của tôi" },
      { property: "og:description", content: "Quản lý thông tin cá nhân tại PetCare Clinic." },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { user, profile, loading, refreshProfile, roles } = useAuth();
  const [form, setForm] = useState({ full_name: "", phone: "", address: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name ?? "",
        phone: profile.phone ?? "",
        address: profile.address ?? "",
      });
    }
  }, [profile]);

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Bạn chưa đăng nhập</h1>
        <Button asChild className="mt-6">
          <Link to="/dang-nhap">Đăng nhập</Link>
        </Button>
      </div>
    );
  }

  const save = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update(form).eq("id", user.id);
    setSaving(false);
    if (error) {
      toast.error("Lưu thất bại, vui lòng thử lại.");
      return;
    }
    await refreshProfile();
    toast.success("Đã cập nhật thông tin");
  };

  return (
    <div className="page-aura mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="animate-rise text-4xl font-bold">Thông tin cá nhân</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Vai trò: {roles.length ? roles.join(", ") : "khách hàng"}
      </p>

      <div className="mt-8 space-y-4 rounded-2xl p-6 glass-card lift-hover shine-hover">
        <div className="space-y-2">
          <Label>Email</Label>
          <Input value={profile?.email ?? ""} readOnly />
        </div>
        <div className="space-y-2">
          <Label htmlFor="name">Họ và tên</Label>
          <Input
            id="name"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Số điện thoại</Label>
          <Input
            id="phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="address">Địa chỉ</Label>
          <Input
            id="address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>
        <Button onClick={() => void save()} disabled={saving}>
          Lưu thay đổi
        </Button>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild variant="secondary">
          <Link to="/thu-cung">Thú cưng của tôi</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link to="/ho-so-kham">Hồ sơ khám bệnh</Link>
        </Button>
      </div>
    </div>
  );
}
