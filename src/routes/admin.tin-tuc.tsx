import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Newspaper, Pencil, Pin, Plus, SearchX, Trash2 } from "lucide-react";
import { api, errorMessage } from "@/FE/lib/api";
import type { Post } from "@/FE/lib/api-types";
import { formatApiDateTime, parseApiDate } from "@/FE/lib/format";
import { matches, useAdminPosts, useAdminRefresh } from "@/FE/lib/admin-api";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  AdminDialog,
  EmptyState,
  ErrorBlock,
  Field,
  FilterChips,
  IconButton,
  LoadingBlock,
  PageHeader,
  Panel,
  SearchBox,
  StatusPill,
  fieldClass,
  focusRing,
  quick,
  type Tone,
} from "@/FE/components/admin/admin-ui";
import { ImageUpload } from "@/FE/components/admin/image-upload";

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

/** "YYYY-MM-DD HH:mm:ss" → giá trị cho input datetime-local "YYYY-MM-DDTHH:mm" */
const toLocalInput = (v: string | null | undefined) => (v ? v.replace(" ", "T").slice(0, 16) : "");

function PostsPage() {
  const refresh = useAdminRefresh();
  const [query, setQuery] = useState("");
  const [phase, setPhase] = useState<PhaseFilter>("all");
  const [editing, setEditing] = useState<Post | "new" | null>(null);
  const [deleting, setDeleting] = useState<Post | null>(null);
  const [busy, setBusy] = useState(false);
  const { data, isLoading, isError, refetch } = useAdminPosts();

  const list = data ?? [];
  const base = list.filter((p) => matches(query, p.title, p.summary, p.author_name));
  const rows = base.filter((p) => phase === "all" || phaseOf(p) === phase);

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.del(`/admin/posts/${deleting.id}`);
      toast.success("Đã xoá bài viết");
      setDeleting(null);
      refresh("posts", "public-posts", "public-home");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Nội dung"
        title="Tin tức"
        description="Bài viết hiện ở trang Góc chăm sóc và trang chủ. Bài ghim hiện thành thanh thông báo ở đầu mọi trang."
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
            description={list.length === 0 ? "Viết bài đầu tiên cho trang tin tức." : undefined}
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

function PostDialog({ post, onClose }: { post: Post | null; onClose: () => void }) {
  const refresh = useAdminRefresh();
  const [form, setForm] = useState({
    title: post?.title ?? "",
    summary: post?.summary ?? "",
    content: post?.content ?? "",
    imageUrl: post?.image_url ?? "",
    isPinned: !!post?.is_pinned,
    status: post?.status ?? ("DRAFT" as Post["status"]),
    publishAt: toLocalInput(post?.publish_at),
    expireAt: toLocalInput(post?.expire_at),
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("Bạn nhập tiêu đề bài viết.");
    if (!form.content.trim()) return setError("Bạn nhập nội dung bài viết.");
    if (form.publishAt && form.expireAt && form.expireAt <= form.publishAt)
      return setError("Thời điểm hết hạn phải sau thời điểm đăng.");
    setError("");
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      summary: form.summary.trim() || undefined,
      content: form.content.trim(),
      imageUrl: form.imageUrl || undefined,
      isPinned: form.isPinned,
      status: form.status,
      publishAt: form.publishAt || undefined,
      expireAt: form.expireAt || undefined,
    };
    try {
      if (post) await api.put(`/admin/posts/${post.id}`, payload);
      else await api.post("/admin/posts", payload);
      refresh("posts", "public-posts", "public-home");
      toast.success(form.status === "PUBLISHED" ? "Đã lưu và đăng bài" : "Đã lưu bản nháp");
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={post ? "Sửa bài viết" : "Viết bài mới"}
      wide
    >
      <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
        <Field label="Tiêu đề" htmlFor="post-title">
          <input
            id="post-title"
            className={fieldClass}
            value={form.title}
            onChange={(e) => set({ title: e.target.value })}
            autoFocus
          />
        </Field>
        <Field
          label="Tóm tắt"
          htmlFor="post-summary"
          hint="Một đến hai câu hiện trên thẻ bài viết."
        >
          <textarea
            id="post-summary"
            rows={2}
            className={cn(fieldClass, "py-2")}
            value={form.summary}
            onChange={(e) => set({ summary: e.target.value })}
          />
        </Field>
        <Field label="Nội dung" htmlFor="post-content">
          <textarea
            id="post-content"
            rows={10}
            className={cn(fieldClass, "py-2 leading-[1.65]")}
            value={form.content}
            onChange={(e) => set({ content: e.target.value })}
          />
        </Field>
        <ImageUpload
          label="Ảnh bìa"
          folder="posts"
          value={form.imageUrl}
          onChange={(imageUrl) => set({ imageUrl })}
          alt={`Ảnh bìa bài ${form.title}`}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Trạng thái" htmlFor="post-status">
            <select
              id="post-status"
              className={fieldClass}
              value={form.status}
              onChange={(e) => set({ status: e.target.value as Post["status"] })}
            >
              <option value="DRAFT">Bản nháp</option>
              <option value="PUBLISHED">Đăng</option>
            </select>
          </Field>
          <Field label="Đăng lúc" htmlFor="post-publish" hint="Để trống: đăng ngay.">
            <input
              id="post-publish"
              type="datetime-local"
              className={fieldClass}
              value={form.publishAt}
              onChange={(e) => set({ publishAt: e.target.value })}
            />
          </Field>
          <Field label="Hết hạn lúc" htmlFor="post-expire" hint="Để trống: không hết hạn.">
            <input
              id="post-expire"
              type="datetime-local"
              className={fieldClass}
              value={form.expireAt}
              onChange={(e) => set({ expireAt: e.target.value })}
            />
          </Field>
        </div>
        <label
          className={cn(
            "flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-2 hover:bg-secondary",
            quick,
          )}
        >
          <input
            type="checkbox"
            className={cn("size-5 accent-[var(--primary)]", focusRing)}
            checked={form.isPinned}
            onChange={(e) => set({ isPinned: e.target.checked })}
          />
          <span className="text-sm font-semibold">Ghim thành thanh thông báo ở đầu mọi trang</span>
        </label>
        {error && (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <AdminButton variant="secondary" onClick={onClose}>
            Huỷ
          </AdminButton>
          <AdminButton type="submit" loading={saving}>
            {form.status === "PUBLISHED" ? "Lưu và đăng" : "Lưu bản nháp"}
          </AdminButton>
        </div>
      </form>
    </AdminDialog>
  );
}
