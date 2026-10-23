import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, MessageSquareText, SearchX, Star } from "lucide-react";
import { api, errorMessage } from "@/FE/lib/api";
import type { Review } from "@/FE/lib/api-types";
import { formatApiDateTime } from "@/FE/lib/format";
import {
  useAdminRefresh,
  useAdminReviews,
  useAdminServices,
  useDebounced,
  type ReviewFilter,
} from "@/FE/lib/admin-api";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  EmptyState,
  ErrorBlock,
  Field,
  FilterChips,
  LoadingBlock,
  PageHeader,
  Panel,
  SearchBox,
  StatusPill,
  fieldClass,
} from "@/FE/components/admin/admin-ui";

export const Route = createFileRoute("/admin/danh-gia")({
  component: ReviewsPage,
});

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          aria-hidden
          className={cn("size-4", i <= rating ? "fill-warning text-warning" : "text-input")}
        />
      ))}
    </span>
  );
}

function ReviewsPage() {
  const refresh = useAdminRefresh();
  const [keyword, setKeyword] = useState("");
  const [serviceId, setServiceId] = useState<number | "">("");
  const [rating, setRating] = useState<number | "">("");
  const [status, setStatus] = useState<NonNullable<ReviewFilter["status"]>>("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const { data: services } = useAdminServices();
  const { data, isLoading, isError, refetch } = useAdminReviews({
    keyword: useDebounced(keyword),
    serviceId,
    rating,
    status,
  });
  const list = data ?? [];
  const filtered = !!(keyword || serviceId || rating || status);

  const toggle = async (r: Review) => {
    const next = r.status === "VISIBLE" ? "HIDDEN" : "VISIBLE";
    setBusyId(r.id);
    try {
      await api.put(`/admin/reviews/${r.id}/status`, { status: next });
      toast.success(next === "HIDDEN" ? "Đã ẩn đánh giá" : "Đã hiện lại đánh giá");
      refresh("reviews", "public-service-reviews", "public-services", "public-home");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Nội dung"
        title="Đánh giá"
        description="Khách đánh giá từng dịch vụ sau khi lịch hẹn hoàn thành. Đánh giá bị ẩn không hiện cho khách và không tính vào điểm trung bình."
      />

      <Panel bodyClassName="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <span className="block text-sm font-semibold">Tìm kiếm</span>
            <SearchBox
              value={keyword}
              onChange={setKeyword}
              label="Tìm đánh giá"
              placeholder="Tên, email, nội dung"
            />
          </div>
          <Field label="Dịch vụ" htmlFor="rv-service">
            <select
              id="rv-service"
              className={fieldClass}
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value ? Number(e.target.value) : "")}
            >
              <option value="">Mọi dịch vụ</option>
              {(services ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Số sao" htmlFor="rv-rating">
            <select
              id="rv-rating"
              className={fieldClass}
              value={rating}
              onChange={(e) => setRating(e.target.value ? Number(e.target.value) : "")}
            >
              <option value="">Mọi mức sao</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} sao
                </option>
              ))}
            </select>
          </Field>
        </div>
        <FilterChips
          label="Trạng thái hiển thị"
          value={status}
          onChange={setStatus}
          options={[
            { value: "", label: "Tất cả" },
            { value: "VISIBLE", label: "Đang hiện" },
            { value: "HIDDEN", label: "Đã ẩn" },
          ]}
        />
      </Panel>

      <Panel bodyClassName="p-0 md:p-0">
        {isLoading ? (
          <LoadingBlock />
        ) : isError ? (
          <ErrorBlock onRetry={() => void refetch()} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={filtered ? SearchX : MessageSquareText}
            title={filtered ? "Không có đánh giá khớp bộ lọc" : "Chưa có đánh giá nào"}
            description={filtered ? undefined : "Khách đánh giá sau khi lịch hẹn hoàn thành."}
          />
        ) : (
          <ul className="divide-y divide-border">
            {list.map((r) => (
              <li
                key={r.id}
                className={cn(
                  "flex flex-wrap items-start gap-4 px-4 py-4 md:px-6",
                  r.status === "HIDDEN" && "bg-secondary/50",
                )}
              >
                <div className="min-w-[220px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Stars rating={r.rating} />
                    <span className="font-semibold">{r.service_name}</span>
                    {r.status === "HIDDEN" && <StatusPill tone="neutral">Đã ẩn</StatusPill>}
                  </div>
                  {r.comment ? (
                    <p className="mt-2 max-w-[65ch]">{r.comment}</p>
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">Khách không viết nhận xét.</p>
                  )}
                  <p className="mt-2 text-sm text-muted-foreground">
                    {r.customer_name} · {r.customer_email} · bé {r.pet_name} · lịch hẹn #
                    {r.appointment_id} · {formatApiDateTime(r.updated_at || r.created_at)}
                  </p>
                </div>
                <AdminButton
                  variant={r.status === "VISIBLE" ? "secondary" : "primary"}
                  icon={r.status === "VISIBLE" ? EyeOff : Eye}
                  loading={busyId === r.id}
                  onClick={() => void toggle(r)}
                >
                  {r.status === "VISIBLE" ? "Ẩn đánh giá" : "Hiện lại"}
                </AdminButton>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
