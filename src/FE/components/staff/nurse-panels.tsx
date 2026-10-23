import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CalendarClock,
  CalendarRange,
  Check,
  FileSearch,
  LogIn,
  MessagesSquare,
  QrCode,
  Send,
  Wallet,
} from "lucide-react";
import { api, errorMessage } from "@/FE/lib/api";
import type {
  Appointment,
  AppointmentDetail,
  AppointmentStatus,
  Conversation,
  ConversationStatus,
  Message,
  PaymentStatus,
  WeekSchedules,
} from "@/FE/lib/api-types";
import { APPT_STATUS, PAY_METHOD, PAY_STATUS, formatApiDateTime, formatVND } from "@/FE/lib/format";
import { useAuth } from "@/FE/hooks/useAuth";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  AdminDialog,
  DataTable,
  EmptyState,
  ErrorBlock,
  Field,
  FilterChips,
  InfoRow,
  LoadingBlock,
  Panel,
  SearchBox,
  StatusPill,
  fieldClass,
  focusRing,
  quick,
  tdClass,
  thClass,
  trClass,
} from "@/FE/components/admin/admin-ui";
import {
  APPT_TONE,
  QrDialog,
  WeekGrid,
  WeekPicker,
  thisMonday,
  useDoctorList,
} from "@/FE/components/staff/staff-shared";

/* ======================= Lịch hẹn của mọi khách ======================= */

type StatusFilter = AppointmentStatus | "";

export function StaffAppointmentsPanel() {
  const [keyword, setKeyword] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState<StatusFilter>("");
  const [doctorId, setDoctorId] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const { data: doctors } = useDoctorList();

  const query = useQuery({
    queryKey: ["staff", "appointments", { keyword, date, status, doctorId }],
    queryFn: () =>
      api.get<Appointment[]>("/staff/appointments", { keyword, date, status, doctorId }),
  });
  const rows = query.data ?? [];

  return (
    <div className="space-y-6">
      <Panel bodyClassName="space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          <SearchBox
            value={keyword}
            onChange={setKeyword}
            label="Tìm lịch hẹn"
            placeholder="Tên khách, số điện thoại, tên bé"
          />
          <div>
            <label htmlFor="staff-date" className="sr-only">
              Ngày khám
            </label>
            <input
              id="staff-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={cn(fieldClass, "w-44")}
            />
          </div>
          <div>
            <label htmlFor="staff-doctor" className="sr-only">
              Bác sĩ
            </label>
            <select
              id="staff-doctor"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              className={cn(fieldClass, "w-56")}
            >
              <option value="">Mọi bác sĩ</option>
              {(doctors ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.full_name}
                </option>
              ))}
            </select>
          </div>
          {(date || doctorId) && (
            <AdminButton
              variant="ghost"
              onClick={() => {
                setDate("");
                setDoctorId("");
              }}
            >
              Bỏ lọc
            </AdminButton>
          )}
        </div>
        <FilterChips
          label="Trạng thái lịch hẹn"
          value={status}
          onChange={setStatus}
          options={[
            { value: "" as StatusFilter, label: "Tất cả" },
            ...(Object.keys(APPT_STATUS) as AppointmentStatus[]).map((k) => ({
              value: k as StatusFilter,
              label: APPT_STATUS[k] ?? k,
            })),
          ]}
        />
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {query.isLoading ? (
          <LoadingBlock />
        ) : query.isError ? (
          <ErrorBlock onRetry={() => void query.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="Không có lịch hẹn nào"
            description="Đổi ngày hoặc bỏ bớt bộ lọc để xem lịch hẹn khác."
          />
        ) : (
          <AppointmentTable rows={rows} onOpen={setOpenId} showCustomer />
        )}
      </Panel>

      {openId !== null && (
        <StaffAppointmentDialog
          id={openId}
          onClose={() => setOpenId(null)}
          onChanged={() => void query.refetch()}
        />
      )}
    </div>
  );
}

