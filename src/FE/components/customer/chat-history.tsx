import { useState } from "react";
import { ArrowLeft, ChevronRight, Loader2, MessageCircle, MessagesSquare } from "lucide-react";
import { useChatConversation, useChatHistory } from "@/FE/hooks/queries/use-customer";
import { formatApiDateTime } from "@/FE/lib/format";
import { cn } from "@/FE/lib/utils";
import type { Message } from "@/FE/types";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const eyebrow = "text-[11.5px] font-semibold uppercase tracking-[0.12em]";
const quick =
  "transition-colors duration-200 ease-[cubic-bezier(.2,0,.2,1)] motion-reduce:transition-none";

/**
 * Lịch sử chat trong khung chat: danh sách các cuộc trò chuyện của chính người dùng (tài khoản, hoặc khách vãng lai
 * trên trình duyệt này), bấm một cuộc cũ để xem lại tin nhắn (chỉ đọc). Cuộc đang mở thì quay về khung chat.
 */
export function ChatHistory({
  currentId,
  currentPreview,
  onOpenCurrent,
}: {
  currentId: number | null;
  /** Tin gần nhất của cuộc đang mở (lấy từ khung chat, không phụ thuộc API lịch sử) */
  currentPreview: string | null;
  onOpenCurrent: () => void;
}) {
  const [viewingId, setViewingId] = useState<number | null>(null);
  if (viewingId !== null) {
    return (
      <PastConversation
        id={viewingId}
        onBack={() => setViewingId(null)}
        onOpenCurrent={onOpenCurrent}
      />
    );
  }
  return (
    <div>
      {/* Luôn có lối quay về cuộc đang nói dở, kể cả khi API lịch sử lỗi */}
      <p className={`px-4 pb-1 pt-3 text-muted-foreground ${eyebrow}`}>Hiện tại</p>
      <button
        type="button"
        onClick={onOpenCurrent}
        className={cn(
          "flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left hover:bg-secondary/60",
          quick,
          focusRing,
        )}
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
          <MessageCircle className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">Cuộc trò chuyện hiện tại</span>
          <span className="block truncate text-xs text-muted-foreground">
            {currentPreview ?? "Chưa có tin nhắn"}
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </button>

      <p className={`border-t border-border/60 px-4 pb-1 pt-3 text-muted-foreground ${eyebrow}`}>
        Trước đó
      </p>
      <HistoryList currentId={currentId} onPick={setViewingId} />
    </div>
  );
}

function HistoryList({
  currentId,
  onPick,
}: {
  currentId: number | null;
  onPick: (id: number) => void;
}) {
  const { data, isLoading, isError, refetch } = useChatHistory(true);
  const items = (data ?? []).filter((c) => c.id !== currentId);

  if (isLoading) {
    return (
      <p className="flex items-center gap-2 p-4 text-sm text-muted-foreground" role="status">
        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
        Đang tải lịch sử trò chuyện…
      </p>
    );
  }
  if (isError) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 p-6 text-center text-sm">
        <p className="text-muted-foreground">Chưa tải được lịch sử trò chuyện.</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className={cn(
            "min-h-11 rounded-xl border border-border px-4 font-semibold hover:bg-secondary",
            quick,
            focusRing,
          )}
        >
          Thử lại
        </button>
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 p-8 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
          <MessagesSquare className="size-6" aria-hidden />
        </span>
        <p className="text-sm font-semibold">Chưa có cuộc trò chuyện nào trước đây</p>
        <p className="text-xs text-muted-foreground">
          Các cuộc trò chuyện của bạn với chúng tôi sẽ được lưu ở đây.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border/60">
      {items.map((c) => {
        return (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onPick(c.id)}
              className={cn(
                "flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left hover:bg-secondary/60",
                quick,
                focusRing,
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold">
                    {c.title || "Cuộc trò chuyện"}
                  </span>
                </p>
                {c.last_message && (
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{c.last_message}</p>
                )}
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {formatApiDateTime(c.updated_at)} · {c.message_count} tin nhắn
                </p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function PastConversation({
  id,
  onBack,
  onOpenCurrent,
}: {
  id: number;
  onBack: () => void;
  onOpenCurrent: () => void;
}) {
  const { data, isLoading, isError, refetch } = useChatConversation(id);
  const messages = (data?.messages ?? []).filter((m) => m.content);

  return (
    <div className="flex min-h-full flex-col">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-border bg-card px-2 py-1">
        <button
          type="button"
          onClick={onBack}
          className={cn(
            "inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground",
            quick,
            focusRing,
          )}
        >
          <ArrowLeft className="size-4" aria-hidden />
          Tất cả cuộc trò chuyện
        </button>
        {data?.conversation.created_at && (
          <span className="pr-2 text-[11px] text-muted-foreground">
            {formatApiDateTime(data.conversation.created_at)}
          </span>
        )}
      </div>

      <div className="flex-1 space-y-2 p-4">
        {isLoading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
            Đang tải tin nhắn…
          </p>
        ) : isError ? (
          <p role="alert" className="text-sm text-muted-foreground">
            Chưa tải được cuộc trò chuyện này.{" "}
            <button
              type="button"
              onClick={() => void refetch()}
              className={cn("min-h-11 rounded px-1 font-semibold text-primary", focusRing)}
            >
              Thử lại
            </button>
          </p>
        ) : messages.length === 0 ? (
          <p className="text-sm text-muted-foreground">Cuộc trò chuyện này không có tin nhắn.</p>
        ) : (
          messages.map((m) => <PastBubble key={m.id} m={m} />)
        )}
      </div>

      <div className="sticky bottom-0 border-t border-border bg-card p-3 text-center">
        <p className="text-xs text-muted-foreground">
          Đây là cuộc trò chuyện đã kết thúc, bạn chỉ xem lại được.
        </p>
        <button
          type="button"
          onClick={onOpenCurrent}
          className={cn(
            "mt-2 min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90",
            quick,
            focusRing,
          )}
        >
          Về cuộc trò chuyện hiện tại
        </button>
      </div>
    </div>
  );
}

function PastBubble({ m }: { m: Message }) {
  return (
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
      {m.content}
    </div>
  );
}
