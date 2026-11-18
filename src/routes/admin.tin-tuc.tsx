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
  DataTable,
  EmptyState,
  ErrorBlock,
  FilterSelect,
  IconButton,
  LoadingBlock,
  PageHeader,
  Panel,
  SearchBox,
  Pagination,
  StatusPill,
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
import { cn } from "@/FE/lib/utils";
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
  const filtered = !!(query || phase !== "all");
  /** Xoá hết bộ lọc một lần để xem tất cả */
  const clearFilters = () => {
    setQuery("");
    setPhase("all");
  };
  const paged = usePaged(rows, 20, phase);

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

      <Panel bodyClassName="flex flex-wrap items-center gap-4">
        <SearchBox
          value={query}
          onChange={setQuery}
          label="Tìm bài viết"
          placeholder="Tiêu đề, tóm tắt, tác giả"
          className="lg:max-w-md"
        />
        <FilterSelect
          label="Trạng thái bài viết"
          className="min-w-[280px]"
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
        <ClearFiltersButton active={filtered} onClear={clearFilters} />
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {isLoading ? (
          <LoadingBlock />
        ) : isError ? (
          <ErrorBlock onRetry={() => void refetch()} />
        ) : list.length === 0 && !filtered ? (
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
          <div className="px-4 md:px-6">
            <DataTable minWidth={980} scrollKey={paged.page}>
              <thead>
                <tr>
                  <th className={sttThClass}>STT</th>
                  <th className={thClass}>Ảnh</th>
                  <th className={thClass}>Tiêu đề</th>
                  <th className={thClass}>Tác giả</th>
                  <th className={thClass}>Ngày đăng</th>
                  <th className={thClass}>Hết hạn</th>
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
                    title={"Không có bài viết khớp bộ lọc"}
                    onClear={filtered ? clearFilters : undefined}
                  />
                )}
                {paged.items.map((p, i) => {
                  const ph = PHASE[phaseOf(p)];
                  return (
                    <tr key={p.id} className={trClass}>
                      <SttCell n={paged.offset + i + 1} />
                      <td className={tdClass}>
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={`Ảnh bìa bài “${p.title}”`}
                            width={72}
                            height={48}
                            loading="lazy"
                            className="h-12 w-[72px] rounded-lg object-cover"
                          />
                        ) : (
                          <span className="grid h-12 w-[72px] place-items-center rounded-lg bg-secondary text-muted-foreground">
                            <Newspaper className="size-5" aria-hidden />
                          </span>
                        )}
                      </td>
                      <td className={cn(tdClass, "min-w-[260px] max-w-[420px]")}>
                        <p title={p.title} className="line-clamp-2 font-semibold leading-5">
                          {p.title}
                        </p>
                        {!!p.is_pinned && (
                          <span className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                            <Pin className="size-3.5" aria-hidden /> Đang ghim
                          </span>
                        )}
                      </td>
                      <td className={tdClass}>{p.author_name || "Chưa ghi tác giả"}</td>
                      <td className={cn(tdClass, "whitespace-nowrap tabular-nums")}>
                        {formatApiDateTime(p.publish_at)}
                      </td>
                      <td
                        className={cn(
                          tdClass,
                          "whitespace-nowrap tabular-nums text-muted-foreground",
                        )}
                      >
                        {p.expire_at ? formatApiDateTime(p.expire_at) : "Không hết hạn"}
                      </td>
                      <td className={tdClass}>
                        <StatusPill tone={ph.tone}>{ph.label}</StatusPill>
                      </td>
                      <td className={cn(tdClass, "text-right")}>
                        <div className="flex justify-end gap-2">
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
