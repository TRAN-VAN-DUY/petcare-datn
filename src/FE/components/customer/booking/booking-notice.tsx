import { Link } from "@tanstack/react-router";
import { Button } from "@/FE/components/ui/button";

/**
 * Các màn hình thay cho form đặt lịch: đang chuyển trang, đang kiểm tra đăng nhập,
 * chưa đăng nhập, tài khoản không phải khách
 */
export function BookingNotice({
  kind,
  returnTo,
}: {
  kind: "redirecting" | "checking" | "login" | "not-customer";
  returnTo: string;
}) {
  if (kind === "redirecting") {
    return (
      <div className="px-4 py-24 text-center text-muted-foreground">
        Đang chuyển sang trang Dịch vụ…
      </div>
    );
  }

  // Đang kiểm tra đăng nhập: chưa hiện form để khách chưa đăng nhập không thấy form rồi bị chuyển đi
  if (kind === "checking") {
    return (
      <div role="status" className="px-4 py-24 text-center text-muted-foreground">
        Đang kiểm tra đăng nhập…
      </div>
    );
  }

  if (kind === "login") {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Đăng nhập để đặt lịch</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Chúng tôi cần thông tin của bạn để xác nhận lịch hẹn cho bé cưng.
        </p>
        <Button asChild className="mt-6 h-11">
          <Link to="/dang-nhap" search={{ returnTo }}>
            Đăng nhập
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">Chỉ tài khoản khách đặt được lịch</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Tài khoản nhân viên không đặt lịch cho bé cưng. Bạn đăng nhập bằng tài khoản khách nhé.
      </p>
      <Button asChild className="mt-6 h-11">
        <Link to="/dich-vu">Xem dịch vụ</Link>
      </Button>
    </div>
  );
}
