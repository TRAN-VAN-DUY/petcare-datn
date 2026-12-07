import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Lock, LockOpen, SearchX, Users } from "lucide-react";
import { errorMessage } from "@/FE/lib/errors";
import type { User } from "@/FE/types";
import {
  useCustomerDetail,
  useCustomers,
  useUpdateCustomerStatusMutation,
} from "@/FE/hooks/queries/use-admin";
import { useDebounced } from "@/FE/hooks/use-debounced";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  AdminDialog,
  DataTable,
  Pagination,
  usePaged,
  EmptyState,
  ErrorBlock,
  FilterSelect,
  InfoRow,
  LoadingBlock,
  PageHeader,
  Panel,
  SearchBox,
  StatusPill,
  tdClass,
  thClass,
  TableEmptyRow,
  ClearFiltersButton,
  sttThClass,
  SttCell,
  trClass,
  rowProps,
} from "@/FE/components/admin/admin-ui";

import { AppointmentMiniTable } from "@/FE/components/admin/appointment-dialog";

export const Route = createFileRoute("/admin/khach-hang")({
  component: CustomersPage,
});

type StatusFilter = "" | "ACTIVE" | "LOCKED";

function CustomersPage() {
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState<StatusFilter>("");
  const [openId, setOpenId] = useState<number | null>(null);
  const { data, isLoading, isError, refetch, isPlaceholderData } = useCustomers({
    keyword: useDebounced(keyword),
    status,
  });
  const list = data ?? [];
  const paged = usePaged(list);
  const filtered = !!(keyword || status);
  /** Xoá hết bộ lọc một lần để xem tất cả */
  const clearFilters = () => {
    setKeyword("");
    setStatus("");
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Khách hàng" />

      <Panel bodyClassName="flex flex-wrap items-center gap-4">
        <SearchBox
          value={keyword}
          onChange={setKeyword}
          label="Tìm khách hàng"
          placeholder="Tên, email, số điện thoại"
          className="lg:max-w-md"
        />
        <FilterSelect
          label="Trạng thái tài khoản"
          className="min-w-[280px]"
          value={status}
          onChange={setStatus}
          options={[
            { value: "", label: "Tất cả tài khoản" },
            { value: "ACTIVE", label: "Hoạt động" },
            { value: "LOCKED", label: "Đã khoá" },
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
            icon={filtered ? SearchX : Users}
            title={filtered ? "Không tìm thấy khách hàng" : "Chưa có khách hàng nào"}
          />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={960} scrollKey={paged.page} busy={isPlaceholderData}>
              <thead>
                <tr>
                  <th className={sttThClass}>STT</th>
                  <th className={thClass}>Khách hàng</th>
                  <th className={thClass}>Email</th>
                  <th className={thClass}>Điện thoại</th>
                  <th className={thClass}>Địa chỉ</th>
                  <th className={thClass}>Trạng thái</th>
                  <th className={thClass}>
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.items.length === 0 && (
                  <TableEmptyRow
                    colSpan={7}
                    icon={SearchX}
                    title={"Không tìm thấy khách hàng"}
                    onClear={filtered ? clearFilters : undefined}
                  />
                )}
                {paged.items.map((c, i) => (
                  <tr
                    key={c.id}
                    {...rowProps(() => setOpenId(c.id))}
                    className={cn(trClass, "cursor-pointer")}
                  >
                    <SttCell n={paged.offset + i + 1} />
                    <td className={tdClass}>
                      <div className="flex items-center gap-2">
                        <Avatar user={c} />
                        <span className="font-semibold">{c.full_name || "Chưa đặt tên"}</span>
                      </div>
                    </td>
                    <td className={cn(tdClass, "max-w-[30ch] truncate text-muted-foreground")}>
                      {c.email}
                    </td>
                    <td className={cn(tdClass, "tabular-nums")}>{c.phone || "—"}</td>
                    <td className={cn(tdClass, "max-w-[28ch] truncate")}>{c.address || "—"}</td>
                    <td className={tdClass}>
                      <StatusPill tone={c.status === "ACTIVE" ? "accent" : "danger"}>
                        {c.status === "ACTIVE" ? "Hoạt động" : "Đã khoá"}
                      </StatusPill>
                    </td>
                    <td className={cn(tdClass, "text-right")}>
                      <AdminButton variant="secondary" onClick={() => setOpenId(c.id)}>
                        Chi tiết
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

      {openId !== null && <CustomerDialog id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function Avatar({ user }: { user: Pick<User, "avatar_url" | "full_name" | "email"> }) {
  const name = user.full_name || user.email;
  return user.avatar_url ? (
    <img
      src={user.avatar_url}
      alt={`Ảnh đại diện của ${name}`}
      width={36}
      height={36}
      loading="lazy"
      referrerPolicy="no-referrer"
      className="size-9 shrink-0 rounded-full object-cover"
    />
  ) : (
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent font-display text-sm font-bold text-primary">
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

function CustomerDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const { data: c, isLoading, isError, refetch } = useCustomerDetail(id);
  const updateStatus = useUpdateCustomerStatusMutation();
  const saving = updateStatus.isPending;
  const [confirming, setConfirming] = useState(false);

  const toggleLock = async () => {
    if (!c) return;
    try {
      const next = c.status === "ACTIVE" ? "LOCKED" : "ACTIVE";
      // Hook tự làm mới chi tiết khách và danh sách khách
      await updateStatus.mutateAsync({ id, status: next });
      toast.success(next === "LOCKED" ? "Đã khoá tài khoản" : "Đã mở khoá tài khoản");
      setConfirming(false);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const pets = c?.pets ?? [];
  const appts = c?.appointments ?? [];

  return (
    <AdminDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={c?.full_name || "Thông tin khách hàng"}
      wide
    >
      {isLoading ? (
        <LoadingBlock />
      ) : isError || !c ? (
        <ErrorBlock onRetry={() => void refetch()} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <div className="flex items-center gap-4">
                <Avatar user={c} />
                <StatusPill tone={c.status === "ACTIVE" ? "accent" : "danger"}>
                  {c.status === "ACTIVE" ? "Hoạt động" : "Đã khoá"}
                </StatusPill>
              </div>
              <dl className="mt-4">
                <InfoRow label="Email">{c.email}</InfoRow>
                <InfoRow label="Điện thoại">{c.phone || "—"}</InfoRow>
                <InfoRow label="Địa chỉ">{c.address || "—"}</InfoRow>
              </dl>
            </div>
            <div>
              <p className="admin-label text-muted-foreground">Bé cưng ({pets.length})</p>
              {pets.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">Khách chưa thêm bé cưng nào.</p>
              ) : (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {pets.map((p) => (
                    <li
                      key={p.id}
                      className="rounded-xl bg-secondary px-4 py-2 text-sm font-semibold"
                    >
                      {p.name}{" "}
                      <span className="font-normal text-muted-foreground">· {p.species}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div>
            <p className="admin-label text-muted-foreground">Lịch hẹn ({appts.length})</p>
            {appts.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Khách chưa đặt lịch hẹn nào.</p>
            ) : (
              <AppointmentMiniTable appts={appts} />
            )}
          </div>

          <div className="border-t border-border pt-6">
            {confirming ? (
              <div className="space-y-4 rounded-xl border border-destructive/30 p-4">
                <p className="text-sm">
                  {c.status === "ACTIVE"
                    ? "Khách sẽ bị đăng xuất ngay và không đăng nhập được nữa cho tới khi bạn mở khoá."
                    : "Khách sẽ đăng nhập và đặt lịch lại được bình thường."}
                </p>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <AdminButton variant="secondary" onClick={() => setConfirming(false)}>
                    Huỷ
                  </AdminButton>
                  <AdminButton
                    loading={saving}
                    className={
                      c.status === "ACTIVE"
                        ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        : ""
                    }
                    onClick={() => void toggleLock()}
                  >
                    {c.status === "ACTIVE" ? "Khoá tài khoản" : "Mở khoá tài khoản"}
                  </AdminButton>
                </div>
              </div>
            ) : (
              <AdminButton
                variant={c.status === "ACTIVE" ? "danger" : "secondary"}
                icon={c.status === "ACTIVE" ? Lock : LockOpen}
                onClick={() => setConfirming(true)}
              >
                {c.status === "ACTIVE" ? "Khoá tài khoản" : "Mở khoá tài khoản"}
              </AdminButton>
            )}
          </div>
        </div>
      )}
    </AdminDialog>
  );
}
