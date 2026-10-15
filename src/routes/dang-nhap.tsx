import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PawPrint } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Input } from "@/FE/components/ui/input";
import { Label } from "@/FE/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/FE/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/FE/hooks/useAuth";

export const Route = createFileRoute("/dang-nhap")({
  validateSearch: (search: Record<string, unknown>): { returnTo?: string } => {
    const returnTo = search["returnTo"];
    // Chỉ nhận đường dẫn trong trang ("/..."); chặn "//tên-miền-khác" và "/\..." để không bị đẩy sang trang lạ
    return typeof returnTo === "string" && /^\/(?![/\\])/.test(returnTo) ? { returnTo } : {};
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

// Địa chỉ trang web để quay về sau khi xác nhận email / đăng nhập Google.
// Lấy từ VITE_APP_URL (file .env.local, ví dụ http://192.168.1.121:8080); chưa đặt thì dùng địa chỉ đang mở.
// Địa chỉ này phải nằm trong danh sách Redirect URLs của phần cài đặt đăng nhập, nếu không máy chủ
// sẽ bỏ qua và quay về Site URL mặc định.
function appUrl() {
  const configured = import.meta.env["VITE_APP_URL"] as string | undefined;
  return (configured || window.location.origin).replace(/\/$/, "");
}

function AuthPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { returnTo } = Route.useSearch();
  const [busy, setBusy] = useState(false);

  const continueAfterAuth = () => {
    void navigate({ href: returnTo ?? "/" });
  };

  useEffect(() => {
    if (user) void navigate({ href: returnTo ?? "/" });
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
        // Bấm link xác nhận trong email thì về trang chủ của bản chạy trên máy
        emailRedirectTo: `${appUrl()}/`,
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

  const [googleBusy, setGoogleBusy] = useState(false);

  // Đăng nhập Google gọi thẳng qua Supabase (không qua cổng OAuth của Lovable), quay về trang đăng nhập
  // của bản chạy trên máy rồi tự chuyển tiếp. Cần cấu hình Google Client ID/Secret riêng trong phần cài đặt đăng nhập.
  const googleSignIn = async () => {
    setGoogleBusy(true);
    try {
      const redirectTo = `${appUrl()}/dang-nhap${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`;
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error || !data.url) {
        toast.error("Không đăng nhập được bằng Google.");
        return;
      }

      // Hỏi trước máy chủ: Google chưa có Client Secret thì báo rõ thay vì chuyển sang trang lỗi JSON
      const probe = await fetch(data.url, { redirect: "manual" }).catch(() => null);
      if (probe && probe.type !== "opaqueredirect" && !probe.ok) {
        const body = (await probe.json().catch(() => null)) as { msg?: string } | null;
        toast.error(
          body?.msg?.includes("OAuth secret")
            ? "Đăng nhập Google chưa được bật. Bạn dùng email và mật khẩu nhé."
            : "Không đăng nhập được bằng Google.",
        );
        return;
      }
      window.location.assign(data.url);
    } finally {
      setGoogleBusy(false);
    }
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
        <Button
          variant="secondary"
          className="h-11 w-full"
          disabled={googleBusy}
          aria-busy={googleBusy}
          onClick={() => void googleSignIn()}
        >
          {googleBusy ? "Đang chuyển sang Google…" : "Tiếp tục với Google"}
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
