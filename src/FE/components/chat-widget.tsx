import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Bot, Headset, Loader2, MessageCircle, Send, X } from "lucide-react";
import { http, guestKeyStore } from "@/FE/services/http-client";
import { errorMessage } from "@/FE/lib/errors";
import type { Conversation, Message } from "@/FE/types";
import { useAuth } from "@/FE/hooks/useAuth";
import { cn } from "@/FE/lib/utils";

type ChatData = { conversation: Conversation; messages: Message[]; guestKey?: string | null };

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const quick =
  "transition-colors duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";
const inputClass = cn(
  "min-h-11 w-full rounded-xl border border-input bg-background px-4 text-[15px] placeholder:text-muted-foreground",
  quick,
  "focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/30",
);

const STATUS_NOTE: Record<Conversation["status"], string> = {
  BOT: "Trợ lý tự động trả lời về dịch vụ và giá",
  WAITING_STAFF: "Đang chờ nhân viên vào tư vấn",
  WITH_STAFF: "Nhân viên đang tư vấn cho bạn",
  CLOSED: "Cuộc trò chuyện đã kết thúc",
};

/** Khách vãng lai gửi kèm mã khách để backend nhận ra hội thoại cũ */
function guestHeaders(): Record<string, string> | undefined {
  const key = guestKeyStore.get();
  return key ? { "X-Guest-Key": key } : undefined;
}

/** Gộp tin nhắn theo id, giữ thứ tự thời gian */
function merge(prev: Message[], next: Message[]) {
  const map = new Map(prev.filter((m) => m.id > 0).map((m) => [m.id, m]));
  for (const m of next) map.set(m.id, m);
  return [...map.values()].sort((a, b) => a.id - b.id);
}

