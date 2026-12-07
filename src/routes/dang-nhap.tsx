import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, PawPrint } from "lucide-react";
import { useAuth } from "@/FE/hooks/useAuth";
import { GoogleSignInButton } from "@/FE/components/customer/google-sign-in";
import { ApiError, errorMessage } from "@/FE/lib/errors";
import type { Role } from "@/FE/types";

export const Route = createFileRoute("/dang-nhap")({
  validateSearch: (search: Record<string, unknown>): { returnTo?: string } => {
    const returnTo = search["returnTo"];
    // Chỉ nhận đường dẫn trong trang ("/..."); chặn "//tên-miền-khác" và "/\..." để không bị đẩy sang trang lạ
    return typeof returnTo === "string" && /^\/(?![/\\])/.test(returnTo) ? { returnTo } : {};
  },
  head: () => ({
    meta: [
      { title: "Đăng nhập — PetCare Clinic" },
      {
        name: "description",
        content: "Đăng nhập bằng Google để đặt lịch khám và theo dõi hồ sơ bệnh án của bé cưng.",
      },
      { property: "og:title", content: "Đăng nhập PetCare Clinic" },
      { property: "og:description", content: "Quản lý thú cưng và lịch hẹn của bạn." },
    ],
  }),
  component: AuthPage,
});

/** Trang đích sau đăng nhập: nhân viên vào khu làm việc, khách quay lại trang đang xem */
function destination(role: Role, returnTo: string | undefined) {
  if (role === "ADMIN") return "/admin";
  if (role === "DOCTOR") return "/bac-si";
  if (role === "NURSE") return "/y-ta";
  return returnTo ?? "/";
}

function AuthPage() {
  const navigate = useNavigate();
  const { user, loginWithGoogle } = useAuth();
  const { returnTo } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user && !busy) void navigate({ href: destination(user.role, returnTo) });
  }, [user, busy, navigate, returnTo]);

  const onCredential = async (credential: string) => {
    setBusy(true);
    setError("");
    try {
      const account = await loginWithGoogle(credential);
      toast.success(`Chào ${account.fullName || "bạn"}, đăng nhập thành công`);
      void navigate({ href: destination(account.role, returnTo) });
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 403
          ? "Tài khoản của bạn đang bị khoá. Bạn liên hệ phòng khám để được hỗ trợ nhé."
          : errorMessage(e),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-aura mx-auto flex max-w-md flex-col px-4 py-16">
      <div className="flex items-center gap-2 self-center">
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <PawPrint className="size-5" aria-hidden />
        </span>
        <span className="font-display text-xl font-semibold">PetCare Clinic</span>
      </div>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        Đăng nhập xong, bạn sẽ quay lại đúng trang đang thực hiện.
      </p>

      <div className="mt-8 rounded-2xl p-6 glass-card lift-hover shine-hover">
        <h1 className="text-balance text-center font-display text-2xl font-bold">
          Đăng nhập hoặc tạo tài khoản
        </h1>
        <p className="mx-auto mt-2 max-w-[40ch] text-center text-sm text-muted-foreground">
          Bạn dùng tài khoản Google. Lần đầu đăng nhập, chúng tôi tự tạo tài khoản chủ nuôi theo
          email Google của bạn.
        </p>

        <div className="mt-6" aria-busy={busy}>
          {busy ? (
            <p
              role="status"
              className="flex min-h-11 items-center justify-center gap-2 text-sm text-muted-foreground"
            >
              <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
              Đang đăng nhập…
            </p>
          ) : (
            <GoogleSignInButton onCredential={(c) => void onCredential(c)} />
          )}
        </div>

        {error && (
          <p role="alert" className="mt-4 text-center text-sm font-semibold text-destructive">
            {error}
          </p>
        )}

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Chúng tôi dùng email để gửi xác nhận lịch hẹn và báo khi bé cưng khám xong.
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
