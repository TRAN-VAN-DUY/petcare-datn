# 01 — Hero trang chủ

> Khối nặng nhất. Dựng sau cùng.

---

Dựng component Hero cho trang chủ PetCare.

Bố cục: canh giữa theo chiều ngang, cao theo nội dung chứ KHÔNG dùng
min-h-screen. Nền là quầng sáng trôi, phía trên là chữ, hai bên là các thẻ
ảnh thú cưng bay lơ lửng.

Nội dung chính xác:
- Nhãn nhỏ phía trên: "Trợ lý ảo thông minh hỗ trợ 24/7"
- H1: "Chăm sóc bé cưng như người thân trong nhà"
  ("như người thân" tô màu accent)
- Mô tả: "Đặt lịch khám, spa, tiêm phòng và theo dõi hồ sơ bệnh án của thú
  cưng trên một nền tảng duy nhất."
- Nút chính: "Đặt lịch ngay" → /dat-lich
- Nút phụ: "Xem bảng giá dịch vụ" → /dich-vu
- Ba số liệu: 12+ năm kinh nghiệm · 20.148 lượt khám mỗi năm · 4,9/5 đánh giá

Ảnh: 6 thẻ ảnh thú cưng rải quanh phần chữ, dùng /public/images/dv-01…dv-06
tạm thời, bo góc 16px, kích thước khác nhau từ 140px đến 220px.

Chuyển động:
1. Nền quầng sáng: ba hình tròn blur(42px), ba màu accent / #4FD8E0 / #8CA0FF,
   mỗi hình một keyframe riêng 11s, 13s, 16s ease-in-out infinite alternate.
2. H1 hiện theo từng từ: mỗi từ bọc trong span overflow-hidden, chữ bên trong
   translateY(105%) rồi về 0, transition 600ms cubic-bezier(.16,1,.3,1),
   delay mỗi từ cách nhau 55ms.
3. Thẻ ảnh nghiêng theo con trỏ: perspective(680px), rotateX và rotateY tối đa
   8 độ, mỗi thẻ một hệ số khác nhau để tạo lớp sâu. Tắt trên màn hình dưới
   768px, chỉ giữ hiệu ứng trôi nhẹ tuần hoàn.
4. Ba số liệu đếm từ 0 lên giá trị thật trong 950ms, easeOutCubic,
   font-variant-numeric: tabular-nums.

Mobile: thẻ ảnh giảm còn 3, xếp sau phần chữ, bỏ hiệu ứng theo con trỏ.
