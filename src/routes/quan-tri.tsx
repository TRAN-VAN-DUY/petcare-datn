import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/FE/hooks/useAuth";

/**
 * Đường dẫn cũ của khu nhân viên. Chức năng đã tách thành /bac-si, /y-ta và /admin,
 * nên trang này chỉ chuyển người dùng tới đúng cổng theo vai trò.
 */
export const Route = createFileRoute("/quan-tri")({
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  component: StaffRedirect,
});

function StaffRedirect() {
  const { loading, hasRole } = useAuth();
  if (loading) return null;
  if (hasRole("admin")) return <Navigate to="/admin" replace />;
  if (hasRole("doctor")) return <Navigate to="/bac-si" replace />;
  if (hasRole("nurse")) return <Navigate to="/y-ta" replace />;
  return <Navigate to="/dang-nhap" replace />;
}
