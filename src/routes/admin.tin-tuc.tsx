import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Newspaper, Pencil, Pin, Plus, SearchX, Trash2 } from "lucide-react";
import { errorMessage } from "@/FE/lib/errors";
import type { Post } from "@/FE/types";
import { formatApiDateTime, parseApiDate } from "@/FE/lib/format";
import { matches } from "@/FE/lib/date";
import { useAdminPosts, useDeletePostMutation } from "@/FE/hooks/queries/use-admin";
import {
  AdminButton,
  AdminDialog,
  EmptyState,
  ErrorBlock,
  FilterChips,
  IconButton,
  LoadingBlock,
  PageHeader,
  Panel,
  SearchBox,
  StatusPill,
  type Tone,
} from "@/FE/components/admin/admin-ui";
import { PostDialog } from "@/FE/components/admin/tin-tuc/post-dialog";

export const Route = createFileRoute("/admin/tin-tuc")({
  component: PostsPage,
});

type Phase = "draft" | "scheduled" | "live" | "expired";
type PhaseFilter = "all" | Phase;

const PHASE: Record<Phase, { label: string; tone: Tone }> = {
  draft: { label: "Bản nháp", tone: "neutral" },
  scheduled: { label: "Hẹn giờ đăng", tone: "warn" },
  live: { label: "Đang hiện", tone: "accent" },
  expired: { label: "Hết hạn", tone: "danger" },
};

function phaseOf(p: Post, now = Date.now()): Phase {
  if (p.status === "DRAFT") return "draft";
  if (p.publish_at && parseApiDate(p.publish_at).getTime() > now) return "scheduled";
  if (p.expire_at && parseApiDate(p.expire_at).getTime() <= now) return "expired";
  return "live";
}

function PostsPage() {
  const deletePost = useDeletePostMutation();
  const busy = deletePost.isPending;
  const [query, setQuery] = useState("");
  const [phase, setPhase] = useState<PhaseFilter>("all");
  const [editing, setEditing] = useState<Post | "new" | null>(null);
  const [deleting, setDeleting] = useState<Post | null>(null);
  const { data, isLoading, isError, refetch } = useAdminPosts();

  const list = data ?? [];
  const base = list.filter((p) => matches(query, p.title, p.summary, p.author_name));
  const rows = base.filter((p) => phase === "all" || phaseOf(p) === phase);

  const remove = async () => {
    if (!deleting) return;
    try {
      await deletePost.mutateAsync(deleting.id);
      toast.success("Đã xoá bài viết");
      setDeleting(null);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tin tức"
        actions={
          <AdminButton icon={Plus} onClick={() => setEditing("new")}>
            Viết bài mới
          </AdminButton>
        }
      />

      <Panel bodyClassName="space-y-4">
        <SearchBox
          value={query}
          onChange={setQuery}
          label="Tìm bài viết"
          placeholder="Tiêu đề, tóm tắt, tác giả"
        />
        <FilterChips
          label="Trạng thái bài viết"
          value={phase}
          onChange={setPhase}
          options={[
            { value: "all", label: "Tất cả", count: base.length },
            ...(Object.keys(PHASE) as Phase[]).map((k) => ({
              value: k,
              label: PHASE[k].label,
              count: base.filter((p) => phaseOf(p) === k).length,
            })),
          ]}
        />
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {isLoading ? (
          <LoadingBlock />
        ) : isError ? (
          <ErrorBlock onRetry={() => void refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={list.length === 0 ? Newspaper : SearchX}
            title={list.length === 0 ? "Chưa có bài viết nào" : "Không có bài viết khớp bộ lọc"}
            action={
              list.length === 0 && (
                <AdminButton icon={Plus} onClick={() => setEditing("new")}>
                  Viết bài mới
                </AdminButton>
              )
            }
          />
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((p) => {
              const ph = PHASE[phaseOf(p)];
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-4 px-4 py-4 md:px-6">
                  {p.image_url ? (
                    <img
                      src={p.image_url}
                      alt={`Ảnh bìa bài “${p.title}”`}
                      width={96}
                      height={64}
                      loading="lazy"
                      className="h-16 w-24 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="grid h-16 w-24 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
                      <Newspaper className="size-6" aria-hidden />
                    </span>
                  )}
                  <div className="min-w-[200px] flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill tone={ph.tone}>{ph.label}</StatusPill>
                      {!!p.is_pinned && (
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-primary">
                          <Pin className="size-4" aria-hidden /> Đang ghim
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-balance font-semibold">{p.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {p.author_name || "Chưa ghi tác giả"} · đăng {formatApiDateTime(p.publish_at)}
                      {p.expire_at && ` · hết hạn ${formatApiDateTime(p.expire_at)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <IconButton
                      icon={Pencil}
                      label={`Sửa bài ${p.title}`}
                      onClick={() => setEditing(p)}
                    />
                    <IconButton
                      icon={Trash2}
                      label={`Xoá bài ${p.title}`}
                      className="hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setDeleting(p)}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {editing && (
        <PostDialog post={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      )}

      {deleting && (
        <AdminDialog
          open
          onOpenChange={(o) => !o && setDeleting(null)}
          title="Xoá bài viết?"
          description={deleting.title}
          footer={
            <>
              <AdminButton variant="secondary" onClick={() => setDeleting(null)}>
                Giữ lại
              </AdminButton>
              <AdminButton
                loading={busy}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => void remove()}
              >
                Xoá vĩnh viễn
              </AdminButton>
            </>
          }
        >
          <p className="text-muted-foreground">
            Bài viết sẽ bị xoá hẳn và không khôi phục được. Nếu chỉ muốn ẩn, bạn sửa bài và chuyển
            về Bản nháp.
          </p>
        </AdminDialog>
      )}
    </div>
  );
}
