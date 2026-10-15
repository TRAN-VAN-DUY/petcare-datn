# 11 — Trang chi tiết dịch vụ

> Trang kiểu trang sản phẩm. Hiện chưa có.

---

Dựng trang /dich-vu/[slug] — chi tiết một dịch vụ.

Bố cục trên cùng: hai cột, trái 1.15fr thư viện ảnh, phải 1fr hộp đặt lịch
dính (sticky top 16px). Dưới 900px chuyển thành một cột.

Cột trái — thư viện ảnh:
- Ảnh lớn tỉ lệ 4:3, bo 16px, nhãn góc trái trên nếu có
- Bốn ảnh nhỏ vuông bên dưới, bấm để đổi ảnh lớn, ảnh đang chọn viền accent

Cột phải — hộp đặt lịch:
- Nhãn nhóm dịch vụ in hoa màu accent
- H1 tên dịch vụ
- Dòng meta: 5 sao + điểm + "1.840 lượt đặt" + "284 đánh giá"
- Hộp giá nền accentSoft: giá lớn font display 30px màu accent, giá gốc gạch
  ngang, phần trăm giảm màu danger, dòng chú thích
  "Đã gồm công khám · chưa gồm thuốc và vật tư"
- Bốn dòng thông tin có icon:
  "30 phút · hệ thống dùng con số này để tìm bác sĩ rảnh đủ lâu"
  "Áp dụng cho chó và mèo mọi độ tuổi"
  "Kết quả và ghi chú được lưu vào hồ sơ bệnh án của bé"
  "Nhận lịch thứ Hai đến thứ Bảy, 08:00 – 16:00"
- Hai nút: nút vuông 48px chứa trái tim, và nút "Đặt lịch dịch vụ này" chiếm
  phần còn lại
- Dòng trấn an dưới nút: "Bạn chọn bé cưng, ngày giờ và bác sĩ ở bước tiếp
  theo. Chưa trừ tiền ở bước này."

KHÔNG có chọn cân nặng. Mỗi dịch vụ một giá duy nhất.

Bốn tab bên dưới: Mô tả · Quy trình · Trước khi đến · Đánh giá (284)
- Mô tả: hai đoạn văn + danh sách "Nên đặt khi nào"
- Quy trình: danh sách có số thứ tự tròn màu accentSoft, mỗi bước có tiêu đề
  kèm thời lượng và một dòng mô tả
- Trước khi đến: một khối cảnh báo viền trái màu warn, rồi hai mục hỏi đáp
- Đánh giá: danh sách, mỗi mục có avatar chữ cái, tên, bé cưng và ngày, nội dung

Hai khối cuối trang:
- "Bác sĩ có thể thực hiện" — 4 thẻ bác sĩ, kèm dòng "Bạn chọn bác sĩ ở bước
  đặt lịch, sau khi đã chọn ngày và khung giờ."
- "Thường được đặt cùng" — 4 thẻ dịch vụ liên quan, bấm vào đi sang trang đó

Thanh dính đáy trên mobile: giá, nút trái tim, nút Đặt lịch.

Chuyển động: ảnh lớn nghiêng theo con trỏ tối đa 6 độ, phần còn lại của trang
giữ phẳng. Đổi tab không có hiệu ứng trượt, chỉ đổi nội dung.
