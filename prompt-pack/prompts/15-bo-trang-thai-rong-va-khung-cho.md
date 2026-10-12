# 15 — Bộ trạng thái rỗng và khung chờ

> Nhóm bị quên nhiều nhất.

---

Dựng hai component dùng lại toàn site.

A. EmptyState — props: image, title, description, actionLabel, actionHref.
Bố cục canh giữa, ảnh 160px, tiêu đề font display 17px, mô tả màu muted,
một nút. Viền đứt nét 1px màu line, bo 14px, padding 34px 20px.

Năm bộ nội dung có sẵn, ảnh trong /public/images:
1. rong-01-chua-co-thu-cung — "Bạn chưa thêm bé cưng nào" / "Thêm hồ sơ cho bé
   để chúng tôi biết cần chuẩn bị gì." / "Thêm bé cưng"
2. rong-02-chua-co-lich-hen — "Bạn chưa có lịch hẹn nào sắp tới" / "Đặt lịch để
   chúng tôi chuẩn bị sẵn cho bé." / "Đặt lịch cho bé cưng"
3. rong-03-yeu-thich-trong — "Chưa có dịch vụ nào được lưu" / "Bấm biểu tượng
   trái tim ở bất kỳ dịch vụ nào để lưu lại đây." / "Xem tất cả dịch vụ"
4. rong-04-khong-tim-thay — "Không có dịch vụ nào khớp" / "Thử bỏ bớt bộ lọc,
   hoặc xem toàn bộ 12 dịch vụ." / "Xoá bộ lọc"
5. rong-05-chua-co-benh-an — "Bé chưa có lần khám nào" / "Sau buổi khám đầu
   tiên, ghi chú của bác sĩ sẽ xuất hiện ở đây." / "Đặt lịch khám"

B. Skeleton — khung chờ lấp lánh.
background: linear-gradient(90deg, line 25%, surface 37%, line 63%)
background-size: 400% 100%, animation 1.5s ease infinite dịch background-position.
Dựng sẵn ba biến thể: SkeletonServiceCard, SkeletonAppointmentRow,
SkeletonPetCard — mỗi cái dựng đúng hình dạng nội dung thật sắp hiện.
Dùng khung chờ thay cho spinner ở mọi danh sách.
