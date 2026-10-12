# 02 — Bốn cam kết

> Khối ngay dưới hero. Dễ nhất, nên làm đầu tiên.

---

Dựng component FourPromises — bốn cột ngang, mỗi cột một icon line, một tiêu
đề ngắn và một câu giải thích.

Nội dung chính xác:
1. Bác sĩ theo suốt ca — "Một bác sĩ phụ trách bé cưng từ lúc khám tới lúc
   xuất viện, không chuyển tay giữa chừng."
2. Xét nghiệm tại chỗ — "Máy xét nghiệm máu, siêu âm và X-quang đặt ngay tại
   phòng khám, có kết quả trong ngày."
3. Giá công khai trước — "Bảng giá hiển thị trên web. Phát sinh ngoài dự kiến
   đều được gọi xác nhận trước khi làm."
4. Trợ lý ảo 24/7 — "Hỏi về dịch vụ, giá và giờ mở cửa bất cứ lúc nào, trả lời
   dựa trên dữ liệu thật của phòng khám."

Icon lucide-react: UserCheck, Microscope, Receipt, MessageCircle.
Icon 28px, màu accent, nằm trên tiêu đề.

Bố cục: grid 4 cột desktop, 2 cột tablet, 1 cột mobile. Không bo thẻ, không
viền, không đổ bóng — đây là khối thông tin chứ không phải thẻ.

Chuyển động: bốn cột hiện dần so le, mỗi cột cách nhau 80ms, dùng
IntersectionObserver threshold 0.25 và chỉ chạy một lần. Trạng thái nghỉ là
đã hiện đầy đủ.
