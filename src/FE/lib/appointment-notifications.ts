import type {
  Appointment,
  AppointmentRow,
  AppointmentStatus,
  LeaveRequest,
  Notification,
} from "@/FE/types";
import {
  LEAVE_SESSION,
  formatApiDate,
  formatApiDateTime,
  formatVND,
  parseApiDate,
} from "@/FE/lib/format";

/**
 * Thông báo dựng từ dữ liệu thật (lịch hẹn, đơn nghỉ) cho chuông của khách và của admin.
 * Dùng khi backend chưa tạo các thông báo này. Loại nào backend đã gửi cho cùng lịch hẹn
 * thì bỏ bản dựng ở đây để không trùng. Trạng thái đã đọc lưu trên trình duyệt.
 */

export type BellItem = {
  key: string;
  /** id thông báo của backend, null nếu là thông báo dựng tại trình duyệt */
  serverId: number | null;
  type: string;
  title: string;
  body: string;
  appointment_id: number | null;
  /** Đường dẫn mở khi bấm (thông báo backend không gắn lịch hẹn, ví dụ kết quả duyệt nghỉ) */
  link?: string | null;
  /** Trạng thái hiện tại của lịch hẹn (backend gửi kèm), để khóa việc mở lịch đã hủy */
  appointment_status?: AppointmentStatus | null;
  is_read: boolean;
  created_at: string;
};

type Store = {
  /** Lúc trình duyệt thấy sự kiện lần đầu (thanh toán, hủy, khám xong không có mốc giờ riêng) */
  seen: Record<string, string>;
  read: string[];
};

// Chỉ dựng thông báo cho dữ liệu tạo trong 30 ngày gần nhất
const WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const customerBellKey = (userId: number) => `pc-bell-${userId}`;
export const adminBellKey = (userId: number) => `pc-bell-admin-${userId}`;
export const doctorBellKey = (userId: number) => `pc-bell-doctor-${userId}`;
export const nurseBellKey = (userId: number) => `pc-bell-nurse-${userId}`;

function loadStore(key: string): Store | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Store) : null;
  } catch {
    return null;
  }
}

function saveStore(key: string, store: Store) {
  try {
    localStorage.setItem(key, JSON.stringify(store));
  } catch {
    // trình duyệt chặn lưu trữ thì thông báo vẫn hiện, chỉ không nhớ đã đọc
  }
}

const nowApi = () => new Date().toISOString();
const isRecent = (value?: string) =>
  !!value && parseApiDate(value).getTime() >= Date.now() - WINDOW_MS;

type LocalEvent = {
  type: string;
  /** Mã để không trùng: cùng loại + cùng đối tượng chỉ báo một lần */
  ref: number;
  title: string;
  body: string;
  appointmentId?: number | undefined;
  /** Mốc giờ thật của sự kiện nếu có (giờ tạo lịch, giờ gửi đơn) */
  at?: string | undefined;
  /** Lần đầu bật chuông mà sự kiện không có mốc giờ riêng thì lấy mốc này */
  fallbackAt?: string | undefined;
};

/** Gom sự kiện thành mục chuông, nhớ giờ thấy lần đầu và trạng thái đã đọc theo storeKey */
function buildItems(storeKey: string, events: LocalEvent[]): BellItem[] {
  const existing = loadStore(storeKey);
  // Lần đầu bật tính năng: sự kiện cũ lấy mốc giờ tạo, chỉ việc trong 3 ngày gần đây tính là chưa đọc
  const firstRun = !existing;
  const store: Store = existing ?? { seen: {}, read: [] };
  const recent = Date.now() - 3 * DAY_MS;

  const items = events.map((e) => {
    const key = `l-${e.type}-${e.ref}`;
    if (!store.seen[key])
      store.seen[key] = e.at ?? (firstRun ? (e.fallbackAt ?? nowApi()) : nowApi());
    const created = store.seen[key]!;
    if (firstRun && parseApiDate(created).getTime() < recent) store.read.push(key);
    return {
      key,
      serverId: null,
      type: e.type,
      title: e.title,
      body: e.body,
      appointment_id: e.appointmentId ?? null,
      is_read: store.read.includes(key),
      created_at: created,
    };
  });

  saveStore(storeKey, store);
  return items;
}

