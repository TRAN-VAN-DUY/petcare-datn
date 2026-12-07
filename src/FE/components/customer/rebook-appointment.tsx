import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { CalendarSync, Loader2 } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { useFetchMyAppointment } from "@/FE/hooks/queries/use-customer";
import { errorMessage } from "@/FE/lib/errors";
import type { Appointment, AppointmentDetail } from "@/FE/types";
import { cn } from "@/FE/lib/utils";

/** Lịch đã khám xong hoặc đã hủy thì khách đặt lại được cùng dịch vụ, cùng bé */
export function canRebookAppointment(appt: Appointment): boolean {
  return appt.status === "COMPLETED" || appt.status === "CANCELLED";
}

/** Lịch sắp tới (chưa khám xong, chưa hủy): cho đặt cùng dịch vụ cho một bé cưng khác */
export function canBookForOtherPet(appt: Appointment): boolean {
  return appt.status === "BOOKED" || appt.status === "CHECKED_IN" || appt.status === "IN_PROGRESS";
}

/**
 * Nút "Đặt lại lịch hẹn": mở form Đặt lịch với các dịch vụ và bé cưng của lịch cũ.
 * Ngày, giờ, bác sĩ để trống cho khách chọn lại. Không thêm dịch vụ vào Dịch vụ đã chọn.
 * Dòng ở danh sách không có mã dịch vụ nên tải chi tiết lịch (dùng lại cache nếu đã có).
 */
export function RebookAppointmentButton({
  appt,
  className,
  variant = "outline",
  otherPet = false,
}: {
  appt: Appointment | AppointmentDetail;
  className?: string;
  /** "default": nút chính màu xanh chủ đạo (trang chi tiết); "outline": nút phụ trong danh sách */
  variant?: "default" | "outline";
  /** Đặt cùng dịch vụ cho bé cưng khác: không điền sẵn bé của lịch cũ */
  otherPet?: boolean;
}) {
  const navigate = useNavigate();
  const fetchAppointment = useFetchMyAppointment();
  const [loading, setLoading] = useState(false);

  const rebook = async () => {
    let detail: AppointmentDetail;
    if ("services" in appt) {
      detail = appt;
    } else {
      setLoading(true);
      try {
        detail = await fetchAppointment(appt.id);
      } catch (error) {
        setLoading(false);
        toast.error(`Chưa mở được lịch hẹn TC${appt.id}: ${errorMessage(error)}`);
        return;
      }
      setLoading(false);
    }

    const services = [...new Set(detail.services.map((s) => s.service_id))].join(",");
    if (!services) {
      toast.info("Lịch hẹn này không còn dịch vụ nào, bạn chọn dịch vụ mới nhé.");
      void navigate({ to: "/dich-vu" });
      return;
    }
    void navigate({
      to: "/dat-lich",
      search: otherPet ? { services } : { services, petId: detail.pet_id },
    });
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={variant === "default" ? "default" : "sm"}
      onClick={() => void rebook()}
      disabled={loading}
      aria-busy={loading || undefined}
      className={cn(
        "min-h-11 gap-1.5 rounded-xl",
        variant === "default" && "px-5 text-sm font-semibold",
        className,
      )}
    >
      {loading ? (
        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
      ) : (
        <CalendarSync className="size-4" aria-hidden />
      )}
      {otherPet ? "Đặt cho bé khác" : "Đặt lại lịch hẹn"}
    </Button>
  );
}
