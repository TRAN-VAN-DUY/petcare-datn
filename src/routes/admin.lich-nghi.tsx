import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, CalendarOff, Check, X, SearchX } from "lucide-react";
import { errorMessage } from "@/FE/lib/errors";
import type { LeaveRequest, LeaveStatus } from "@/FE/types";
import { LEAVE_SESSION, LEAVE_STATE, formatApiDate, formatApiDateTime } from "@/FE/lib/format";
import { WEEKDAY_LABEL, weekdayOf } from "@/FE/lib/date";
import { useLeaves, useReviewLeaveMutation } from "@/FE/hooks/queries/use-admin";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  AdminDialog,
  DataTable,
  EmptyState,
  ErrorBlock,
  Field,
  FilterSelect,
  LoadingBlock,
  PageHeader,
  Panel,
  Pagination,
  StatusPill,
  fieldClass,
  tdClass,
  thClass,
  TableEmptyRow,
  ClearFiltersButton,
  sttThClass,
  SttCell,
  trClass,
  usePaged,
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
  const reviewLeave = useReviewLeaveMutation();
  const { data, isLoading, isError, refetch, isPlaceholderData } = useLeaves(status);
  const list = data ?? [];
  const filtered = status !== "";
  /** Xoá hết bộ lọc một lần để xem tất cả */
  const clearFilters = () => {
    setStatus("");
  };
  const paged = usePaged(list, 20, status);

  const review = async (
    leave: LeaveRequest,
    next: "APPROVED" | "REJECTED",
    rejectReason?: string,
  ) => {
    setBusyId(leave.id);
    try {
      await reviewLeave.mutateAsync({
        id: leave.id,
        status: next,
        rejectReason,
      });
      toast.success(next === "APPROVED" ? "Đã duyệt đơn nghỉ" : "Đã từ chối đơn nghỉ");
      setRejecting(null);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Duyệt lịch nghỉ" />

      <Panel bodyClassName="flex flex-wrap items-center gap-4">
        <FilterSelect
          label="Trạng thái đơn"
          className="min-w-[280px]"
          value={status}
          onChange={setStatus}
          options={[
            { value: "PENDING", label: "Chờ duyệt" },
            { value: "APPROVED", label: "Đã duyệt" },
            { value: "REJECTED", label: "Từ chối" },
            { value: "", label: "Tất cả đơn" },
          ]}
        />
        <ClearFiltersButton active={filtered} onClear={clearFilters} />
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {isLoading ? (
          <LoadingBlock />
        ) : isError ? (
          <ErrorBlock onRetry={() => void refetch()} />
        ) : list.length === 0 && !filtered ? (
          <EmptyState icon={CalendarOff} title="Chưa có đơn nghỉ nào" />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={1040} scrollKey={paged.page} busy={isPlaceholderData}>
              <thead>
                <tr>
                  <th className={sttThClass}>STT</th>
                  <th className={thClass}>Ngày nghỉ</th>
                  <th className={thClass}>Bác sĩ</th>
                  <th className={thClass}>Buổi</th>
                  <th className={thClass}>Lý do</th>
                  <th className={thClass}>Gửi lúc</th>
                  <th className={thClass}>Trạng thái</th>
                  <th className={thClass}>
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.items.length === 0 && (
                  <TableEmptyRow
                    colSpan={8}
                    icon={SearchX}
                    title={
                      status === "PENDING"
                        ? "Không có đơn nào chờ duyệt"
                        : "Không có đơn nghỉ khớp bộ lọc"
                    }
                    onClear={filtered ? clearFilters : undefined}
                  />
                )}
                {paged.items.map((l, i) => {
                  const date = l.leave_date.slice(0, 10);
                  const clash = l.hasAppointments && l.status !== "REJECTED";
                  return (
                    <tr key={l.id} className={trClass}>
                      <SttCell n={paged.offset + i + 1} />
                      <td className={cn(tdClass, "whitespace-nowrap")}>
                        <span className="admin-label block text-muted-foreground">
                          {WEEKDAY_LABEL[weekdayOf(date)]}
                        </span>
                        <span className="font-semibold tabular-nums">{formatApiDate(date)}</span>
                      </td>
                      <td className={cn(tdClass, "font-semibold")}>{l.doctor_name}</td>
                      <td className={cn(tdClass, "whitespace-nowrap")}>
                        {LEAVE_SESSION[l.session] ?? l.session}
                      </td>
                      <td className={cn(tdClass, "min-w-[240px] max-w-[380px]")}>
                        {l.reason ? (
                          <p title={l.reason} className="line-clamp-2 leading-5">
                            {l.reason}
                          </p>
                        ) : (
                          <span className="text-xs text-muted-foreground">Không ghi lý do</span>
                        )}
                        {l.reject_reason && (
                          <p className="mt-1 text-xs text-destructive">
                            Lý do từ chối: {l.reject_reason}
                          </p>
                        )}
                        {clash && (
                          <p className="mt-1 flex items-start gap-1.5 text-xs text-warning">
                            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                            Buổi này đã có lịch hẹn của khách. Nếu duyệt, cần liên hệ khách để đổi
                            lịch.
                          </p>
                        )}
                      </td>
                      <td
                        className={cn(
                          tdClass,
                          "whitespace-nowrap tabular-nums text-muted-foreground",
                        )}
                      >
                        {l.created_at ? formatApiDateTime(l.created_at) : "—"}
                      </td>
                      <td className={tdClass}>
                        <StatusPill tone={STATUS_TONE[l.status] ?? "neutral"}>
                          {LEAVE_STATE[l.status] ?? l.status}
                        </StatusPill>
                      </td>
                      <td className={cn(tdClass, "text-right")}>
                        {l.status === "PENDING" && (
                          <div className="flex justify-end gap-2">
                            <AdminButton
                              variant="danger"
                              icon={X}
                              disabled={busyId === l.id}
                              onClick={() => setRejecting(l)}
                            >
                              Từ chối
                            </AdminButton>
                            <AdminButton
                              icon={Check}
                              loading={busyId === l.id}
                              onClick={() => void review(l, "APPROVED")}
                            >
                              Duyệt
                            </AdminButton>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </DataTable>
            <Pagination {...paged} />
          </div>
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