export function AppointmentTable({
  rows,
  onOpen,
  showCustomer,
}: {
  rows: Appointment[];
  onOpen: (id: number) => void;
  showCustomer?: boolean;
}) {
  return (
    <div className="px-4 md:px-6">
      <DataTable minWidth={820}>
        <thead>
          <tr>
            <th className={thClass}>Thời gian</th>
            <th className={thClass}>{showCustomer ? "Bé cưng · chủ nuôi" : "Bé cưng"}</th>
            <th className={thClass}>Bác sĩ</th>
            <th className={thClass}>Trạng thái</th>
            <th className={thClass}>Thanh toán</th>
            <th className={cn(thClass, "text-right")}>Tổng tiền</th>
            <th className={thClass}>
              <span className="sr-only">Thao tác</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id} className={trClass}>
              <td className={cn(tdClass, "whitespace-nowrap tabular-nums")}>
                {formatApiDateTime(a.start_at)}
                <span className="block text-xs text-muted-foreground">{a.total_duration} phút</span>
              </td>
              <td className={tdClass}>
                <span className="font-semibold">{a.pet_name}</span>
                {showCustomer && (
                  <span className="block text-xs text-muted-foreground">
                    {a.customer_name}
                    {a.customer_phone ? ` · ${a.customer_phone}` : ""}
                  </span>
                )}
              </td>
              <td className={tdClass}>{a.doctor_name}</td>
              <td className={tdClass}>
                <StatusPill tone={APPT_TONE[a.status] ?? "neutral"}>
                  {APPT_STATUS[a.status] ?? a.status}
                </StatusPill>
              </td>
              <td className={tdClass}>
                <StatusPill tone={a.payment_status === "PAID" ? "accent" : "warn"}>
                  {PAY_STATUS[a.payment_status] ?? a.payment_status}
                </StatusPill>
              </td>
              <td className={cn(tdClass, "text-right font-semibold tabular-nums")}>
                {formatVND(a.total_amount)}
              </td>
              <td className={cn(tdClass, "text-right")}>
                <AdminButton variant="secondary" onClick={() => onOpen(a.id)}>
                  Chi tiết
                </AdminButton>
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  );
}