export function markLocalRead(storeKey: string, keys: string[]) {
  const store = loadStore(storeKey) ?? { seen: {}, read: [] };
  store.read = Array.from(new Set([...store.read, ...keys]));
  saveStore(storeKey, store);
}

export function fromServer(n: Notification): BellItem {
  return {
    key: `s-${n.id}`,
    serverId: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    appointment_id: n.appointment_id,
    link: n.link,
    appointment_status: n.appointment_status ?? null,
    is_read: Boolean(n.is_read),
    created_at: n.created_at,
  };
}

// Lịch online chưa trả tiền mà đã hủy là khách đóng mã QR: chưa từng được đặt, không báo gì
const neverBooked = (a: Appointment) =>
  a.payment_method === "ONLINE" && a.payment_status !== "PAID" && a.status === "CANCELLED";
// Lịch online chỉ tính là đặt khi đã thanh toán
const isBooked = (a: Pick<Appointment, "payment_method" | "payment_status">) =>
  a.payment_method === "COUNTER" || a.payment_status === "PAID";

/** Chuông của khách: đặt lịch, thanh toán, hủy, khám xong */
export function deriveFromAppointments(
  userId: number,
  appts: Appointment[],
  server: Notification[],
): BellItem[] {
  const has = new Set(server.map((n) => `${n.type}-${n.appointment_id}`));
  const events: LocalEvent[] = [];
  const add = (a: Appointment, e: Omit<LocalEvent, "ref" | "appointmentId" | "fallbackAt">) => {
    if (has.has(`${e.type}-${a.id}`)) return;
    // Backend gửi "mời đánh giá" khi khám xong, coi như đã báo khám xong
    if (e.type === "APPOINTMENT_COMPLETED" && has.has(`REVIEW_REQUEST-${a.id}`)) return;
    events.push({ ...e, ref: a.id, appointmentId: a.id, fallbackAt: a.created_at });
  };

  for (const a of appts) {
    if (!isRecent(a.created_at) || neverBooked(a)) continue;
    const when = formatApiDateTime(a.start_at);
    if (isBooked(a))
      add(a, {
        type: "APPOINTMENT_BOOKED",
        title: `Đặt lịch #${a.id} thành công, hẹn gặp bạn lúc ${when}`,
        body: `Bé ${a.pet_name} · BS. ${a.doctor_name}. Bạn nhớ đến sớm vài phút nhé.`,
        ...(a.created_at ? { at: a.created_at } : {}),
      });
    if (a.payment_status === "PAID")
      add(a, {
        type: "PAYMENT_SUCCEEDED",
        title: `Đã nhận thanh toán ${formatVND(a.total_amount)} cho lịch hẹn #${a.id}`,
        body: `Bé ${a.pet_name} · ${when}. Cảm ơn bạn.`,
      });
    if (a.status === "CANCELLED")
      add(a, {
        type: "APPOINTMENT_CANCELLED",
        title: `Lịch hẹn #${a.id} lúc ${when} đã bị hủy`,
        body: a.cancel_reason
          ? `Lý do: ${a.cancel_reason}`
          : "Bạn liên hệ phòng khám để đặt lại giờ khác nhé.",
      });
    if (a.status === "COMPLETED")
      add(a, {
        type: "APPOINTMENT_COMPLETED",
        title: `Bé ${a.pet_name} đã khám xong lịch hẹn #${a.id}`,
        body: "Bác sĩ đã cập nhật hồ sơ khám, bạn xem trong lịch hẹn của tôi.",
      });
  }

  return buildItems(customerBellKey(userId), events);
}

/** Chuông của bác sĩ: lịch hẹn mới được đặt với mình (tại quầy, hoặc online đã thanh toán) */
export function deriveDoctorFeed(
  userId: number,
  appts: AppointmentRow[],
  server: Notification[],
): BellItem[] {
  const has = new Set(server.map((n) => `${n.type}-${n.appointment_id}`));
  const events: LocalEvent[] = [];

  for (const a of appts) {
    if (!isRecent(a.created_at) || a.status === "CANCELLED") continue;
    if (!isBooked(a) || has.has(`APPOINTMENT_BOOKED-${a.id}`)) continue;
    events.push({
      type: "APPOINTMENT_BOOKED",
      ref: a.id,
      appointmentId: a.id,
      title: `Có lịch hẹn mới: ${formatApiDateTime(a.start_at)}`,
      body: `Bé ${a.pet_name} · Chủ: ${a.customer_name}`,
      at: a.created_at,
      fallbackAt: a.created_at,
    });
  }

  return buildItems(doctorBellKey(userId), events);
}

