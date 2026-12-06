import { PawPrint } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/FE/lib/utils";
import { Card, CardContent } from "@/FE/components/ui/card";
import { type AppointmentStatus, type StaffAppointmentDetail } from "@/FE/types";
import { formatVND } from "@/FE/lib/format";
import { formatDateDMY, GENDER_LABEL, petNeuteredLabel, petWeightLabel } from "@/FE/lib/pet-format";
import {
  CHECK_IN_LABEL,
  EXAM_STATUS_LABEL,
  formatDateTimeVi,
  PAYMENT_STATUS_LABEL,
} from "@/FE/lib/staff-format";

const EXAM_TONE: Record<AppointmentStatus, string> = {
  BOOKED: "border-teal-200 bg-accent text-teal-900",
  CHECKED_IN: "border-amber-200 bg-amber-50 text-amber-900",
  IN_PROGRESS: "border-amber-200 bg-amber-50 text-amber-900",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-900",
  CANCELLED: "border-slate-300 bg-muted text-slate-700",
};

const CHECK_IN_TONE = (status: AppointmentStatus) =>
  CHECK_IN_LABEL(status) === "Đã check-in"
    ? "border-sky-200 bg-sky-50 text-sky-900"
    : "border-slate-300 bg-muted text-slate-700";

// Ba thẻ đầu hồ sơ khám: chủ sở hữu, thông tin bé cưng, thanh toán và trạng thái.
// showDoctorName: y tá xem hồ sơ thì hiện thêm tên bác sĩ dưới ngày giờ khám.
export function AppointmentSummaryCards({
  detail,
  showDoctorName = false,
}: {
  detail: StaffAppointmentDetail;
  showDoctorName?: boolean;
}) {
  return (
    <>
      <Card className="rounded-[24px] border-slate-200 bg-card shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:rounded-[28px]">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Chủ sở hữu
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-950">{detail.customer_name}</p>
            <p className="mt-1 text-sm text-slate-700">
              {detail.customer_phone || "Chưa có số điện thoại"} · {detail.customer_email}
            </p>
          </div>
          {/* Tổng số tiền của lịch hẹn: thông tin chung, tách khỏi ô trạng thái thanh toán */}
          <div className="shrink-0 rounded-2xl bg-secondary px-5 py-3 sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Tổng số tiền
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-slate-950">
              {formatVND(detail.total_amount)}
            </p>
          </div>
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
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
          <StatusBox label="Thanh toán">
            <StatusTag
              className={
                detail.payment_status === "PAID"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }
            >
              {PAYMENT_STATUS_LABEL[detail.payment_status]}
            </StatusTag>
          </StatusBox>
          <StatusBox label="Ngày giờ khám">
            <StatusTag className="border-slate-300 bg-card text-slate-900">
              {formatDateTimeVi(detail.start_at)}
            </StatusTag>
            {showDoctorName && (
              <p className="mt-2 text-sm text-slate-700">BS. {detail.doctor_name}</p>
            )}
          </StatusBox>
          <StatusBox label="Check-in">
            <StatusTag className={CHECK_IN_TONE(detail.status)}>
              {CHECK_IN_LABEL(detail.status)}
            </StatusTag>
          </StatusBox>
          <StatusBox label="Trạng thái khám">
            <StatusTag className={EXAM_TONE[detail.status]}>
              {EXAM_STATUS_LABEL[detail.status]}
            </StatusTag>
          </StatusBox>
        </CardContent>
      </Card>
    </>
  );
}

/** Một ô trạng thái: nhãn in hoa phía trên, giá trị bên dưới */
function StatusBox({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-secondary p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">{label}</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

/** Nhãn trạng thái dùng chung cho cả 4 ô: cùng cỡ chữ, độ đậm, khung */
function StatusTag({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex min-h-9 items-center rounded-full border px-4 text-sm font-semibold tabular-nums",
        className,
      )}
    >
      {children}
    </span>
  );
}