/** Chi tiết lịch hẹn cho Y tá / Admin: check-in và thu tiền tại quầy */
export function StaffAppointmentDialog({
  id,
  onClose,
  onChanged,
}: {
  id: number;
  onClose: () => void;
  onChanged: () => void;
}) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<"" | "checkin" | "pay">("");
  const [showQr, setShowQr] = useState(false);
  const detail = useQuery({
    queryKey: ["staff", "appointment", id],
    queryFn: () => api.get<AppointmentDetail>(`/staff/appointments/${id}`),
  });
  const a = detail.data;

  const act = async (kind: "checkin" | "pay") => {
    setBusy(kind);
    try {
      const updated = await api.post<AppointmentDetail>(
        `/staff/appointments/${id}/${kind === "checkin" ? "check-in" : "confirm-payment"}`,
      );
      qc.setQueryData(["staff", "appointment", id], updated);
      onChanged();
      toast.success(kind === "checkin" ? "Đã check-in cho khách" : "Đã xác nhận nhận tiền");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const active = a && a.status !== "CANCELLED" && a.status !== "COMPLETED";

  return (
    <>
      <AdminDialog
        open={!showQr}
        onOpenChange={(o) => !o && onClose()}
        title={a ? `Lịch hẹn #${a.id} · bé ${a.pet_name}` : `Lịch hẹn #${id}`}
        description={a ? formatApiDateTime(a.start_at) : undefined}
        wide
        footer={
          a && (
            <>
              <AdminButton variant="secondary" onClick={onClose}>
                Đóng
              </AdminButton>
              {a.status === "BOOKED" && (
                <AdminButton
                  variant="secondary"
                  icon={LogIn}
                  loading={busy === "checkin"}
                  onClick={() => void act("checkin")}
                >
                  Check-in
                </AdminButton>
              )}
              {a.payment_status === "UNPAID" && a.status !== "CANCELLED" && (
                <>
                  <AdminButton variant="secondary" icon={QrCode} onClick={() => setShowQr(true)}>
                    Mã QR thu tiền
                  </AdminButton>
                  <AdminButton
                    icon={Wallet}
                    loading={busy === "pay"}
                    onClick={() => void act("pay")}
                  >
                    Xác nhận đã nhận tiền
                  </AdminButton>
                </>
              )}
            </>
          )
        }
      >
        {detail.isLoading ? (
          <LoadingBlock />
        ) : detail.isError || !a ? (
          <ErrorBlock onRetry={() => void detail.refetch()} />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <p className="admin-label text-muted-foreground">Thông tin</p>
              <dl className="mt-2">
                <InfoRow label="Trạng thái">
                  <StatusPill tone={APPT_TONE[a.status] ?? "neutral"}>
                    {APPT_STATUS[a.status] ?? a.status}
                  </StatusPill>
                </InfoRow>
                <InfoRow label="Chủ nuôi">{a.customer_name ?? "—"}</InfoRow>
                <InfoRow label="Điện thoại">{a.customer_phone ?? "—"}</InfoRow>
                <InfoRow label="Bác sĩ">{a.doctor_name}</InfoRow>
                <InfoRow label="Thời lượng">{a.total_duration} phút</InfoRow>
                <InfoRow label="Thanh toán">
                  {PAY_METHOD[a.payment_method] ?? a.payment_method} ·{" "}
                  {PAY_STATUS[a.payment_status] ?? a.payment_status}
                </InfoRow>
                <InfoRow label="Tổng tiền">{formatVND(a.total_amount)}</InfoRow>
              </dl>
              {a.note && (
                <p className="mt-4 rounded-xl bg-secondary p-4 text-sm">
                  <span className="font-semibold">Ghi chú của khách: </span>
                  {a.note}
                </p>
              )}
              {a.cancel_reason && (
                <p className="mt-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
                  <span className="font-semibold">Lý do huỷ: </span>
                  {a.cancel_reason}
                </p>
              )}
            </div>
            <div className="space-y-6">
              <div>
                <p className="admin-label text-muted-foreground">Dịch vụ</p>
                {a.services.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">Lịch hẹn chưa có dịch vụ.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
                    {a.services.map((s) => (
                      <li key={s.id} className="flex items-center gap-2 px-4 py-2 text-sm">
                        <span
                          aria-hidden
                          className={cn(
                            "grid size-6 shrink-0 place-items-center rounded-md border-2",
                            s.is_done
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-input",
                          )}
                        >
                          {!!s.is_done && <Check className="size-4" />}
                        </span>
                        <span className="flex-1">
                          {s.service_name}
                          <span className="sr-only">
                            {s.is_done ? " (đã xong)" : " (chưa xong)"}
                          </span>
                        </span>
                        <span className="font-semibold tabular-nums">{formatVND(s.price)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="admin-label text-muted-foreground">Hồ sơ khám</p>
                {a.record ? (
                  <div className="mt-2 space-y-2 rounded-xl border border-border p-4 text-sm">
                    <p className="whitespace-pre-wrap">{a.record.notes}</p>
                    {a.record.health_status && (
                      <p>
                        <span className="font-semibold">Tình trạng: </span>
                        {a.record.health_status}
                      </p>
                    )}
                    {a.record.weight_kg && (
                      <p>
                        <span className="font-semibold">Cân nặng: </span>
                        {a.record.weight_kg} kg
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">Bác sĩ chưa ghi hồ sơ.</p>
                )}
              </div>
              {!active && a.status === "COMPLETED" && (
                <p className="text-sm text-muted-foreground">Lịch hẹn đã hoàn thành.</p>
              )}
            </div>
          </div>
        )}
      </AdminDialog>
      {showQr && (
        <QrDialog
          appointmentId={id}
          path={`/staff/appointments/${id}/payment-qr`}
          onClose={() => {
            setShowQr(false);
            void detail.refetch();
            onChanged();
          }}
        />
      )}
    </>
  );
}

/* ======================= Lịch làm việc của bác sĩ ======================= */

export function DoctorSchedulesPanel() {
  const [weekStart, setWeekStart] = useState(thisMonday);
  const [doctorId, setDoctorId] = useState("");
  const { data: doctors } = useDoctorList();
  const query = useQuery({
    queryKey: ["staff", "schedules", weekStart, doctorId],
    queryFn: () => api.get<WeekSchedules>("/staff/doctor-schedules", { weekStart, doctorId }),
  });
  const data = query.data;

  return (
    <Panel
      title="Lịch làm việc của bác sĩ"
      description="Buổi nghỉ đã được Admin duyệt hiện màu vàng. Chỉ Admin được đổi lịch làm việc."
      bodyClassName="space-y-4 p-0 md:p-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 pt-4 md:px-6">
        <WeekPicker value={weekStart} onChange={setWeekStart} />
        <div>
          <label htmlFor="sched-doctor" className="sr-only">
            Bác sĩ
          </label>
          <select
            id="sched-doctor"
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
            className={cn(fieldClass, "w-56")}
          >
            <option value="">Mọi bác sĩ</option>
            {(doctors ?? []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.full_name}
              </option>
            ))}
          </select>
        </div>
      </div>
      {query.isLoading ? (
        <LoadingBlock />
      ) : query.isError ? (
        <ErrorBlock onRetry={() => void query.refetch()} />
      ) : !data || data.doctors.length === 0 ? (
        <EmptyState icon={CalendarRange} title="Chưa có lịch làm việc" />
      ) : (
        <WeekGrid
          weekStart={data.weekStart}
          rows={data.doctors.map((d) => ({
            key: d.doctorId,
            name: d.doctorName,
            schedule: d.schedule ?? [],
            approvedLeaves: d.approvedLeaves ?? [],
          }))}
        />
      )}
    </Panel>
  );
}

/* ======================= Hồ sơ bệnh án ======================= */

type RecordRow = {
  id: number;
  appointment_id: number;
  start_at: string;
  owner_name?: string;
  customer_name?: string;
  pet_name: string;
  doctor_name: string;
  notes: string;
  payment_status: PaymentStatus;
};

export function RecordsPanel() {
  const [keyword, setKeyword] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | "">("");
  const [openId, setOpenId] = useState<number | null>(null);
  const { data: doctors } = useDoctorList();

  const query = useQuery({
    queryKey: ["staff", "records", { keyword, from, to, doctorId, paymentStatus }],
    queryFn: () =>
      api.get<RecordRow[]>("/staff/records", { keyword, from, to, doctorId, paymentStatus }),
  });
  const rows = query.data ?? [];

  return (
    <div className="space-y-6">
      <Panel bodyClassName="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Tìm hồ sơ" htmlFor="rec-keyword">
          <input
            id="rec-keyword"
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tên bé, tên chủ nuôi"
            className={fieldClass}
          />
        </Field>
        <Field label="Từ ngày" htmlFor="rec-from">
          <input
            id="rec-from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className={fieldClass}
          />
        </Field>
        <Field label="Đến ngày" htmlFor="rec-to">
          <input
            id="rec-to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={fieldClass}
          />
        </Field>
        <Field label="Bác sĩ" htmlFor="rec-doctor">
          <select
            id="rec-doctor"
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
            className={fieldClass}
          >
            <option value="">Mọi bác sĩ</option>
            {(doctors ?? []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.full_name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Thanh toán" htmlFor="rec-pay">
          <select
            id="rec-pay"
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus | "")}
            className={fieldClass}
          >
            <option value="">Tất cả</option>
            <option value="UNPAID">Chưa thanh toán</option>
            <option value="PAID">Đã thanh toán</option>
          </select>
        </Field>
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {query.isLoading ? (
          <LoadingBlock />
        ) : query.isError ? (
          <ErrorBlock onRetry={() => void query.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={FileSearch}
            title="Không có hồ sơ khớp bộ lọc"
            description="Hồ sơ được tạo khi bác sĩ ghi kết quả khám."
          />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={860}>
              <thead>
                <tr>
                  <th className={thClass}>Mã hồ sơ</th>
                  <th className={thClass}>Ngày khám</th>
                  <th className={thClass}>Bé cưng · chủ nuôi</th>
                  <th className={thClass}>Bác sĩ</th>
                  <th className={thClass}>Ghi chú khám</th>
                  <th className={thClass}>Thanh toán</th>
                  <th className={thClass}>
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className={trClass}>
                    <td className={cn(tdClass, "font-mono text-xs")}>HS{r.id}</td>
                    <td className={cn(tdClass, "whitespace-nowrap tabular-nums")}>
                      {r.start_at ? formatApiDateTime(r.start_at) : "—"}
                    </td>
                    <td className={tdClass}>
                      <span className="font-semibold">{r.pet_name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {r.owner_name ?? r.customer_name ?? "—"}
                      </span>
                    </td>
                    <td className={tdClass}>{r.doctor_name}</td>
                    <td className={tdClass}>
                      <span className="line-clamp-2 max-w-[32ch]">{r.notes}</span>
                    </td>
                    <td className={tdClass}>
                      <StatusPill tone={r.payment_status === "PAID" ? "accent" : "warn"}>
                        {PAY_STATUS[r.payment_status] ?? r.payment_status}
                      </StatusPill>
                    </td>
                    <td className={cn(tdClass, "text-right")}>
                      <AdminButton variant="secondary" onClick={() => setOpenId(r.appointment_id)}>
                        Xem
                      </AdminButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </div>
        )}
      </Panel>

      {openId !== null && (
        <StaffAppointmentDialog
          id={openId}
          onClose={() => setOpenId(null)}
          onChanged={() => void query.refetch()}
        />
      )}
    </div>
  );
}

/* ======================= Tư vấn chat ======================= */

type StaffConversation = Conversation & {
  customer_name?: string | null;
  assigned_staff_id?: number | null;
  last_message?: string | null;
};

const CHAT_TABS: { value: ConversationStatus; label: string }[] = [
  { value: "WAITING_STAFF", label: "Chờ nhân viên" },
  { value: "WITH_STAFF", label: "Đang tư vấn" },
  { value: "CLOSED", label: "Đã đóng" },
];

const SENDER: Record<Message["sender_type"], string> = {
  USER: "Khách",
  BOT: "Chatbot",
  STAFF: "Nhân viên",
  SYSTEM: "Hệ thống",
};

const conversationName = (c: StaffConversation) =>
  c.customer_name || c.guest_name || "Khách vãng lai";

export function ChatInboxPanel() {
  const { user } = useAuth();
  const [status, setStatus] = useState<ConversationStatus>("WAITING_STAFF");
  const [selected, setSelected] = useState<StaffConversation | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const listEnd = useRef<HTMLDivElement>(null);

  // Không dùng Socket.IO: gọi lại mỗi 5 giây để lấy hội thoại và tin nhắn mới
  const list = useQuery({
    queryKey: ["staff", "chats", status],
    queryFn: () => api.get<StaffConversation[]>("/staff/chats", { status }),
    refetchInterval: 5000,
  });
  const waiting = useQuery({
    queryKey: ["staff", "chats", "WAITING_STAFF"],
    queryFn: () => api.get<StaffConversation[]>("/staff/chats", { status: "WAITING_STAFF" }),
    refetchInterval: 5000,
  });
  const messages = useQuery({
    queryKey: ["staff", "chat-messages", selected?.id],
    queryFn: () => api.get<Message[]>(`/staff/chats/${selected?.id}/messages`),
    enabled: !!selected,
    refetchInterval: selected?.status === "CLOSED" ? false : 5000,
  });

  // Cập nhật trạng thái hội thoại đang mở theo danh sách mới nhất
  useEffect(() => {
    if (!selected) return;
    const fresh = list.data?.find((c) => c.id === selected.id);
    if (fresh && fresh.status !== selected.status) setSelected(fresh);
  }, [list.data, selected]);

  useEffect(() => {
    listEnd.current?.scrollIntoView({ block: "end" });
  }, [messages.data?.length]);

  const action = async (kind: "claim" | "close" | "return-bot", done: string) => {
    if (!selected) return;
    setBusy(true);
    try {
      const conv = await api.post<StaffConversation | null>(`/staff/chats/${selected.id}/${kind}`);
      if (kind === "claim") {
        setSelected(
          conv && typeof conv === "object" && "id" in conv
            ? { ...selected, ...conv }
            : { ...selected, status: "WITH_STAFF", assigned_staff_id: user?.id ?? null },
        );
        setStatus("WITH_STAFF");
      } else {
        setSelected(null);
      }
      toast.success(done);
      void list.refetch();
      void waiting.refetch();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    const content = draft.trim();
    if (!selected || !content) return;
    setBusy(true);
    try {
      await api.post(`/staff/chats/${selected.id}/messages`, { content });
      setDraft("");
      void messages.refetch();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const assignedId = selected?.assigned_staff_id ?? selected?.staff_id ?? null;
  const mine = selected?.status === "WITH_STAFF" && (!assignedId || assignedId === user?.id);
  const rows = list.data ?? [];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <Panel bodyClassName="space-y-4 p-0 md:p-0">
        <div className="px-4 pt-4 md:px-6">
          <FilterChips
            label="Trạng thái hội thoại"
            value={status}
            onChange={(v) => {
              setStatus(v);
              setSelected(null);
            }}
            options={CHAT_TABS.map((t) =>
              t.value === "WAITING_STAFF" ? { ...t, count: waiting.data?.length ?? 0 } : t,
            )}
          />
        </div>
        {list.isLoading ? (
          <LoadingBlock />
        ) : list.isError ? (
          <ErrorBlock onRetry={() => void list.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState icon={MessagesSquare} title="Không có hội thoại nào" />
        ) : (
          <ul className="max-h-[480px] divide-y divide-border overflow-y-auto border-t border-border">
            {rows.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setSelected(c)}
                  aria-current={selected?.id === c.id ? "true" : undefined}
                  className={cn(
                    "flex min-h-11 w-full cursor-pointer flex-col items-start px-4 py-2 text-left transition-colors md:px-6",
                    quick,
                    focusRing,
                    selected?.id === c.id ? "bg-accent" : "hover:bg-secondary",
                  )}
                >
                  <span className="font-semibold">{conversationName(c)}</span>
                  <span className="line-clamp-1 text-sm text-muted-foreground">
                    {c.handover_reason || c.last_message || `Hội thoại #${c.id}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        title={selected ? conversationName(selected) : "Tin nhắn"}
        description={
          selected ? CHAT_TABS.find((t) => t.value === selected.status)?.label : undefined
        }
        action={
          selected && (
            <div className="flex flex-wrap gap-2">
              {selected.status === "WAITING_STAFF" && (
                <AdminButton
                  loading={busy}
                  onClick={() => void action("claim", "Đã nhận hội thoại")}
                >
                  Nhận tư vấn
                </AdminButton>
              )}
              {mine && (
                <AdminButton
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void action("return-bot", "Đã trả hội thoại cho chatbot")}
                >
                  Trả cho chatbot
                </AdminButton>
              )}
              {selected.status !== "CLOSED" && (
                <AdminButton
                  variant="danger"
                  disabled={busy}
                  onClick={() => void action("close", "Đã kết thúc hội thoại")}
                >
                  Kết thúc
                </AdminButton>
              )}
            </div>
          )
        }
        bodyClassName="p-0 md:p-0"
      >
        {!selected ? (
          <EmptyState
            icon={MessagesSquare}
            title="Chọn một hội thoại"
            description="Khách nhờ gặp nhân viên trong khung chat sẽ hiện ở cột bên trái."
          />
        ) : (
          <div className="flex h-[480px] flex-col">
            <div className="flex-1 space-y-2 overflow-y-auto p-4 md:p-6" aria-live="polite">
              {messages.isLoading ? (
                <LoadingBlock />
              ) : (messages.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">Chưa có tin nhắn.</p>
              ) : (
                (messages.data ?? []).map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      "max-w-[85%] rounded-2xl px-4 py-2 text-sm",
                      m.sender_type === "STAFF"
                        ? "ml-auto bg-primary text-primary-foreground"
                        : m.sender_type === "SYSTEM"
                          ? "mx-auto bg-transparent text-center text-xs text-muted-foreground"
                          : "bg-secondary",
                    )}
                  >
                    {m.sender_type !== "STAFF" && m.sender_type !== "SYSTEM" && (
                      <span className="admin-label block opacity-70">{SENDER[m.sender_type]}</span>
                    )}
                    <span className="whitespace-pre-wrap">{m.content}</span>
                  </div>
                ))
              )}
              <div ref={listEnd} />
            </div>
            {mine ? (
              <form
                className="flex gap-2 border-t border-border p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  void send();
                }}
              >
                <label htmlFor="staff-chat-input" className="sr-only">
                  Nội dung trả lời
                </label>
                <input
                  id="staff-chat-input"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Nhập câu trả lời cho khách"
                  className={fieldClass}
                  autoComplete="off"
                />
                <AdminButton type="submit" icon={Send} disabled={busy || !draft.trim()}>
                  Gửi
                </AdminButton>
              </form>
            ) : (
              selected.status === "WAITING_STAFF" && (
                <p className="border-t border-border p-4 text-sm text-muted-foreground">
                  Bấm “Nhận tư vấn” để trả lời khách.
                </p>
              )
            )}
          </div>
        )}
      </Panel>
    </div>
  );
}