/**
 * Chuông của y tá: lịch hẹn mới được đặt với bất kỳ bác sĩ nào (tại quầy, hoặc online đã thanh toán)
 * và lịch đã đặt bị hủy. Dựng từ danh sách lịch hẹn của y tá; thông báo hủy nào backend đã gửi thì bỏ bản dựng.
 */
export function deriveNurseFeed(
  userId: number,
  appts: AppointmentRow[],
  server: Notification[] = [],
): BellItem[] {
  const has = new Set(server.map((n) => `${n.type}-${n.appointment_id}`));
  const events: LocalEvent[] = [];
  for (const a of appts) {
    if (!isRecent(a.created_at) || !isBooked(a)) continue;
    const when = formatApiDateTime(a.start_at);
    const who = `Chủ: ${a.customer_name} · Bé ${a.pet_name} · BS. ${a.doctor_name}`;
    const base = { ref: a.id, appointmentId: a.id, fallbackAt: a.created_at };
    events.push({
      ...base,
      type: "APPOINTMENT_BOOKED",
      title: `Lịch hẹn mới #${a.id}: ${when}`,
      body: who,
      at: a.created_at,
    });
    if (a.status === "CANCELLED" && !has.has(`APPOINTMENT_CANCELLED-${a.id}`))
      events.push({
        ...base,
        type: "APPOINTMENT_CANCELLED",
        title: `Lịch hẹn #${a.id} lúc ${when} đã bị hủy`,
        body: who,
      });
  }
  return buildItems(nurseBellKey(userId), events);
}

/** Chuông của admin: lịch hẹn mới, thanh toán, hủy lịch, đơn xin nghỉ của bác sĩ */
export function deriveAdminFeed(
  userId: number,
  appts: Appointment[],
  leaves: LeaveRequest[],
): BellItem[] {
  const events: LocalEvent[] = [];

  for (const a of appts) {
    if (!isRecent(a.created_at) || neverBooked(a)) continue;
    const when = formatApiDateTime(a.start_at);
    const who = `${a.customer_name ?? "Khách"} · bé ${a.pet_name}`;
    const base = {
      ref: a.id,
      appointmentId: a.id,
      ...(a.created_at ? { fallbackAt: a.created_at } : {}),
    };
    if (isBooked(a))
      events.push({
        ...base,
        type: "APPOINTMENT_BOOKED",
        title: `Lịch hẹn mới #${a.id} lúc ${when}`,
        body: `${who} · BS. ${a.doctor_name}`,
        ...(a.created_at ? { at: a.created_at } : {}),
      });
    if (a.payment_status === "PAID")
      events.push({
        ...base,
        type: "PAYMENT_SUCCEEDED",
        title: `Đã nhận ${formatVND(a.total_amount)} cho lịch hẹn #${a.id}`,
        body: `${who} · ${a.payment_method === "ONLINE" ? "Chuyển khoản" : "Tại quầy"}`,
      });
    if (a.status === "CANCELLED")
      events.push({
        ...base,
        type: "APPOINTMENT_CANCELLED",
        title: `Lịch hẹn #${a.id} lúc ${when} đã hủy`,
        body: a.cancel_reason ? `${who} · ${a.cancel_reason}` : who,
      });
  }

  for (const l of leaves) {
    // Đơn đã duyệt hay từ chối là do admin xử lý, chỉ báo đơn đang chờ
    if (l.status !== "PENDING") continue;
    if (l.created_at && !isRecent(l.created_at)) continue;
    events.push({
      type: "LEAVE_REQUESTED",
      ref: l.id,
      title: `${l.doctor_name} xin nghỉ ${(LEAVE_SESSION[l.session] ?? "").toLowerCase()} ${formatApiDate(l.leave_date)}`,
      body: l.hasAppointments
        ? `Đang có lịch hẹn trong buổi này. Lý do: ${l.reason}`
        : `Lý do: ${l.reason}`,
      ...(l.created_at ? { at: l.created_at } : {}),
    });
  }

  return buildItems(adminBellKey(userId), events);
}
