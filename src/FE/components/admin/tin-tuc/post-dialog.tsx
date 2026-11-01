import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/FE/lib/errors";
import type { Post } from "@/FE/types";
import { useSavePostMutation } from "@/FE/hooks/queries/use-admin";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  AdminDialog,
  Field,
  fieldClass,
  focusRing,
  quick,
} from "@/FE/components/admin/admin-ui";
import { ImageUpload } from "@/FE/components/admin/image-upload";

/** "YYYY-MM-DD HH:mm:ss" → giá trị cho input datetime-local "YYYY-MM-DDTHH:mm" */
const toLocalInput = (v: string | null | undefined) => (v ? v.replace(" ", "T").slice(0, 16) : "");

/** Hộp thoại viết / sửa bài viết (post = null là bài mới) */
export function PostDialog({ post, onClose }: { post: Post | null; onClose: () => void }) {
  const save = useSavePostMutation();
  const saving = save.isPending;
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
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("Bạn nhập tiêu đề bài viết.");
    if (!form.content.trim()) return setError("Bạn nhập nội dung bài viết.");
    if (form.publishAt && form.expireAt && form.expireAt <= form.publishAt)
      return setError("Thời điểm hết hạn phải sau thời điểm đăng.");
    setError("");
    const input = {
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
      await save.mutateAsync({ id: post?.id ?? null, input });
      toast.success(form.status === "PUBLISHED" ? "Đã lưu và đăng bài" : "Đã lưu bản nháp");
      onClose();
    } catch (err) {
      setError(errorMessage(err));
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
