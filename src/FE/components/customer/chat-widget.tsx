import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Bot,
  History,
  Headset,
  Loader2,
  LogIn,
  MessageCircle,
  Send,
  SquarePen,
  X,
} from "lucide-react";
import { errorMessage } from "@/FE/lib/errors";
import type { ChatBookingAction, ChatCard, Conversation, Message } from "@/FE/types";
import { useAuth } from "@/FE/hooks/useAuth";
import {
  useChatBookingActionMutation,
  useCloseChatMutation,
  useOpenChatMutation,
  useRequestStaffMutation,
  useSendChatMessageMutation,
} from "@/FE/hooks/queries/use-customer";
import { useServices } from "@/FE/hooks/queries/use-public";
import { ACTIVE_CARD_TYPES, ChatBookingCard } from "@/FE/components/customer/chat-booking-card";
import { cn } from "@/FE/lib/utils";
import { TypingText } from "@/FE/components/customer/typing-text";
import { ChatHistory } from "@/FE/components/customer/chat-history";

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

/** Thẻ đặt lịch kèm tin nhắn của chatbot (meta.type), nếu có */
const cardOf = (m: Message): ChatCard | null =>
  m.meta && typeof m.meta === "object" && "type" in m.meta && m.meta.type
    ? (m.meta as ChatCard)
    : null;

/** Gộp tin nhắn theo id, giữ thứ tự thời gian */
function merge(prev: Message[], next: Message[]) {
  const map = new Map(prev.filter((m) => m.id > 0).map((m) => [m.id, m]));
  for (const m of next) map.set(m.id, m);
  return [...map.values()].sort((a, b) => a.id - b.id);
}

