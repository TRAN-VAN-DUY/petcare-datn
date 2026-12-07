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
  // Đơn nghỉ trùng buổi đã có lịch hẹn: hỏi lại trước khi duyệt vì các lịch đó sẽ bị hủy
  const [approving, setApproving] = useState<LeaveRequest | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const reviewLeave = useReviewLeaveMutation();
  const { data, isLoading, isError, refetch, isPlaceholderData } = useLeaves(status);
  const [doctorId, setDoctorId] = useState("");
  const all = data ?? [];
  // Bác sĩ có đơn trong trạng thái đang xem, kèm số đơn, xếp theo tên
  const doctorOptions = (() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const l of all) {
      const key = String(l.doctor_id);
      const cur = counts.get(key);
      if (cur) cur.count += 1;
      else counts.set(key, { name: l.doctor_name, count: 1 });
    }
    return [
      { value: "", label: "Tất cả bác sĩ", count: all.length },
      ...[...counts.entries()]
        .sort((a, b) => a[1].name.localeCompare(b[1].name, "vi"))
        .map(([value, o]) => ({ value, label: `BS. ${o.name}`, count: o.count })),
    ];
  })();
  const list = doctorId ? all.filter((l) => String(l.doctor_id) === doctorId) : all;
  const filtered = status !== "" || doctorId !== "";
  /** Xoá hết bộ lọc một lần để xem tất cả */
  const clearFilters = () => {
    setStatus("");
    setDoctorId("");
  };
  const paged = usePaged(list, 20, `${status}|${doctorId}`);

  const review = async (
    leave: LeaveRequest,
    next: "APPROVED" | "REJECTED",
    rejectReason?: string,
  ) => {
    setBusyId(leave.id);
    try {
      const result = await reviewLeave.mutateAsync({
        id: leave.id,
        status: next,
        rejectReason,
      });
      const cancelled = result?.cancelledAppointments ?? 0;
      toast.success(
        next === "REJECTED"
          ? "Đã từ chối đơn nghỉ"
          : cancelled > 0
            ? `Đã duyệt đơn nghỉ và hủy ${cancelled} lịch hẹn trong buổi này. Khách đã được báo qua email và chuông thông báo.`
            : "Đã duyệt đơn nghỉ",
      );
      setRejecting(null);
      setApproving(null);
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
        <FilterSelect
          label="Bác sĩ"
          className="min-w-[280px]"
          value={doctorId}
          onChange={setDoctorId}
          options={doctorOptions}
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
                  const overLimit = l.overWeeklyLimit && l.status !== "REJECTED";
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
                        {overLimit && (
                          <p className="mt-1 flex items-start gap-1.5 text-xs text-warning">
                            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                            Bác sĩ đã đăng ký {l.week_count ?? "hơn 1"} buổi nghỉ trong tuần này,
                            vượt quy định 1 buổi mỗi tuần.
                          </p>
                        )}
                        {clash && (
                          <p className="mt-1 flex items-start gap-1.5 text-xs text-warning">
                            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                            Buổi này đã có lịch hẹn của khách. Nếu duyệt, các lịch đó sẽ tự hủy và
                            khách được báo qua email, chuông thông báo.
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
                              onClick={() =>
                                clash || overLimit ? setApproving(l) : void review(l, "APPROVED")
                              }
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

      {approving && (
        <AdminDialog
          open
          onOpenChange={(o) => !o && setApproving(null)}
          title={
            approving.hasAppointments
              ? "Duyệt đơn nghỉ và hủy lịch hẹn"
              : "Duyệt đơn nghỉ vượt quy định"
          }
          description={`${approving.doctor_name} · ${formatApiDate(approving.leave_date)} · ${LEAVE_SESSION[approving.session] ?? ""}`}
          footer={
            <>
              <AdminButton variant="secondary" onClick={() => setApproving(null)}>
                Quay lại
              </AdminButton>
              <AdminButton
                icon={Check}
                loading={busyId === approving.id}
                onClick={() => void review(approving, "APPROVED")}
              >
                {approving.hasAppointments ? "Duyệt và hủy lịch" : "Vẫn duyệt"}
              </AdminButton>
            </>
          }
        >
          {approving.overWeeklyLimit && (
            <p className="mb-3 flex items-start gap-2 text-sm leading-6 text-warning">
              <AlertTriangle className="mt-1 size-4 shrink-0" aria-hidden />
              Bác sĩ đã đăng ký {approving.week_count ?? "hơn 1"} buổi nghỉ trong tuần này, vượt quy
              định 1 buổi mỗi tuần. Duyệt thì tất cả các buổi đã duyệt đều được tính là ngày nghỉ.
            </p>
          )}
          {approving.hasAppointments && (
            <p className="text-sm leading-6">
              Buổi này bác sĩ đã có lịch hẹn của khách. Khi duyệt, mọi lịch hẹn chưa khám trong buổi
              sẽ tự hủy với lý do <b>Bác sĩ bận việc đột xuất</b>. Hệ thống gửi email và thông báo
              chuông tới từng khách; lịch đã thanh toán sẽ được phòng khám liên hệ hoàn tiền.
            </p>
          )}
        </AdminDialog>
      )}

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