export function ChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [guestForm, setGuestForm] = useState<{ name: string; phone: string } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  /** Lấy hội thoại đang mở (hoặc tạo mới) kèm toàn bộ tin nhắn */
  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await http.post<ChatData>("/chat/conversations", {}, guestHeaders());
      if (data.guestKey) guestKeyStore.set(data.guestKey);
      setConversation(data.conversation);
      setMessages((prev) => merge(silent ? prev : [], data.messages ?? []));
      setError("");
    } catch (e) {
      if (!silent) setError(errorMessage(e));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Mở khung chat lần đầu, hoặc đổi tài khoản, thì tải lại hội thoại
  useEffect(() => {
    if (open) void load();
  }, [open, user?.id, load]);

  // Đang chờ / đang nói chuyện với nhân viên: gọi lại mỗi 5 giây để nhận tin mới
  const status = conversation?.status;
  useEffect(() => {
    if (!open || (status !== "WAITING_STAFF" && status !== "WITH_STAFF")) return;
    const timer = window.setInterval(() => void load(true), 5000);
    return () => window.clearInterval(timer);
  }, [open, status, load]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, pending, open]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const content = input.trim();
    if (!content || pending || !conversation) return;
    const temp: Message = {
      id: -Date.now(),
      conversation_id: conversation.id,
      sender_type: "USER",
      content,
      created_at: "",
    };
    setMessages((prev) => [...prev, temp]);
    setInput("");
    setPending(true);
    setError("");
    try {
      // Chatbot có thể mất tới khoảng 20 giây; quá thời gian thì backend chuyển sang chờ nhân viên
      const data = await http.post<{ conversation?: Conversation; messages?: Message[] } | Message>(
        `/chat/conversations/${conversation.id}/messages`,
        { content },
        guestHeaders(),
      );
      if (data && "messages" in data && Array.isArray(data.messages)) {
        setMessages((prev) => merge(prev, data.messages ?? []));
        if (data.conversation) setConversation(data.conversation);
      } else if (data && "id" in data) {
        setMessages((prev) => merge(prev, [data]));
      } else {
        void load(true);
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== temp.id));
      setInput(content);
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  const requestStaff = async (guest?: { name: string; phone: string }) => {
    if (!conversation) return;
    if (!user && !conversation.guest_name && !guest) {
      setGuestForm({ name: "", phone: "" });
      return;
    }
    if (guest && (!guest.name.trim() || !/^0\d{9}$/.test(guest.phone.replace(/\s/g, "")))) {
      setError("Bạn nhập họ tên và số điện thoại 10 số để nhân viên liên hệ.");
      return;
    }
    try {
      const data = await http.post<Conversation | null>(
        `/chat/conversations/${conversation.id}/request-staff`,
        guest ? { guestName: guest.name.trim(), guestPhone: guest.phone.replace(/\s/g, "") } : {},
        guestHeaders(),
      );
      if (data && typeof data === "object" && "status" in data) setConversation(data);
      setGuestForm(null);
      setError("");
      void load(true);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const close = async () => {
    if (!conversation) return;
    try {
      await http.post(`/chat/conversations/${conversation.id}/close`, {}, guestHeaders());
    } catch {
      // hội thoại đã đóng phía máy chủ thì bỏ qua
    }
    setConversation(null);
    setMessages([]);
    setGuestForm(null);
    void load();
  };

  const closePanel = () => {
    setOpen(false);
    toggleRef.current?.focus();
  };

  const closed = conversation?.status === "CLOSED";

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="Trò chuyện với PetCare"
          onKeyDown={(e) => e.key === "Escape" && closePanel()}
          className="animate-rise fixed bottom-24 right-4 z-50 flex h-[min(32rem,calc(100dvh-8rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border py-2 pl-4 pr-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary">
                {status === "WITH_STAFF" ? (
                  <Headset className="size-4" aria-hidden />
                ) : (
                  <Bot className="size-4" aria-hidden />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold">Trợ lý PetCare</p>
                <p className="truncate text-xs text-muted-foreground">
                  {conversation
                    ? STATUS_NOTE[conversation.status]
                    : "Hỏi về dịch vụ, giá và lịch khám"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closePanel}
              aria-label="Thu nhỏ khung chat"
              className={cn(
                "grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground",
                quick,
                focusRing,
              )}
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-4" aria-live="polite">
            {loading ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
                Đang mở cuộc trò chuyện…
              </p>
            ) : messages.length === 0 && !error ? (
              <p className="max-w-[85%] rounded-2xl bg-secondary px-4 py-2 text-sm">
                Xin chào, bạn cần hỏi gì về dịch vụ hay lịch khám cho bé cưng? Chúng tôi trả lời
                theo đúng bảng giá của phòng khám.
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm",
                    m.sender_type === "USER"
                      ? "ml-auto bg-primary text-primary-foreground"
                      : m.sender_type === "SYSTEM"
                        ? "mx-auto max-w-full bg-transparent px-0 text-center text-xs text-muted-foreground"
                        : "bg-secondary text-secondary-foreground",
                  )}
                >
                  {m.sender_type === "STAFF" && (
                    <span className="block text-xs font-semibold text-primary">Nhân viên</span>
                  )}
                  {m.content}
                </div>
              ))
            )}
            {pending && (
              <p
                className="flex w-fit items-center gap-2 rounded-2xl bg-secondary px-4 py-2 text-sm text-muted-foreground"
                role="status"
              >
                <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
                {status === "BOT" ? "Trợ lý đang soạn câu trả lời…" : "Đang gửi…"}
              </p>
            )}
            {error && (
              <div role="alert" className="space-y-2 text-sm text-destructive">
                <p>{error}</p>
                {!conversation && (
                  <button
                    type="button"
                    onClick={() => void load()}
                    className={cn("min-h-11 rounded-xl px-2 font-semibold underline", focusRing)}
                  >
                    Thử lại
                  </button>
                )}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {guestForm && (
            <form
              className="space-y-2 border-t border-border p-4"
              onSubmit={(e) => {
                e.preventDefault();
                void requestStaff(guestForm);
              }}
            >
              <p className="text-sm font-semibold">Để lại thông tin để nhân viên liên hệ</p>
              <label htmlFor="chat-guest-name" className="sr-only">
                Họ tên
              </label>
              <input
                id="chat-guest-name"
                value={guestForm.name}
                onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })}
                placeholder="Họ tên"
                autoComplete="name"
                className={inputClass}
              />
              <label htmlFor="chat-guest-phone" className="sr-only">
                Số điện thoại
              </label>
              <input
                id="chat-guest-phone"
                type="tel"
                inputMode="tel"
                value={guestForm.phone}
                onChange={(e) => setGuestForm({ ...guestForm, phone: e.target.value })}
                placeholder="Số điện thoại"
                autoComplete="tel"
                className={inputClass}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setGuestForm(null)}
                  className={cn(
                    "min-h-11 flex-1 rounded-xl border border-border text-sm font-semibold hover:bg-secondary",
                    quick,
                    focusRing,
                  )}
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  className={cn(
                    "min-h-11 flex-1 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90",
                    quick,
                    focusRing,
                  )}
                >
                  Gửi yêu cầu
                </button>
              </div>
            </form>
          )}

          {conversation && !guestForm && (
            <div className="flex flex-wrap gap-2 border-t border-border px-4 pt-2">
              {status === "BOT" && (
                <button
                  type="button"
                  onClick={() => void requestStaff()}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-primary hover:bg-accent",
                    quick,
                    focusRing,
                  )}
                >
                  <Headset className="size-4" aria-hidden />
                  Gặp nhân viên
                </button>
              )}
              {!closed && messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => void close()}
                  className={cn(
                    "ml-auto min-h-11 rounded-xl px-2 text-sm font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground",
                    quick,
                    focusRing,
                  )}
                >
                  Kết thúc trò chuyện
                </button>
              )}
              {closed && (
                <button
                  type="button"
                  onClick={() => void close()}
                  className={cn(
                    "min-h-11 rounded-xl px-2 text-sm font-semibold text-primary hover:bg-accent",
                    quick,
                    focusRing,
                  )}
                >
                  Bắt đầu cuộc trò chuyện mới
                </button>
              )}
            </div>
          )}

          {!guestForm && (
            <form className="flex gap-2 p-4" onSubmit={(e) => void send(e)}>
              <label htmlFor="chat-input" className="sr-only">
                Câu hỏi của bạn
              </label>
              <input
                id="chat-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={closed ? "Cuộc trò chuyện đã kết thúc" : "Nhập câu hỏi của bạn…"}
                disabled={!conversation || closed || loading}
                autoComplete="off"
                className={inputClass}
              />
              <button
                type="submit"
                aria-label="Gửi"
                disabled={pending || !input.trim() || !conversation || closed}
                className={cn(
                  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50",
                  quick,
                  focusRing,
                )}
              >
                <Send className="size-4" aria-hidden />
              </button>
            </form>
          )}
        </div>
      )}

      <button
        ref={toggleRef}
        type="button"
        aria-label={open ? "Thu nhỏ khung chat" : "Mở trợ lý ảo"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "glow-ring fixed bottom-6 right-4 z-50 grid size-14 cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90",
          quick,
          focusRing,
        )}
      >
        {open ? (
          <X className="size-6" aria-hidden />
        ) : (
          <MessageCircle className="size-6" aria-hidden />
        )}
      </button>
    </>
  );
}
