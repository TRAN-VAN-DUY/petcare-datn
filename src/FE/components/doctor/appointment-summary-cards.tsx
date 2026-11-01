import { PawPrint } from "lucide-react";
import { Badge } from "@/FE/components/ui/badge";
import { Card, CardContent } from "@/FE/components/ui/card";
import { type DoctorAppointmentDetail } from "@/FE/types";
import { formatVND } from "@/FE/lib/format";
import { formatDateDMY, GENDER_LABEL, petNeuteredLabel, petWeightLabel } from "@/FE/lib/pet-format";
import {
  APPOINTMENT_STATUS_LABEL,
  formatDateTimeVi,
  PAYMENT_STATUS_LABEL,
} from "@/FE/lib/staff-format";

// Ba thẻ đầu hồ sơ khám: chủ sở hữu, thông tin bé cưng, thanh toán và trạng thái.
export function AppointmentSummaryCards({ detail }: { detail: DoctorAppointmentDetail }) {
  return (
    <>
      <Card className="rounded-[24px] border-slate-200 bg-card shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardContent className="p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Chủ sở hữu</p>
          <p className="mt-1 text-2xl font-bold text-slate-950">{detail.customer_name}</p>
          <p className="mt-1 text-sm text-slate-700">
            {detail.customer_phone || "Chưa có số điện thoại"} · {detail.customer_email}
          </p>
        </CardContent>
      </Card>

      <Card className="rounded-[24px] border-slate-200 bg-card shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardContent className="grid gap-5 p-5 sm:grid-cols-[96px_1fr] sm:p-6">
          {detail.pet_avatar_url ? (
            <img
              src={detail.pet_avatar_url}
              alt={`Ảnh của ${detail.pet_name}`}
              width={96}
              height={96}
              loading="lazy"
              className="size-24 rounded-2xl object-cover"
            />
          ) : (
            <div className="flex size-24 items-center justify-center rounded-2xl bg-muted text-slate-500">
              <PawPrint className="size-9" />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Tên bé</p>
              <p className="mt-1 text-base font-semibold text-slate-950">{detail.pet_name}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Loài</p>
              <p className="mt-1 text-base text-slate-950">
                {detail.pet_species || "Chưa cập nhật"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Giới tính
              </p>
              <p className="mt-1 text-base text-slate-950">
                {detail.pet_gender ? GENDER_LABEL[detail.pet_gender] : "Chưa cập nhật"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Giống</p>
              <p className="mt-1 text-base text-slate-950">{detail.pet_breed || "Chưa cập nhật"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Ngày sinh
              </p>
              <p className="mt-1 text-base text-slate-950">
                {formatDateDMY(detail.pet_birth_date)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Cân nặng
              </p>
              <p className="mt-1 text-base text-slate-950">
                {petWeightLabel(detail.pet_weight_kg)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Đặc điểm nhận dạng
              </p>
              <p className="mt-1 text-base text-slate-950">
                {detail.pet_identifying_marks || "Chưa cập nhật"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Triệt sản
              </p>
              <p className="mt-1 text-base text-slate-950">
                {petNeuteredLabel(detail.pet_is_neutered)}
              </p>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Ghi chú
              </p>
              <p className="mt-1 whitespace-pre-line text-base text-slate-950">
                {detail.pet_note || "Chưa cập nhật"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[24px] border-slate-200 bg-card shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardContent className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-secondary p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Thanh toán
            </p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <Badge
                variant="outline"
                className={`px-3 py-1 text-sm ${
                  detail.payment_status === "PAID"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                {PAYMENT_STATUS_LABEL[detail.payment_status]}
              </Badge>
              <span className="text-2xl font-bold tracking-tight text-slate-950">
                {formatVND(detail.total_amount)}
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-secondary p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Ngày giờ khám
            </p>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-950">
              {formatDateTimeVi(detail.start_at)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-secondary p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Trạng thái khám
            </p>
            <Badge variant="outline" className="mt-3 border-teal-200 bg-accent text-teal-900">
              {APPOINTMENT_STATUS_LABEL[detail.status]}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
