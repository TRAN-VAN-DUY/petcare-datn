import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, MessageSquareText, SearchX, Star } from "lucide-react";
import { errorMessage } from "@/FE/lib/errors";
import type { Review } from "@/FE/types";
import { formatApiDateTime } from "@/FE/lib/format";
import {
  useAdminReviews,
  useAdminServices,
  useUpdateReviewStatusMutation,
  type ReviewFilter,
} from "@/FE/hooks/queries/use-admin";
import { useDebounced } from "@/FE/hooks/use-debounced";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  DataTable,
  EmptyState,
  ErrorBlock,
  FilterSelect,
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

type SortKey = "newest" | "oldest" | "highest" | "lowest";

/** Cách sắp xếp danh sách đánh giá; cùng mức sao thì đánh giá mới hơn đứng trước */
const SORTS: Record<SortKey, { label: string; compare: (a: Review, b: Review) => number }> = {
  newest: { label: "Mới nhất trước", compare: (a, b) => b.created_at.localeCompare(a.created_at) },
  oldest: { label: "Cũ nhất trước", compare: (a, b) => a.created_at.localeCompare(b.created_at) },
  highest: {
    label: "Sao cao → thấp",
    compare: (a, b) => b.rating - a.rating || b.created_at.localeCompare(a.created_at),
  },
  lowest: {
    label: "Sao thấp → cao",
    compare: (a, b) => a.rating - b.rating || b.created_at.localeCompare(a.created_at),
  },
};

