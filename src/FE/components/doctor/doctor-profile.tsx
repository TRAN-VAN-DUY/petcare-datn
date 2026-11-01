import { ArrowLeft, CheckCircle2, Clock3, MapPin, UserRoundCheck } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Card, CardContent } from "@/FE/components/ui/card";

export type DoctorProfileInfo = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  avatar: string;
};

// Trang thông tin cá nhân của bác sĩ (chỉ xem).
export function DoctorProfile({
  profile: {
    fullName: doctorFullName,
    email: doctorEmail,
    phone: doctorPhone,
    address: doctorAddress,
    avatar: doctorAvatar,
  },
  onBack,
}: {
  profile: DoctorProfileInfo;
  onBack: () => void;
}) {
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

      <Card className="rounded-[26px] border-slate-200 bg-card shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
        <CardContent className="p-5 sm:p-8">
          <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
            <img
              src={doctorAvatar}
              alt={`Ảnh đại diện BS. ${doctorFullName}`}
              width={80}
              height={80}
              loading="lazy"
              className="size-20 rounded-full object-cover ring-4 ring-teal-50"
            />
            <div>
              <p className="text-2xl font-bold text-slate-950">BS. {doctorFullName}</p>
              <p className="mt-1 text-sm font-medium text-teal-800">Bác sĩ thú y</p>
              <p className="mt-2 flex items-center gap-2 text-sm text-slate-700">
                <span className="size-2 rounded-full bg-emerald-600" />
                Đang hoạt động
              </p>
            </div>
          </div>

          <div className="grid gap-x-8 gap-y-6 pt-6 sm:grid-cols-2">
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <UserRoundCheck className="size-4 text-teal-700" /> Họ và tên
              </p>
              <p className="mt-2 text-base font-semibold text-slate-950">{doctorFullName}</p>
            </div>
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <CheckCircle2 className="size-4 text-teal-700" /> Email tài khoản
              </p>
              <p className="mt-2 break-words text-base font-semibold text-slate-950">
                {doctorEmail}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <Clock3 className="size-4 text-teal-700" /> Số điện thoại
              </p>
              <p className="mt-2 text-base font-semibold text-slate-950">{doctorPhone}</p>
            </div>
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <MapPin className="size-4 text-teal-700" /> Địa chỉ
              </p>
              <p className="mt-2 text-base font-semibold text-slate-950">{doctorAddress}</p>
            </div>
          </div>
          {/* TODO: cho bác sĩ tự cập nhật hồ sơ cá nhân khi backend có API. Hiện chỉ xem. */}
        </CardContent>
      </Card>
    </section>
  );
}
