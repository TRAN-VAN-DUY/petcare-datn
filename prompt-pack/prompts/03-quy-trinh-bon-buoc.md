# 03 — Quy trình bốn bước

> Khối duy nhất được đánh số, vì đây đúng là trình tự.

---

Dựng component BookingSteps — bốn bước đặt lịch, có đường kẻ dọc nối các bước
và vẽ dần theo tiến độ cuộn.

Tiêu đề khối: "Đặt lịch trong bốn bước"

Nội dung chính xác:
01 Chọn dịch vụ — "Chọn một hoặc nhiều dịch vụ, hệ thống cộng tổng thời lượng
   cho bạn."
02 Chọn bé cưng và khung giờ — "Mỗi lịch hẹn dành cho một bé. Chọn ngày và giờ
   bạn tiện đến."
03 Chọn bác sĩ còn trống — "Hệ thống chỉ hiện những bác sĩ rảnh trọn khung giờ
   đó, bạn không phải đoán."
04 Xác nhận và nhận email — "Thanh toán online bằng mã QR hoặc trả tại quầy.
   Email xác nhận gửi ngay sau đó."

Bố cục: desktop 4 cột ngang với đường kẻ ngang nối; mobile 1 cột dọc với
đường kẻ dọc bên trái.

Chuyển động: đường kẻ vẽ dần theo tỉ lệ cuộn qua khối, dùng scroll listener
passive và chỉ đổi scaleX hoặc scaleY. Số bước đang ở giữa khung nhìn tô màu
accent và phóng to nhẹ lên 1.06.