export function ChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  // Khung chat đang hiện cuộc trò chuyện hiện tại hay danh sách lịch sử chat
  const [view, setView] = useState<"chat" | "history">("chat");
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [guestForm, setGuestForm] = useState<{ name: string; phone: string } | null>(null);
  // Khung danh sách tin nhắn: chỉ cuộn khung này (không dùng scrollIntoView vì nó cuộn cả trang phía sau)
  const scrollerRef = useRef<HTMLDivElement>(null);
  const scrollToEnd = useCallback(() => {
    const el = scrollerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);
  const toggleRef = useRef<HTMLButtonElement>(null);
  // Khách vãng lai: chat.service tự gửi kèm mã khách (X-Guest-Key) và lưu mã mới
  const { mutateAsync: openConversation } = useOpenChatMutation();
  const sendMessage = useSendChatMessageMutation();
  const requestStaffMutation = useRequestStaffMutation();
  const closeChat = useCloseChatMutation();
  const { mutateAsync: runBookingAction } = useChatBookingActionMutation();
  const [actionBusy, setActionBusy] = useState(false);
  const pathname = useRouterState({ select: (st) => st.location.pathname });
  // Tên dịch vụ để gắn liên kết dưới câu trả lời có nhắc tới dịch vụ (meta.serviceIds)
  const { data: allServices } = useServices();
  const serviceName = useMemo(
    () => new Map((allServices ?? []).map((s) => [s.id, s.name])),
    [allServices],
  );

  // Gộp các lần gọi trùng nhau (tải trước khi rê chuột vào nút chat + tải khi mở) thành một request
  const inflight = useRef<ReturnType<typeof openConversation> | null>(null);
  const fetchConversation = useCallback(() => {
    inflight.current ??= openConversation().finally(() => {
      inflight.current = null;
    });
    return inflight.current;
  }, [openConversation]);

  /** Lấy hội thoại đang mở (hoặc tạo mới) kèm toàn bộ tin nhắn */
  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const data = await fetchConversation();
        setConversation(data.conversation);
        setMessages((prev) => merge(silent ? prev : [], data.messages ?? []));
        setError("");
      } catch (e) {
        if (!silent) setError(errorMessage(e));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [fetchConversation],
  );

  // Đổi tài khoản (đăng nhập / đăng xuất): bỏ hội thoại của tài khoản trước
  useEffect(() => {
    setConversation(null);
    setMessages([]);
  }, [user?.id]);

  // Mở khung chat thì tải hội thoại. Đã có hội thoại từ lần mở trước thì vẫn hiện tin nhắn cũ ngay,
  // chỉ làm mới ngầm (không hiện vòng xoay chờ)
  const hasConversation = conversation !== null;
  useEffect(() => {
    if (open) void load(hasConversation);
    // hasConversation chỉ dùng để chọn kiểu tải lúc mở, không cần tải lại khi nó đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user?.id, load]);

  // Rê chuột hoặc Tab tới nút chat: tải trước hội thoại để lúc bấm mở là có sẵn
  const prefetch = () => {
    if (!open && !conversation) void load(true);
  };

  // Đang chờ / đang nói chuyện với nhân viên: gọi lại mỗi 5 giây để nhận tin mới
  const status = conversation?.status;
  useEffect(() => {
    if (!open || (status !== "WAITING_STAFF" && status !== "WITH_STAFF")) return;
    const timer = window.setInterval(() => void load(true), 5000);
    return () => window.clearInterval(timer);
  }, [open, status, load]);

  useEffect(() => {
    scrollToEnd();
  }, [messages, pending, open, scrollToEnd]);

  // Chữ chạy cho câu trả lời mới: lịch sử có sẵn lúc tải hội thoại thì hiện ngay,
  // chỉ tin của bot / nhân viên đến SAU đó mới chạy chữ
  const knownIds = useRef<Set<number> | null>(null);
  const [typingIds, setTypingIds] = useState<Set<number>>(() => new Set());
  useEffect(() => {
    if (!conversation) {
      knownIds.current = null;
      return;
    }
    const saved = messages.filter((m) => m.id > 0);
    if (knownIds.current === null) {
      knownIds.current = new Set(saved.map((m) => m.id));
      return;
    }
    const known = knownIds.current;
    const fresh = saved.filter(
      (m) =>
        !known.has(m.id) && (m.sender_type === "BOT" || m.sender_type === "STAFF") && !!m.content,
    );
    saved.forEach((m) => known.add(m.id));
    if (fresh.length) setTypingIds((prev) => new Set([...prev, ...fresh.map((m) => m.id)]));
  }, [messages, conversation]);
  const finishTyping = useCallback(
    (id: number) =>
      setTypingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      }),
    [],
  );
  const followTyping = scrollToEnd;

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const content = input.trim();
    if (!content || pending) return;
    const temp: Message = {
      id: -Date.now(),
      conversation_id: conversation?.id ?? 0,
      sender_type: "USER",
      content,
      created_at: "",
    };
    setMessages((prev) => [...prev, temp]);
    setInput("");
    setPending(true);
    setError("");
    try {
      // Khách gõ ngay lúc khung chat vừa mở, hội thoại chưa tải xong: chờ tải xong rồi mới gửi
      let conv = conversation;
      if (!conv) {
        conv = (await fetchConversation()).conversation;
        setConversation(conv);
      }
      // Chatbot có thể mất tới khoảng 20 giây; quá thời gian thì backend chuyển sang chờ nhân viên
      const data = await sendMessage.mutateAsync({ conversationId: conv.id, content });
      if (data && "messages" in data && Array.isArray(data.messages)) {
        // Backend mới trả luôn câu trả lời (và thẻ đặt lịch): hiện ngay, không gọi thêm request
        setMessages((prev) => merge(prev, data.messages ?? []));
        if (data.conversation) setConversation(data.conversation);
      } else {
        // Backend cũ chỉ trả tin của khách: tải lại hội thoại để lấy câu trả lời của chatbot
        if (data && "id" in data) setMessages((prev) => merge(prev, [data]));
        await load(true);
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
      const data = await requestStaffMutation.mutateAsync({
        conversationId: conversation.id,
        ...(guest
          ? { guest: { guestName: guest.name.trim(), guestPhone: guest.phone.replace(/\s/g, "") } }
          : {}),
      });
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
      await closeChat.mutateAsync(conversation.id);
    } catch {
      // hội thoại đã đóng phía máy chủ thì bỏ qua
    }
    setConversation(null);
    setMessages([]);
    setGuestForm(null);
    setInput("");
    setError("");
    setTypingIds(new Set());
    void load();
  };

  /** Khách bấm nút trên thẻ đặt lịch. check_payment chạy ngầm mỗi 4 giây nên không báo lỗi */
  const conversationId = conversation?.id;
  const act = useCallback(
    async (body: ChatBookingAction) => {
      if (!conversationId) return;
      const silent = body.action === "check_payment";
      if (!silent) {
        setActionBusy(true);
        setError("");
      }
      try {
        const data = await runBookingAction({ conversationId, body });
        if (data.messages?.length) setMessages((prev) => merge(prev, data.messages));
      } catch (err) {
        if (!silent) setError(errorMessage(err));
      } finally {
        if (!silent) setActionBusy(false);
      }
    },
    [conversationId, runBookingAction],
  );
  const onCardAction = useCallback((body: ChatBookingAction) => void act(body), [act]);

  // Chỉ thẻ của bước đang đặt dở (thẻ cuối cùng của chatbot) mới bấm được; các thẻ cũ thu gọn
  const activeCardId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i]!;
      if (m.sender_type !== "BOT") continue;
      const card = cardOf(m);
      if (card) return ACTIVE_CARD_TYPES.has(card.type) ? m.id : null;
    }
    return null;
  }, [messages]);

  const closePanel = () => {
    setOpen(false);
    toggleRef.current?.focus();
  };

  const closed = conversation?.status === "CLOSED";
  const inHistory = view === "history";

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="Trò chuyện với PetCare"
          onKeyDown={(e) => e.key === "Escape" && closePanel()}
          className="animate-rise fixed bottom-24 right-4 z-50 flex h-[min(38rem,calc(100dvh-8rem))] w-[min(26rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xl"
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
                <p className="text-sm font-semibold">
                  {inHistory ? "Lịch sử trò chuyện" : "Trợ lý PetCare"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {inHistory
                    ? "Xem lại các cuộc trò chuyện trước"
                    : conversation
                      ? STATUS_NOTE[conversation.status]
                      : "Hỏi về dịch vụ, giá và lịch khám"}
                </p>
              </div>
            </div>
            {/* Lịch sử chat: bấm để xem danh sách các cuộc trò chuyện, bấm lần nữa để quay lại khung chat */}
            <button
              type="button"
              onClick={() => setView(inHistory ? "chat" : "history")}
              aria-pressed={inHistory}
              aria-label={inHistory ? "Quay lại khung chat" : "Xem lịch sử trò chuyện"}
              title={inHistory ? "Quay lại khung chat" : "Lịch sử trò chuyện"}
              className={cn(
                "ml-auto grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl hover:bg-secondary hover:text-foreground",
                inHistory ? "bg-primary/10 text-primary" : "text-muted-foreground",
                quick,
                focusRing,
              )}
            >
              <History className="size-5" aria-hidden />
            </button>
            {/* Cuộc trò chuyện mới: kết thúc cuộc hiện tại và mở cuộc mới trong một lần bấm.
                Chỉ hiện khi cuộc hiện tại đã có tin nhắn (cuộc trống thì đã là cuộc mới) */}
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setView("chat");
                  void close();
                }}
                disabled={pending || actionBusy}
                aria-label="Bắt đầu cuộc trò chuyện mới"
                title="Cuộc trò chuyện mới"
                className={cn(
                  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50",
                  quick,
                  focusRing,
                )}
              >
                <SquarePen className="size-5" aria-hidden />
              </button>
            )}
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

          {/* min-h-0: cho khung co lại theo chiều cao khung chat để cuộn được bên trong;
              overscroll-contain: cuộn hết đầu / cuối không kéo theo trang phía sau */}
          {inHistory && (
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <ChatHistory
                currentId={conversation?.id ?? null}
                currentPreview={[...messages].reverse().find((m) => m.content)?.content ?? null}
                onOpenCurrent={() => setView("chat")}
              />
            </div>
          )}
          {/* Khung chat vẫn giữ trong trang khi xem lịch sử (chỉ ẩn đi) để không mất vị trí cuộn, tin đang chạy chữ */}
          <div
            ref={scrollerRef}
            className={cn(
              "min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-4",
              inHistory && "hidden",
            )}
            aria-live="polite"
          >
            {/* Không bắt khách chờ: lời chào và ô nhập hiện ngay, lịch sử chat tải xong thì hiện thêm.
                Server Render bản miễn phí có thể mất vài chục giây để "thức dậy" ở lần đầu. */}
            {messages.length === 0 && !error ? (
              <>
                <p className="max-w-[85%] rounded-2xl bg-secondary px-4 py-2 text-sm">
                  Chào bạn, chúng tôi là trợ lý của PetCare Clinic. Chúng tôi có thể giúp gì cho bạn
                  và bé cưng hôm nay?
                </p>
                {loading && !conversation && (
                  <p
                    className="flex items-center gap-2 text-xs text-muted-foreground"
                    role="status"
                  >
                    <Loader2
                      className="size-3.5 animate-spin motion-reduce:animate-none"
                      aria-hidden
                    />
                    Đang tải lịch sử trò chuyện…
                  </p>
                )}
              </>
            ) : (
              messages.map((m) => {
                const card = m.sender_type === "BOT" ? cardOf(m) : null;
                const meta = m.meta && !card ? m.meta : null;
                const links =
                  meta && "serviceIds" in meta
                    ? (meta.serviceIds ?? []).filter((id) => serviceName.has(id))
                    : [];
                const needLogin = !!meta && "requireLogin" in meta && !!meta.requireLogin && !user;
                // Đang chạy chữ: liên kết dịch vụ, nút đăng nhập, thẻ đặt lịch hiện sau khi chạy xong
                const typing = typingIds.has(m.id);
                return (
                  <div key={m.id}>
                    <div
                      className={cn(
                        "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm",
                        m.sender_type === "USER"
                          ? "ml-auto w-fit bg-primary text-primary-foreground"
                          : m.sender_type === "SYSTEM"
                            ? "mx-auto max-w-full bg-transparent px-0 text-center text-xs text-muted-foreground"
                            : "w-fit bg-secondary text-secondary-foreground",
                      )}
                    >
                      {m.sender_type === "STAFF" && (
                        <span className="block text-xs font-semibold text-primary">Nhân viên</span>
                      )}
                      {typing ? (
                        <TypingText
                          text={m.content}
                          onProgress={followTyping}
                          onDone={() => finishTyping(m.id)}
                        />
                      ) : (
                        m.content
                      )}
                    </div>
                    {/* Dịch vụ được nhắc tới trong câu trả lời: bấm để xem chi tiết */}
                    {!typing && links.length > 0 && (
                      <div className="mt-1 flex max-w-[85%] flex-wrap gap-1">
                        {links.map((id) => (
                          <Link
                            key={id}
                            to="/dich-vu/$serviceId"
                            params={{ serviceId: String(id) }}
                            className={cn(
                              "inline-flex min-h-11 items-center gap-1 rounded-xl border border-border bg-card px-2 text-xs font-semibold text-primary hover:border-primary/60 hover:bg-primary/5",
                              quick,
                              focusRing,
                            )}
                          >
                            {serviceName.get(id)}
                            <ArrowUpRight className="size-3.5" aria-hidden />
                          </Link>
                        ))}
                      </div>
                    )}
                    {!typing && needLogin && (
                      <Link
                        to="/dang-nhap"
                        search={{ returnTo: pathname }}
                        className={cn(
                          "mt-1 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90",
                          quick,
                          focusRing,
                        )}
                      >
                        <LogIn className="size-4" aria-hidden />
                        Đăng nhập để đặt lịch
                      </Link>
                    )}
                    {!typing && card && (
                      <ChatBookingCard
                        card={card}
                        active={m.id === activeCardId && !closed && status === "BOT"}
                        busy={actionBusy}
                        onAction={onCardAction}
                      />
                    )}
                  </div>
                );
              })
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

          {/* Cuộc trò chuyện bị nhân viên kết thúc: mời mở cuộc mới (bình thường dùng nút bút ở đầu khung) */}
          {!inHistory && conversation && !guestForm && closed && (
            <div className="flex flex-wrap gap-2 border-t border-border px-4 pt-2">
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

          {!inHistory && !guestForm && (
            <form className="flex gap-2 p-4" onSubmit={(e) => void send(e)}>
              <label htmlFor="chat-input" className="sr-only">
                Câu hỏi của bạn
              </label>
              <input
                id="chat-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={closed ? "Cuộc trò chuyện đã kết thúc" : "Nhập câu hỏi của bạn…"}
                disabled={closed}
                autoComplete="off"
                className={inputClass}
              />
              <button
                type="submit"
                aria-label="Gửi"
                disabled={pending || !input.trim() || closed}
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
        onPointerEnter={prefetch}
        onFocus={prefetch}
        className={cn(
          "glow-ring fixed bottom-6 right-4 z-50 grid size-14 cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90",
          quick,
          focusRing,
        )}
      >
        {/* Luôn là icon chat, kể cả khi khung đang mở (đóng khung bằng nút X trong khung) */}
        <MessageCircle className="size-6" aria-hidden />
      </button>
    </>
  );
}
