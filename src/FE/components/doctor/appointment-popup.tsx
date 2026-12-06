import { PawPrint } from "lucide-react";
import { Badge } from "@/FE/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/FE/components/ui/dialog";
import { type AppointmentRow } from "@/FE/types";
import { formatVND } from "@/FE/lib/format";
import { formatDateTimeVi, PAYMENT_STATUS_LABEL } from "@/FE/lib/staff-format";
import { formatDateDMY, GENDER_LABEL, petNeuteredLabel, petWeightLabel } from "@/FE/lib/pet-format";

// Popup thông tin lịch hẹn: chủ sở hữu, thông tin thú cưng, thanh toán và ngày giờ khám.
export function AppointmentPopup({
  appointment,
  onClose,
}: {
  appointment: AppointmentRow | null;
  onClose: () => void;
}) {
  const fieldClass = "text-xs font-semibold uppercase tracking-wide text-slate-600";
  const valueClass = "mt-1 text-sm text-slate-900";

  return (
    <Dialog open={appointment !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-200 bg-card text-slate-900 sm:max-w-lg">
        {appointment && (
          <>
            <DialogHeader>
              <DialogTitle className="text-xl text-slate-950">
                {appointment.customer_name || "Chưa cập nhật"}
              </DialogTitle>
              <DialogDescription className="text-base font-semibold text-teal-800">
                {appointment.pet_name}
              </DialogDescription>
            </DialogHeader>

            <div className="flex items-center gap-4">
              {appointment.pet_avatar_url ? (
                <img
                  src={appointment.pet_avatar_url}
                  alt={`Ảnh của ${appointment.pet_name}`}
                  width={80}
                  height={80}
                  loading="lazy"
                  className="size-20 shrink-0 rounded-2xl object-cover"
                />
              ) : (
                <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-muted text-slate-500">
                  <PawPrint className="size-8" />
                </div>
              )}
              <div className="grid flex-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className={fieldClass}>Tên bé</p>
                  <p className={valueClass}>{appointment.pet_name}</p>
                </div>
                <div>
                  <p className={fieldClass}>Loài</p>
                  <p className={valueClass}>{appointment.pet_species || "Chưa cập nhật"}</p>
                </div>
                <div>
                  <p className={fieldClass}>Giới tính</p>
                  <p className={valueClass}>
                    {appointment.pet_gender
                      ? GENDER_LABEL[appointment.pet_gender]
                      : "Chưa cập nhật"}
                  </p>
                </div>
                <div>
                  <p className={fieldClass}>Giống</p>
                  <p className={valueClass}>{appointment.pet_breed || "Chưa cập nhật"}</p>
                </div>
                <div>
                  <p className={fieldClass}>Ngày sinh</p>
                  <p className={valueClass}>{formatDateDMY(appointment.pet_birth_date)}</p>
                </div>
                <div>
                  <p className={fieldClass}>Cân nặng</p>
                  <p className={valueClass}>{petWeightLabel(appointment.pet_weight_kg)}</p>
                </div>
                <div>
                  <p className={fieldClass}>Đặc điểm nhận dạng</p>
                  <p className={valueClass}>
                    {appointment.pet_identifying_marks || "Chưa cập nhật"}
                  </p>
                </div>
                <div>
                  <p className={fieldClass}>Triệt sản</p>
                  <p className={valueClass}>{petNeuteredLabel(appointment.pet_is_neutered)}</p>
                </div>
                <div className="sm:col-span-2">
                  <p className={fieldClass}>Ghi chú</p>
                  <p className={`${valueClass} whitespace-pre-line`}>
                    {appointment.pet_note || "Chưa cập nhật"}
                  </p>
                </div>
              </div>
            </div>

            <p className="flex items-baseline gap-2">
              <span className={fieldClass}>Tổng số tiền:</span>
              <span className="text-base font-semibold text-slate-950">
                {formatVND(appointment.total_amount)}
              </span>
            </p>

            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-secondary p-4 sm:grid-cols-2">
              <div>
                <p className={fieldClass}>Thanh toán</p>
                <div className="mt-1">
                  <Badge
                    variant="outline"
                    className={
                      appointment.payment_status === "PAID"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-amber-200 bg-amber-50 text-amber-900"
                    }
                  >
                    {PAYMENT_STATUS_LABEL[appointment.payment_status]}
                  </Badge>
                </div>
              </div>
              <div>
                <p className={fieldClass}>Ngày giờ khám</p>
                <p className={valueClass}>{formatDateTimeVi(appointment.start_at)}</p>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
