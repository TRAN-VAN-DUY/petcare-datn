import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarX2, Loader2 } from "lucide-react";
import { Button } from "@/FE/components/ui/button";
import { Label } from "@/FE/components/ui/label";
import { Textarea } from "@/FE/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/FE/components/ui/alert-dialog";
import { http } from "@/FE/services/http-client";
import { errorMessage } from "@/FE/lib/errors";
import type { Appointment } from "@/FE/types";
import { formatApiDate, formatApiTime, parseApiDate } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";

const DEFAULT_REASON = "Khách tự hủy lịch hẹn";

/** Khách tự hủy được khi lịch chưa khám, chưa thanh toán và chưa tới giờ hẹn (backend kiểm tra lại) */
export function canCancelAppointment(appt: Appointment): boolean {
  return (
    appt.status === "BOOKED" &&
    appt.payment_status !== "PAID" &&
    parseApiDate(appt.start_at).getTime() > Date.now()
  );
}

/** Nút hủy lịch hẹn kèm hộp xác nhận và ô lý do. POST /me/appointments/{id}/cancel */
export function CancelAppointmentButton({
  appt,
  className,
}: {
  appt: Appointment;
  className?: string;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const reasonId = `cancel-reason-${appt.id}`;

  const confirm = async () => {
    setSaving(true);
    try {
      await http.post(`/me/appointments/${appt.id}/cancel`, {
        reason: reason.trim() || DEFAULT_REASON,
      });
      toast.success(`Đã hủy lịch hẹn TC${appt.id}`);
      setOpen(false);
      setReason("");
      void qc.invalidateQueries({ queryKey: ["my-appointments"] });
      void qc.invalidateQueries({ queryKey: ["my-appointment", appt.id] });
      void qc.invalidateQueries({ queryKey: ["my-pet-detail", appt.pet_id] });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={(v) => !saving && setOpen(v)}>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "min-h-11 gap-2 rounded-xl border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive",
            className,
          )}
        >
          <CalendarX2 className="size-4" aria-hidden />
          Hủy lịch
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hủy lịch hẹn của bé {appt.pet_name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Lịch lúc {formatApiTime(appt.start_at)} ngày {formatApiDate(appt.start_at)} với{" "}
            {appt.doctor_name} sẽ bị hủy và giờ này được nhường cho bạn khác. Bạn có thể đặt lại
            lịch mới bất cứ lúc nào.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2">
          <Label htmlFor={reasonId}>Lý do hủy (không bắt buộc)</Label>
          <Textarea
            id={reasonId}
            rows={3}
            maxLength={400}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ví dụ: bé đã khỏe, tôi bận đột xuất…"
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-11 rounded-xl" disabled={saving}>
            Giữ lịch
          </AlertDialogCancel>
          {/* Không dùng AlertDialogAction vì nó tự đóng hộp trước khi gọi API xong */}
          <Button
            variant="destructive"
            className="min-h-11 rounded-xl"
            disabled={saving}
            onClick={() => void confirm()}
          >
            {saving && <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden />}
            Xác nhận hủy
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
