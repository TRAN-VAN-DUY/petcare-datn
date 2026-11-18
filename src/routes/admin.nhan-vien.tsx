import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, SearchX, UserCog, UserPlus } from "lucide-react";
import type { Role, User } from "@/FE/types";
import { ROLE_NAME } from "@/FE/lib/format";
import { useStaff } from "@/FE/hooks/queries/use-admin";
import { useDebounced } from "@/FE/hooks/use-debounced";
import { cn } from "@/FE/lib/utils";
import {
  AdminButton,
  DataTable,
  Pagination,
  usePaged,
  EmptyState,
  ErrorBlock,
  FilterSelect,
  IconButton,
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
import { StaffDialog } from "@/FE/components/admin/nhan-vien/staff-dialog";

export const Route = createFileRoute("/admin/nhan-vien")({
  component: StaffPage,
});

type RoleFilter = "all" | Exclude<Role, "CUSTOMER">;

function StaffPage() {
  const [keyword, setKeyword] = useState("");
  const [role, setRole] = useState<RoleFilter>("all");
  const [editing, setEditing] = useState<User | "new" | null>(null);
  const { data, isLoading, isError, refetch, isPlaceholderData } = useStaff({
    keyword: useDebounced(keyword),
  });

  const list = data ?? [];
  const rows = list.filter((u) => role === "all" || u.role === role);
  const filtered = !!(keyword || role !== "all");
  /** Xoá hết bộ lọc một lần để xem tất cả */
  const clearFilters = () => {
    setKeyword("");
    setRole("all");
  };
  const paged = usePaged(rows);
  const count = (r: Role) => list.filter((u) => u.role === r).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bác sĩ và y tá"
        actions={
          <AdminButton icon={UserPlus} onClick={() => setEditing("new")}>
            Thêm nhân viên
          </AdminButton>
        }
      />

      <Panel bodyClassName="flex flex-wrap items-center gap-4">
        <SearchBox
          value={keyword}
          onChange={setKeyword}
          label="Tìm nhân viên"
          placeholder="Tên hoặc email"
          className="lg:max-w-md"
        />
        <FilterSelect
          label="Vai trò"
          className="min-w-[260px]"
          value={role}
          onChange={setRole}
          options={[
            { value: "all", label: "Mọi vai trò", count: list.length },
            { value: "DOCTOR", label: "Bác sĩ", count: count("DOCTOR") },
            { value: "NURSE", label: "Y tá", count: count("NURSE") },
            { value: "ADMIN", label: "Quản trị viên", count: count("ADMIN") },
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
            icon={keyword || role !== "all" ? SearchX : UserCog}
            title={
              keyword || role !== "all" ? "Không tìm thấy nhân viên" : "Chưa có tài khoản nhân viên"
            }
          />
        ) : (
          <div className="px-4 md:px-6">
            <DataTable minWidth={820} scrollKey={paged.page} busy={isPlaceholderData}>
              <thead>
                <tr>
                  <th className={sttThClass}>STT</th>
                  <th className={thClass}>Nhân viên</th>
                  <th className={thClass}>Vai trò</th>
                  <th className={thClass}>Kinh nghiệm · thành tựu</th>
                  <th className={thClass}>Trạng thái</th>
                  <th className={thClass}>
                    <span className="sr-only">Sửa</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.items.length === 0 && (
                  <TableEmptyRow
                    colSpan={6}
                    icon={SearchX}
                    title={"Không tìm thấy nhân viên"}
                    onClear={filtered ? clearFilters : undefined}
                  />
                )}
                {paged.items.map((u, i) => (
                  <tr
                    key={u.id}
                    {...rowProps(() => setEditing(u))}
                    className={cn(trClass, "cursor-pointer")}
                  >
                    <SttCell n={paged.offset + i + 1} />
                    <td className={tdClass}>
                      <div className="flex items-center gap-2">
                        {u.avatar_url ? (
                          <img
                            src={u.avatar_url}
                            alt={`Ảnh chân dung ${u.full_name}`}
                            width={40}
                            height={40}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="size-10 shrink-0 rounded-xl object-cover"
                          />
                        ) : (
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent font-display font-bold text-primary">
                            {(u.full_name || u.email).charAt(0).toUpperCase()}
                          </span>
                        )}
                        <div className="min-w-0">
                          <span className="font-semibold">{u.full_name || "Chưa đặt tên"}</span>
                          <span className="block text-xs text-muted-foreground">{u.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className={tdClass}>{ROLE_NAME[u.role] ?? u.role}</td>
                    <td className={cn(tdClass, "max-w-[36ch]")}>
                      {u.role === "DOCTOR" ? (
                        <>
                          <span className="font-semibold">
                            {u.experience_years ? `${u.experience_years} năm` : "Chưa nhập"}
                          </span>
                          {u.achievements && (
                            <span className="line-clamp-1 block text-xs text-muted-foreground">
                              {u.achievements}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className={tdClass}>
                      <StatusPill tone={u.status === "ACTIVE" ? "accent" : "danger"}>
                        {u.status === "ACTIVE" ? "Hoạt động" : "Vô hiệu hoá"}
                      </StatusPill>
                    </td>
                    <td className={cn(tdClass, "text-right")}>
                      <IconButton
                        icon={Pencil}
                        label={`Sửa tài khoản ${u.full_name || u.email}`}
                        onClick={() => setEditing(u)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination {...paged} />
          </div>
        )}
      </Panel>

      {editing && (
        <StaffDialog staff={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
