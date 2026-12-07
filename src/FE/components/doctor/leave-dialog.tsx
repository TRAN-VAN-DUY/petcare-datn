import { useState } from "react";
import { toast } from "sonner";
import { DateField } from "@/FE/components/doctor/date-field";
import {
  addDays,
  createDateKey,
  shiftLabels,
  type LeaveFormState,
} from "@/FE/components/doctor/doctor-portal-model";
import { Badge } from "@/FE/components/ui/badge";
import { Button } from "@/FE/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/FE/components/ui/dialog";
import { Textarea } from "@/FE/components/ui/textarea";
import { useRegisterLeaveMutation } from "@/FE/hooks/queries/use-doctor";
import { ApiError } from "@/FE/lib/errors";

// Hộp đăng kí nghỉ một ca. Luôn được gắn ở trang nên nội dung đang gõ vẫn còn khi đóng mở lại.
export function LeaveDialog({
  open,
  onOpenChange,
  leaveRequests,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leaveRequests: LeaveFormState[];
}) {
  const [leaveForm, setLeaveForm] = useState<LeaveFormState>({
    date: createDateKey(addDays(new Date(), 1)),
    shift: "sang",
    reason: "",
  });

  // Tuần đã có buổi nghỉ: backend trả mã EXTRA_LEAVE_NEEDS_CONFIRM, hiện cảnh báo để bác sĩ xác nhận vẫn gửi
  const [extraWarning, setExtraWarning] = useState<string | null>(null);

  const updateForm = (patch: Partial<LeaveFormState>) => {
    setLeaveForm((previous) => ({ ...previous, ...patch }));
    if (patch.date !== undefined || patch.shift !== undefined) setExtraWarning(null);
  };

  const leaveMutation = useRegisterLeaveMutation({
    onSuccess: () => {
      onOpenChange(false);
      setExtraWarning(null);
      setLeaveForm((previous) => ({ ...previous, reason: "" }));
      toast.success("Đã gửi yêu cầu nghỉ, chờ quản lý duyệt.");
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === "EXTRA_LEAVE_NEEDS_CONFIRM") {
        setExtraWarning(error.message);
        return;
      }
      toast.error(
        error instanceof Error ? error.message : "Gửi yêu cầu thất bại, vui lòng thử lại.",
      );
    },
  });

  const handleLeaveSubmit = () => {
    if (!leaveForm.reason.trim()) {
      toast.error("Vui lòng nhập lý do nghỉ.");
      return;
    }
    leaveMutation.mutate({
      leaveDate: leaveForm.date,
      session: leaveForm.shift === "sang" ? "MORNING" : "AFTERNOON",
      reason: leaveForm.reason.trim(),
      ...(extraWarning ? { confirmExtra: true } : {}),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-200 bg-card text-slate-900 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Đăng kí lịch nghỉ</DialogTitle>
          <DialogDescription className="text-slate-700">
            Chọn ngày, ca làm và lý do nghỉ để gửi yêu cầu cho quản lý.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-4 md:grid-cols-2" data-reveal>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-800">Ngày nghỉ</label>
              <DateField
                ariaLabel="Ngày nghỉ"
                value={leaveForm.date}
                onChange={(value) => updateForm({ date: value })}
                className="border-slate-300 bg-card text-slate-900"
              />
            </div>
            <div>
              <label
                htmlFor="leave-shift"
                className="mb-2 block text-sm font-medium text-slate-800"
              >
                Ca
              </label>
              <select
                id="leave-shift"
                value={leaveForm.shift}
                onChange={(event) =>
                  updateForm({ shift: event.target.value as LeaveFormState["shift"] })
                }
                className="flex h-11 w-full cursor-pointer rounded-md border border-slate-300 bg-card px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="sang">Sáng</option>
                <option value="chieu">Chiều</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="leave-reason" className="mb-2 block text-sm font-medium text-slate-800">
              Lý do nghỉ
            </label>
            <Textarea
              id="leave-reason"
              value={leaveForm.reason}
              onChange={(event) => updateForm({ reason: event.target.value })}
              placeholder="Ví dụ: Được nghỉ để chăm sóc gia đình, đi khám sức khỏe cá nhân..."
              className="min-h-[120px] border-slate-300 bg-card text-slate-900 placeholder:text-slate-500"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-secondary p-3 text-sm text-slate-700">
            {leaveRequests.length > 0 ? (
              <div className="space-y-2">
                <p className="font-semibold text-slate-900">Yêu cầu nghỉ gần nhất</p>
                {leaveRequests.slice(0, 2).map((request, index) => (
                  <div
                    key={`${request.date}-${index}`}
                    className="flex items-center justify-between gap-2"
                  >
                    <span>{request.date}</span>
                    <Badge variant="outline" className="uppercase">
                      {shiftLabels[request.shift]}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p>Chưa có lịch nghỉ nào.</p>
            )}
          </div>

          {extraWarning && (
            <p
              role="alert"
              className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
            >
              {extraWarning}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            className="min-h-11 border-slate-200 bg-muted text-slate-900 hover:bg-border"
            onClick={() => onOpenChange(false)}
          >
            Hủy
          </Button>
          <Button
            type="button"
            disabled={leaveMutation.isPending}
            className="min-h-11 bg-primary text-white hover:bg-primary/90"
            onClick={handleLeaveSubmit}
          >
            {leaveMutation.isPending
              ? "Đang gửi..."
              : extraWarning
                ? "Vẫn gửi đăng ký"
                : "Gửi đăng ký"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