function ReviewsPage() {
  const updateStatus = useUpdateReviewStatusMutation();
  const [keyword, setKeyword] = useState("");
  const [serviceId, setServiceId] = useState<number | "">("");
  const [rating, setRating] = useState<number | "">("");
  const [status, setStatus] = useState<NonNullable<ReviewFilter["status"]>>("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [busyId, setBusyId] = useState<number | null>(null);

  const { data: services } = useAdminServices();
  const { data, isLoading, isError, refetch, isPlaceholderData } = useAdminReviews({
    keyword: useDebounced(keyword),
    serviceId,
    rating,
    status,
  });
  // Sắp xếp ngay trên máy (đã tải đủ danh sách), đổi cách sắp xếp không phải gọi lại máy chủ
  const list = useMemo(() => [...(data ?? [])].sort(SORTS[sort].compare), [data, sort]);
  const filtered = !!(keyword || serviceId || rating || status || sort !== "newest");
  /** Xoá hết bộ lọc một lần để xem tất cả */
  const clearFilters = () => {
    setKeyword("");
    setServiceId("");
    setRating("");
    setStatus("");
    setSort("newest");
  };
  const paged = usePaged(list, 20, `${keyword}|${serviceId}|${rating}|${status}|${sort}`);

  const toggle = async (r: Review) => {
    const next = r.status === "VISIBLE" ? "HIDDEN" : "VISIBLE";
    setBusyId(r.id);
    try {
      await updateStatus.mutateAsync({ id: r.id, status: next });
      toast.success(next === "HIDDEN" ? "Đã ẩn đánh giá" : "Đã hiện lại đánh giá");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Đánh giá" />

      {/* Một hàng: ô tìm kiếm gọn và ba bộ lọc dạng danh sách thả xuống; hẹp thì tự xuống dòng */}
      <Panel bodyClassName="flex flex-wrap items-center gap-4">
        <SearchBox
          value={keyword}
          onChange={setKeyword}
          label="Tìm đánh giá"
          placeholder="Tên, email, nội dung"
          className="lg:max-w-xs"
        />
        <FilterSelect
          label="Dịch vụ"
          className="min-w-[260px] basis-72"
          value={String(serviceId)}
          onChange={(v) => setServiceId(v ? Number(v) : "")}
          options={[
            { value: "", label: "Mọi dịch vụ" },
            ...(services ?? []).map((sv) => ({ value: String(sv.id), label: sv.name })),
          ]}
        />
        <FilterSelect
          label="Số sao"
          className="min-w-[200px]"
          value={String(rating)}
          onChange={(v) => setRating(v ? Number(v) : "")}
          options={[
            { value: "", label: "Mọi mức sao" },
            ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} sao` })),
          ]}
        />
        <FilterSelect
          label="Sắp xếp"
          className="min-w-[240px]"
          value={sort}
          onChange={setSort}
          options={(Object.keys(SORTS) as SortKey[]).map((k) => ({
            value: k,
            label: SORTS[k].label,
          }))}
        />
        <FilterSelect
          label="Trạng thái"
          className="min-w-[220px]"
          value={status}
          onChange={setStatus}
          options={[
            { value: "", label: "Tất cả" },
            { value: "VISIBLE", label: "Đang hiện" },
            { value: "HIDDEN", label: "Đã ẩn" },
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
            icon={filtered ? SearchX : MessageSquareText}
            title={filtered ? "Không có đánh giá khớp bộ lọc" : "Chưa có đánh giá nào"}
          />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={1080} scrollKey={paged.page} busy={isPlaceholderData}>
              <thead>
                <tr>
                  <th className={sttThClass}>STT</th>
                  <th className={thClass}>Số sao</th>
                  <th className={thClass}>Dịch vụ</th>
                  <th className={thClass}>Nhận xét</th>
                  <th className={thClass}>Khách hàng</th>
                  <th className={thClass}>Bé cưng</th>
                  <th className={thClass}>Thời gian</th>
                  <th className={thClass}>Trạng thái</th>
                  <th className={thClass}>
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.items.length === 0 && (
                  <TableEmptyRow
                    colSpan={9}
                    icon={SearchX}
                    title={"Không có đánh giá khớp bộ lọc"}
                    onClear={filtered ? clearFilters : undefined}
                  />
                )}
                {paged.items.map((r, i) => (
                  <tr
                    key={r.id}
                    className={cn(trClass, r.status === "HIDDEN" && "text-muted-foreground")}
                  >
                    <SttCell n={paged.offset + i + 1} />
                    <td className={cn(tdClass, "whitespace-nowrap")}>
                      <Stars rating={r.rating} />
                    </td>
                    <td className={cn(tdClass, "max-w-[22ch] font-semibold")}>{r.service_name}</td>
                    <td className={cn(tdClass, "min-w-[260px] max-w-[420px]")}>
                      {r.comment ? (
                        <p title={r.comment} className="line-clamp-2 leading-5">
                          {r.comment}
                        </p>
                      ) : (
                        <span className="text-xs text-muted-foreground">Không viết nhận xét</span>
                      )}
                    </td>
                    <td className={tdClass}>
                      <span className="font-medium">{r.customer_name}</span>
                      <span className="block max-w-[26ch] truncate text-xs text-muted-foreground">
                        {r.customer_email}
                      </span>
                    </td>
                    <td className={tdClass}>
                      {r.pet_name}
                      <span className="block text-xs text-muted-foreground">
                        Lịch hẹn #{r.appointment_id}
                      </span>
                    </td>
                    <td className={cn(tdClass, "whitespace-nowrap tabular-nums")}>
                      {formatApiDateTime(r.updated_at || r.created_at)}
                    </td>
                    <td className={tdClass}>
                      <StatusPill tone={r.status === "VISIBLE" ? "accent" : "neutral"}>
                        {r.status === "VISIBLE" ? "Đang hiện" : "Đã ẩn"}
                      </StatusPill>
                    </td>
                    <td className={cn(tdClass, "text-right")}>
                      <AdminButton
                        variant={r.status === "VISIBLE" ? "secondary" : "primary"}
                        icon={r.status === "VISIBLE" ? EyeOff : Eye}
                        loading={busyId === r.id}
                        onClick={() => void toggle(r)}
                      >
                        {r.status === "VISIBLE" ? "Ẩn" : "Hiện lại"}
                      </AdminButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination {...paged} />
          </div>
        )}
      </Panel>
    </div>
  );
}
