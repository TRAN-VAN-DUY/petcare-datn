import { Link } from "@tanstack/react-router";
import { Mail, MapPin, Phone, UserRound } from "lucide-react";
import { Input } from "@/FE/components/ui/input";
import { Label } from "@/FE/components/ui/label";
import {
  FieldError,
  InfoItem,
  focusRing,
  invalidRing,
} from "@/FE/components/customer/booking/booking-parts";
import type { Profile } from "@/FE/hooks/useAuth";
import { cn } from "@/FE/lib/utils";

/**
 * Thông tin chủ nuôi: lấy từ tài khoản đang đăng nhập.
 * Lần đầu đặt lịch phải điền số điện thoại và địa chỉ (backend lưu vào tài khoản).
 */
export function OwnerInfoSection({
  profile,
  needPhone,
  needAddress,
  phone,
  onPhoneChange,
  address,
  onAddressChange,
  errors = {},
  returnTo,
}: {
  /** Địa chỉ form đặt lịch để trang Tài khoản hiện nút quay lại */
  returnTo: string;
  /** Lời nhắc cho ô chưa điền (chỉ có sau khi bấm Xác nhận) */
  errors?: { phone?: string | undefined; address?: string | undefined };
  profile: Profile | null;
  needPhone: boolean;
  needAddress: boolean;
  phone: string;
  onPhoneChange: (value: string) => void;
  address: string;
  onAddressChange: (value: string) => void;
}) {
  return (
    <section
      data-reveal
      className="rounded-3xl bg-card p-5 shadow-[0_16px_40px_-34px_rgb(0_0_0/0.5)] ring-1 ring-border sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold tracking-[-0.01em]">Thông tin chủ nuôi</h2>
        <Link
          to="/tai-khoan"
          search={{ returnTo }}
          className={`inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-primary hover:underline ${focusRing}`}
        >
          Sửa thông tin
        </Link>
      </div>
      <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <InfoItem icon={UserRound} label="Họ và tên" value={profile?.full_name} />
        <InfoItem icon={Mail} label="Email" value={profile?.email} />
        {!needPhone && <InfoItem icon={Phone} label="Số điện thoại" value={profile?.phone} />}
        {!needAddress && <InfoItem icon={MapPin} label="Địa chỉ" value={profile?.address} />}
      </dl>
      {(needPhone || needAddress) && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <p className="text-sm text-muted-foreground sm:col-span-2">
            Lần đầu đặt lịch, bạn điền thêm thông tin liên hệ. Chúng tôi lưu lại cho các lần sau.
          </p>
          {needPhone && (
            <div id="field-phone" className="scroll-mt-28 space-y-2">
              <Label htmlFor="phone">Số điện thoại</Label>
              <Input
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => onPhoneChange(e.target.value)}
                placeholder="Ví dụ: 0912 345 678"
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? "phone-error" : undefined}
                className={cn("h-12 rounded-xl", errors.phone && invalidRing)}
              />
              <FieldError id="phone-error" message={errors.phone} />
            </div>
          )}
          {needAddress && (
            <div
              id="field-address"
              className={cn("scroll-mt-28 space-y-2", !needPhone && "sm:col-span-2")}
            >
              <Label htmlFor="address">Địa chỉ</Label>
              <Input
                id="address"
                autoComplete="street-address"
                value={address}
                onChange={(e) => onAddressChange(e.target.value)}
                placeholder="Số nhà, đường, quận"
                aria-invalid={!!errors.address}
                aria-describedby={errors.address ? "address-error" : undefined}
                className={cn("h-12 rounded-xl", errors.address && invalidRing)}
              />
              <FieldError id="address-error" message={errors.address} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
