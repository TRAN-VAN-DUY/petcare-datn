import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { http } from "@/FE/services/http-client";
import { errorMessage } from "@/FE/lib/errors";
import type { HomeContent } from "@/FE/types";
import { useHome } from "@/FE/hooks/queries/use-public";
import { useAdminRefresh } from "@/FE/hooks/queries/use-admin";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  ErrorBlock,
  Field,
  LoadingBlock,
  PageHeader,
  Panel,
  fieldClass,
} from "@/FE/components/admin/admin-ui";

export const Route = createFileRoute("/admin/noi-dung")({
  component: ContentsPage,
});

const BLOCKS = [
  {
    key: "intro" as const,
    title: "Giới thiệu phòng khám",
    description: "Hiện ở phần đầu trang chủ, trang Giới thiệu và chân trang.",
    bodyLabel: "Đoạn giới thiệu",
    rows: 5,
  },
  {
    key: "hotline" as const,
    title: "Hotline",
    description: "Số điện thoại hiện ở chân trang và nút gọi nhanh.",
    bodyLabel: "Số điện thoại",
    rows: 1,
  },
];

function ContentsPage() {
  const { data, isLoading, isError, refetch } = useHome();

  return (
    <div className="space-y-6">
      <PageHeader title="Trang chủ" />
      {isLoading ? (
        <LoadingBlock />
      ) : isError ? (
        <ErrorBlock onRetry={() => void refetch()} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {BLOCKS.map((b) => (
            <ContentForm key={b.key} block={b} content={data?.contents[b.key]} />
          ))}
        </div>
      )}
    </div>
  );
}

function ContentForm({
  block,
  content,
}: {
  block: (typeof BLOCKS)[number];
  content: HomeContent | undefined;
}) {
  const refresh = useAdminRefresh();
  const [title, setTitle] = useState(content?.title ?? "");
  const [body, setBody] = useState(content?.body ?? "");
  const [saving, setSaving] = useState(false);
  const dirty = title !== (content?.title ?? "") || body !== (content?.body ?? "");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await http.put(`/admin/contents/${block.key}`, { title: title.trim(), body: body.trim() });
      refresh("public-home");
      toast.success(`Đã lưu “${block.title}”`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel title={block.title}>
      <form onSubmit={(e) => void submit(e)} className="space-y-4">
        <Field label="Tiêu đề" htmlFor={`ct-${block.key}-title`}>
          <input
            id={`ct-${block.key}-title`}
            className={fieldClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <Field label={block.bodyLabel} htmlFor={`ct-${block.key}-body`}>
          {block.rows > 1 ? (
            <textarea
              id={`ct-${block.key}-body`}
              rows={block.rows}
              className={cn(fieldClass, "py-2 leading-[1.65]")}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          ) : (
            <input
              id={`ct-${block.key}-body`}
              className={fieldClass}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          )}
        </Field>
        <div className="flex justify-end">
          <AdminButton type="submit" loading={saving} disabled={!dirty}>
            Lưu thay đổi
          </AdminButton>
        </div>
      </form>
    </Panel>
  );
}
