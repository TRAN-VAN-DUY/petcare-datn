import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarClock,
  CalendarOff,
  CalendarRange,
  LayoutDashboard,
  Newspaper,
  PawPrint,
  SearchX,
  Star,
  Stethoscope,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import { usePendingLeaveCount } from "@/FE/hooks/queries/use-admin";
import { PortalShell, type PortalNavGroup } from "@/FE/components/admin/portal-shell";
import { AdminNotificationBell } from "@/FE/components/admin/admin-notification-bell";
import { EmptyState } from "@/FE/components/admin/admin-ui";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Trang quản trị — PetCare Clinic" },
      {
        name: "description",
        content: "Quản trị lịch hẹn, thanh toán, bác sĩ, dịch vụ và nội dung.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLayout,
  notFoundComponent: AdminNotFound,
});

/** Đường dẫn không có trong khu quản trị (ví dụ trang đã bỏ): hiện trong khung admin, không văng ra trang trắng */
function AdminNotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="Không tìm thấy trang này trong khu quản trị"
      action={
        <Link
          to="/admin"
          className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Về bảng điều khiển
        </Link>
      }
    />
  );
}

function AdminLayout() {
  const pendingLeaves = usePendingLeaveCount();

  const nav: PortalNavGroup[] = [
    {
      group: "Tổng quan",
      items: [{ to: "/admin", label: "Bảng điều khiển", icon: LayoutDashboard, exact: true }],
    },
    {
      group: "Vận hành",
      items: [
        { to: "/admin/lich-hen", label: "Lịch hẹn", icon: CalendarClock },
        { to: "/admin/thanh-toan", label: "Thanh toán", icon: Wallet },
        { to: "/admin/lich-bac-si", label: "Lịch làm việc", icon: CalendarRange },
        {
          to: "/admin/lich-nghi",
          label: "Duyệt lịch nghỉ",
          icon: CalendarOff,
          badge: pendingLeaves,
          badgeLabel: "đơn chờ duyệt",
        },
      ],
    },
    {
      group: "Danh mục",
      items: [
        { to: "/admin/dich-vu", label: "Dịch vụ", icon: Stethoscope },
        { to: "/admin/thu-cung", label: "Thú cưng", icon: PawPrint },
      ],
    },
    {
      group: "Tài khoản",
      items: [
        { to: "/admin/khach-hang", label: "Khách hàng", icon: Users },
        { to: "/admin/nhan-vien", label: "Bác sĩ và y tá", icon: UserCog },
      ],
    },
    {
      group: "Nội dung",
      items: [
        { to: "/admin/tin-tuc", label: "Tin tức", icon: Newspaper },
        { to: "/admin/danh-gia", label: "Đánh giá", icon: Star },
      ],
    },
  ];

  return (
    <PortalShell
      name="Trang quản trị"
      nav={nav}
      roles={["admin"]}
      deniedTitle="Trang này chỉ dành cho quản trị viên"
      headerActions={<AdminNotificationBell />}
    />
  );
}
