import { Link } from "@tanstack/react-router";
import { Clock, MapPin, PawPrint, Phone } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border/60 bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <PawPrint className="size-5" />
            </span>
            <span className="font-display text-lg font-semibold">PetCare Clinic</span>
          </div>
          <p className="mt-4 max-w-sm text-sm text-muted-foreground">
            Phòng khám thú cưng với đội ngũ bác sĩ tận tâm, trang thiết bị hiện đại và trợ lý ảo hỗ
            trợ bạn 24/7.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Liên kết</h3>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to="/dich-vu" className="hover:text-foreground">
                Dịch vụ
              </Link>
            </li>
            <li>
              <Link to="/gioi-thieu" className="hover:text-foreground">
                Về chúng tôi
              </Link>
            </li>
            <li>
              <Link to="/dat-lich" className="hover:text-foreground">
                Đặt lịch hẹn
              </Link>
            </li>
            <li>
              <Link to="/yeu-thich" className="hover:text-foreground">
                Dịch vụ yêu thích
              </Link>
            </li>
            <li>
              <Link to="/goc-cham-soc" className="hover:text-foreground">
                Góc chăm sóc
              </Link>
            </li>
            <li>
              <Link to="/hoi-dap" className="hover:text-foreground">
                Hỏi đáp
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Chi nhánh</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
              120 Nguyễn Trãi, Thanh Xuân, Hà Nội
            </li>
            <li className="flex gap-2">
              <Phone className="mt-0.5 size-4 shrink-0 text-primary" />
              1900 6868
            </li>
            <li className="flex gap-2">
              <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
              08:00 – 20:00 mỗi ngày
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} PetCare Clinic. Mọi quyền được bảo lưu.
      </div>
    </footer>
  );
}
