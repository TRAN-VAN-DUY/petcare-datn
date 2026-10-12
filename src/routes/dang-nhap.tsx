import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PawPrint } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Input } from "@/FE/components/ui/input";
import { Label } from "@/FE/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/FE/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/FE/hooks/useAuth";

export const Route = createFileRoute("/dang-nhap")({
  validateSearch: (search: Record<string, unknown>): { returnTo?: string } => {
    const returnTo = search["returnTo"];
    return typeof returnTo === "string" && returnTo.startsWith("/") ? { returnTo } : {};
  },
  head: () => ({
    meta: [
      { title: "Đăng nhập & đăng ký — PetCare Clinic" },
      {
        name: "description",
        content: "Tạo tài khoản chủ thú cưng để đặt lịch khám và theo dõi hồ sơ bệnh án.",
      },
      { property: "og:title", content: "Đăng nhập PetCare Clinic" },
      { property: "og:description", content: "Quản lý thú cưng và lịch hẹn của bạn." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { returnTo } = Route.useSearch();
  const [busy, setBusy] = useState(false);

  const continueAfterAuth = () => {
    void navigate({ to: (returnTo ?? "/") as never });
  };

  useEffect(() => {
    if (user) void navigate({ to: (returnTo ?? "/") as never });
  }, [user, navigate, returnTo]);

  const signIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    setBusy(false);
    if (error) {
      toast.error("Email hoặc mật khẩu chưa đúng.");
      return;
    }
    toast.success("Đăng nhập thành công");
    continueAfterAuth();
  };

  const signUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: String(form.get("email")),
      password: String(form.get("password")),
      options: {
        emailRedirectTo: `${window.location.origin}/tai-khoan`,
        data: {
          full_name: String(form.get("full_name")),
          phone: String(form.get("phone")),
          address: String(form.get("address")),
        },
      },
    });
    setBusy(false);
    if (error) {
      toast.error(
        error.message.includes("already")
          ? "Email này đã được đăng ký."
          : "Không tạo được tài khoản, vui lòng thử lại.",
      );
      return;
    }
    toast.success("Đã tạo tài khoản. Kiểm tra email để xác nhận nhé!");
  };

  const googleSignIn = async () => {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error("Không đăng nhập được bằng Google.");
      return;
    }
    if (result.redirected) return;
    continueAfterAuth();
  };

  return (
    <div className="page-aura mx-auto flex max-w-md flex-col px-4 py-16">
      <div className="flex items-center gap-2 self-center">
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <PawPrint className="size-5" />
        </span>
        <span className="font-display text-xl font-semibold">PetCare Clinic</span>
      </div>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        Đăng nhập xong, bạn sẽ quay lại đúng trang đang thực hiện.
      </p>

      <div className="mt-8 rounded-2xl p-6 glass-card lift-hover shine-hover">
        <Tabs defaultValue="signin">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signin">Đăng nhập</TabsTrigger>
            <TabsTrigger value="signup">Đăng ký</TabsTrigger>
          </TabsList>

          <TabsContent value="signin">
            <form className="space-y-4 pt-4" onSubmit={signIn}>
              <div className="space-y-2">
                <Label htmlFor="si-email">Email</Label>
                <Input id="si-email" name="email" type="email" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="si-pass">Mật khẩu</Label>
                <Input id="si-pass" name="password" type="password" required minLength={6} />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                Đăng nhập
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="signup">
            <form className="space-y-4 pt-4" onSubmit={signUp}>
              <div className="space-y-2">
                <Label htmlFor="su-name">Họ và tên</Label>
                <Input id="su-name" name="full_name" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="su-email">Email</Label>
                <Input id="su-email" name="email" type="email" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="su-phone">Số điện thoại</Label>
                <Input id="su-phone" name="phone" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="su-address">Địa chỉ</Label>
                <Input id="su-address" name="address" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="su-pass">Mật khẩu</Label>
                <Input id="su-pass" name="password" type="password" required minLength={6} />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                Tạo tài khoản
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> hoặc <span className="h-px flex-1 bg-border" />
        </div>
        <Button variant="secondary" className="w-full" onClick={() => void googleSignIn()}>
          Tiếp tục với Google
        </Button>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Chúng tôi cần email để gửi xác nhận lịch hẹn và nhắc lịch cho bé cưng.
        </p>
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Bạn vẫn có thể xem{" "}
        <Link to="/dich-vu" className="text-primary underline">
          dịch vụ
        </Link>{" "}
        mà không cần đăng nhập.
      </p>
    </div>
  );
}
