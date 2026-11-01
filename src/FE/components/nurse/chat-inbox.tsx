import { MessagesSquare, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AdminButton,
  EmptyState,
  ErrorBlock,
  FilterChips,
  LoadingBlock,
  Panel,
  fieldClass,
  focusRing,
  quick,
} from "@/FE/components/admin/admin-ui";
import {
  useChatActionMutation,
  useSendChatMessageMutation,
  useStaffChatMessages,
  useStaffChats,
  type StaffChatAction,
  type StaffConversation,
} from "@/FE/hooks/queries/use-staff";
import { useAuth } from "@/FE/hooks/useAuth";
import { errorMessage } from "@/FE/lib/errors";
import { cn } from "@/FE/lib/utils";
import type { ConversationStatus, Message } from "@/FE/types";
import { NurseTabHeading } from "./tab-heading";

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

/** Tab Tư vấn khách: thẻ tiêu đề và hộp thư */
export function NurseChatTab() {
  return (
    <div className="space-y-6">
      <NurseTabHeading eyebrow="Tư vấn khách" title="Hộp thư tư vấn" />
      <ChatInbox />
    </div>
  );
}

/** Hộp thư nhận hội thoại chatbot chuyển sang nhân viên: nhận, trả lời, kết thúc */
export function ChatInbox() {
  const { user } = useAuth();
  const [status, setStatus] = useState<ConversationStatus>("WAITING_STAFF");
  const [selected, setSelected] = useState<StaffConversation | null>(null);
  const [draft, setDraft] = useState("");
  const listEnd = useRef<HTMLDivElement>(null);

  const list = useStaffChats(status);
  const waiting = useStaffChats("WAITING_STAFF");
  const messages = useStaffChatMessages(selected);
  const chatAction = useChatActionMutation();
  const sendMessage = useSendChatMessageMutation();
  const busy = chatAction.isPending || sendMessage.isPending;

  // Cập nhật trạng thái hội thoại đang mở theo danh sách mới nhất
  useEffect(() => {
    if (!selected) return;
    const fresh = list.data?.find((c) => c.id === selected.id);
    if (fresh && fresh.status !== selected.status) setSelected(fresh);
  }, [list.data, selected]);

  useEffect(() => {
    listEnd.current?.scrollIntoView({ block: "end" });
  }, [messages.data?.length]);

  const action = async (kind: StaffChatAction, done: string) => {
    if (!selected) return;
    try {
      const conv = await chatAction.mutateAsync({ id: selected.id, action: kind });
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
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const send = async () => {
    const content = draft.trim();
    if (!selected || !content) return;
    try {
      await sendMessage.mutateAsync({ id: selected.id, content });
      setDraft("");
    } catch (e) {
      toast.error(errorMessage(e));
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
          <EmptyState icon={MessagesSquare} title="Chọn một hội thoại" />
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
