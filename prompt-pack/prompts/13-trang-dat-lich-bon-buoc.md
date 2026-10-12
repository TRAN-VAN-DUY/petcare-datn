# 13 — Trang đặt lịch bốn bước

> Trang quan trọng nhất, và phải yên tĩnh nhất.

---

Dựng trang /dat-lich — wizard bốn bước.

KHÔNG dùng hiệu ứng 3D, parallax hay nền động ở trang này. Chỉ dùng chuyển
động phản hồi thao tác.

Thanh bước dính đầu trang: Dịch vụ → Bé cưng → Ngày và giờ → Bác sĩ → Xác nhận.
Bước đã xong hiện dấu tích và bấm quay lại sửa được. Vạch tiến độ chạy sang
bước kế tiếp trong 250ms. Nội dung bước trượt ngang 24px khi đổi bước.

Bước 1 — Dịch vụ:
- H2 "Bé cưng cần dùng dịch vụ nào?"
- Mô tả "Chọn một hoặc nhiều dịch vụ. Chúng tôi sẽ cộng tổng thời lượng để tìm
  bác sĩ rảnh đủ lâu."
- Dịch vụ đến từ trang Yêu thích thì đã tích sẵn
- Dòng tổng: "Đã chọn 3 dịch vụ · 150 phút · 850.000đ", số đếm lên xuống 300ms

Bước 2 — Bé cưng:
- H2 "Đặt lịch cho bé nào?"
- Mô tả "Mỗi lịch hẹn dành cho một bé cưng. Nếu có hai bé cùng đi, bạn đặt xong
  bé thứ nhất rồi quay lại đặt tiếp cho bé thứ hai."
- Thẻ bé cưng: ảnh, tên, loài và giống, tuổi, cân nặng gần nhất
- Thẻ cuối danh sách: "+ Thêm bé cưng mới"
- Trạng thái rỗng: ảnh /public/images/rong-01-chua-co-thu-cung.png,
  "Bạn chưa thêm bé cưng nào. Thêm hồ sơ cho bé để chúng tôi biết cần chuẩn bị
  gì.", nút "Thêm bé cưng"
- Thẻ được chọn: viền accent chạy quanh một vòng rồi dừng

Bước 3 — Ngày và giờ:
- H2 "Bạn tiện đến lúc nào?"
- Mô tả "Phòng khám nhận lịch từ thứ Hai đến thứ Bảy, 08:00 – 16:00."
- Lưới khung giờ, hiện lần lượt theo hàng cách nhau 40ms
- Khung giờ không đủ tổng thời lượng thì làm mờ kèm chú thích
  "Không đủ 150 phút liên tục trước giờ đóng cửa."

Bước 4 — Bác sĩ:
- H2 "Chọn bác sĩ phụ trách"
- Mô tả "Đây là những bác sĩ còn trống trọn khung giờ bạn chọn. Nếu muốn khám
  với một bác sĩ khác, hãy thử đổi sang khung giờ gần đó."
- Không còn ai rảnh: "Khung giờ này đã kín. Chọn giúp chúng tôi một khung giờ
  khác nhé." kèm nút "Chọn lại giờ"

Xác nhận: bảng tóm tắt dính bên phải từ bước 1, đến bước cuối thành nội dung
chính. Chọn thanh toán QR ngay hoặc trả tại quầy.
Màn hình thành công: "Đã đặt lịch cho bé Mochi lúc 9:00 thứ Ba 06/10 với
BS. Minh Anh. Email xác nhận đã gửi tới {email}." Hình minh hoạ vẽ nét 600ms
rồi dừng. Không pháo giấy, không âm thanh.
