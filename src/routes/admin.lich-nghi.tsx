import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, CalendarOff, Check, X } from "lucide-react";
import { api, errorMessage } from "@/FE/lib/api";
import type { LeaveRequest, LeaveStatus } from "@/FE/lib/api-types";
import { LEAVE_SESSION, LEAVE_STATE, formatApiDate, formatApiDateTime } from "@/FE/lib/format";
import { WEEKDAY_LABEL, useAdminRefresh, useLeaves, weekdayOf } from "@/FE/lib/admin-api";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  AdminDialog,
  EmptyState,
  ErrorBlock,
  Field,
  FilterChips,
  LoadingBlock,
  PageHeader,
  Panel,
  StatusPill,
  fieldClass,
  type Tone,
} from "@/FE/components/admin/admin-ui";

export const Route = createFileRoute("/admin/lich-nghi")({
  component: LeavesPage,
});

const STATUS_TONE: Record<string, Tone> = {
  PENDING: "warn",
  APPROVED: "accent",
  REJECTED: "danger",
};

function LeavesPage() {
  const [status, setStatus] = useState<LeaveStatus | "">("PENDING");
  const [rejecting, setRejecting] = useState<LeaveRequest | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const refresh = useAdminRefresh();
  const { data, isLoading, isError, refetch } = useLeaves(status);
  const list = data ?? [];

  const review = async (
    leave: LeaveRequest,
    next: "APPROVED" | "REJECTED",
    rejectReason?: string,
  ) => {
    setBusyId(leave.id);
    try {
      await api.put(`/admin/leaves/${leave.id}`, { status: next, rejectReason });
      toast.success(next === "APPROVED" ? "Đã duyệt đơn nghỉ" : "Đã từ chối đơn nghỉ");
      refresh("leaves", "schedules");
      setRejecting(null);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Vận hành"
        title="Duyệt lịch nghỉ"
        description="Bác sĩ đăng ký nghỉ tối đa 1 buổi mỗi tuần, gửi vào cuối tuần trước, không cộng dồn. Chỉ buổi nghỉ đã duyệt mới bị loại khi khách đặt lịch."
      />

      <FilterChips
        label="Lọc đơn nghỉ"
        value={status}
        onChange={setStatus}
        options={[
          { value: "PENDING", label: "Chờ duyệt" },
          { value: "APPROVED", label: "Đã duyệt" },
          { value: "REJECTED", label: "Từ chối" },
          { value: "", label: "Tất cả" },
        ]}
      />

      <Panel bodyClassName="p-0 md:p-0">
        {isLoading ? (
          <LoadingBlock />
        ) : isError ? (
          <ErrorBlock onRetry={() => void refetch()} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={CalendarOff}
            title={status === "PENDING" ? "Không có đơn nào chờ duyệt" : "Chưa có đơn nghỉ nào"}
            description="Đơn nghỉ bác sĩ gửi lên sẽ hiện ở đây."
          />
        ) : (
          <ul className="divide-y divide-border">
            {list.map((l) => {
              const date = l.leave_date.slice(0, 10);
              return (
                <li key={l.id} className="flex flex-wrap items-start gap-4 px-4 py-4 md:px-6">
                  <div className="grid w-16 shrink-0 place-items-center rounded-xl bg-secondary py-2 text-center">
                    <span className="admin-label text-muted-foreground">
                      {WEEKDAY_LABEL[weekdayOf(date)]}
                    </span>
                    <span className="font-display text-xl font-bold tabular-nums">
                      {Number(date.slice(8, 10))}
                    </span>
                  </div>
                  <div className="min-w-[200px] flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{l.doctor_name}</p>
                      <StatusPill tone={STATUS_TONE[l.status] ?? "neutral"}>
                        {LEAVE_STATE[l.status] ?? l.status}
                      </StatusPill>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {LEAVE_SESSION[l.session] ?? l.session} · {formatApiDate(date)}
                      {l.created_at && ` · gửi lúc ${formatApiDateTime(l.created_at)}`}
                    </p>
                    {l.reason && <p className="mt-2 max-w-[65ch] text-sm">“{l.reason}”</p>}
                    {l.reject_reason && (
                      <p className="mt-2 text-sm text-destructive">
                        Lý do từ chối: {l.reject_reason}
                      </p>
                    )}
                    {l.hasAppointments && l.status !== "REJECTED" && (
                      <p className="mt-2 flex items-start gap-2 text-sm text-warning">
                        <AlertTriangle className="mt-1 size-4 shrink-0" aria-hidden />
                        Buổi này đã có lịch hẹn của khách. Nếu duyệt, bạn cần liên hệ khách để đổi
                        lịch.
                      </p>
                    )}
                  </div>
                  {l.status === "PENDING" && (
                    <div className="flex w-full gap-2 sm:w-auto">
                      <AdminButton
                        variant="danger"
                        icon={X}
                        className="flex-1 sm:flex-none"
                        disabled={busyId === l.id}
                        onClick={() => setRejecting(l)}
                      >
                        Từ chối
                      </AdminButton>
                      <AdminButton
                        icon={Check}
                        className="flex-1 sm:flex-none"
                        loading={busyId === l.id}
                        onClick={() => void review(l, "APPROVED")}
                      >
                        Duyệt
                      </AdminButton>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {rejecting && (
        <RejectDialog
          leave={rejecting}
          busy={busyId === rejecting.id}
          onClose={() => setRejecting(null)}
          onConfirm={(reason) => void review(rejecting, "REJECTED", reason)}
        />
      )}
    </div>
  );
}

function RejectDialog({
  leave,
  busy,
  onClose,
  onConfirm,
}: {
  leave: LeaveRequest;
  busy: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  return (
    <AdminDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Từ chối đơn nghỉ"
      description={`${leave.doctor_name} · ${formatApiDate(leave.leave_date)} · ${LEAVE_SESSION[leave.session] ?? ""}`}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>
            Huỷ
          </AdminButton>
          <AdminButton
            loading={busy}
            className={cn("bg-destructive text-destructive-foreground hover:bg-destructive/90")}
            onClick={() => onConfirm(reason.trim())}
          >
            Từ chối đơn
          </AdminButton>
        </>
      }
    >
      <Field label="Lý do từ chối" htmlFor="reject-reason" hint="Bác sĩ sẽ thấy lý do này.">
        <textarea
          id="reject-reason"
          rows={3}
          className={cn(fieldClass, "py-2")}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          autoFocus
        />
      </Field>
    </AdminDialog>
  );
}
