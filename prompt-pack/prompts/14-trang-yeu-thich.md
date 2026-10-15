# 14 — Trang yêu thích

> Trang ngắn, một việc duy nhất.

---

Dựng trang /yeu-thich.

Yêu cầu đăng nhập, dùng luồng chặn ở prompt 12.

Nội dung:
- H1 "Dịch vụ yêu thích"
- Mô tả "Tích chọn những dịch vụ muốn đặt lần này. Danh sách vẫn được giữ lại
  sau khi bạn đặt xong, để dùng tiếp cho bé khác."
- Mỗi dòng: checkbox, ảnh nhỏ 64px, tên, thời lượng, giá, nút xoá
- Thanh tổng kết: cột phải trên desktop, dính đáy trên mobile
  "Đã chọn 3 dịch vụ · Tổng 150 phút · Tạm tính 850.000đ"
  nút "Đặt lịch với các dịch vụ này"
- Chưa tích gì: nút mờ kèm dòng "Chọn ít nhất một dịch vụ để đặt lịch."

Trạng thái rỗng: ảnh /public/images/rong-03-yeu-thich-trong.png,
"Chưa có dịch vụ nào được lưu", "Bấm biểu tượng trái tim ở bất kỳ dịch vụ nào
để lưu lại đây và đặt lịch sau.", nút "Xem tất cả dịch vụ", và bên dưới là ba
thẻ dịch vụ được đặt nhiều nhất.

Chuyển động: dòng bị xoá trượt sang trái rồi thu chiều cao về 0 trong 200ms,
kèm nút Hoàn tác hiện 5 giây. Tổng tiền đếm lên xuống khi tích hoặc bỏ tích.
