# 07 — Bảng giá nhanh và cảm nhận khách hàng

> Hai khối gộp một prompt vì cùng dạng.

---

Dựng hai component.

A. QuickPricing — bảng giá rút gọn.
- H2: "Giá rõ ràng ngay từ đầu"
- Mô tả: "Giá thay đổi theo cân nặng của bé, không theo giống và không theo
  thời điểm. Bảng dưới là mức cho chó mèo dưới 10kg."
- Sáu dòng: Khám tổng quát 250.000đ · Tiêm phòng 180.000đ · Tắm gội 200.000đ ·
  Xét nghiệm máu 350.000đ · Siêu âm ổ bụng 400.000đ · Triệt sản 1.200.000đ
- Dòng cuối: "Bé trên 10kg hoặc cần thêm dịch vụ phát sinh, chúng tôi gọi báo
  giá trước khi thực hiện."
- Liên kết: "Xem bảng giá đầy đủ" → /dich-vu
- Chuyển động: số giá đếm từ 0 lên giá trị thật trong 400ms khi vào khung nhìn.

B. Testimonials — ba lời kể.
1. "Mochi bị viêm da hơn một tháng không khỏi. Bác sĩ Dương làm xét nghiệm ngay
   hôm đó và đổi phác đồ, một tuần sau là đỡ hẳn." — Chị Hà, chủ bé Mochi ·
   Khám da liễu
2. "Đặt lịch xong là có mail, đến nơi không phải chờ. Trước đi chỗ khác toàn gọi
   điện rồi vẫn phải xếp hàng." — Anh Tuấn, chủ bé Bơ · Tiêm phòng
3. "Bé nhà mình 9 tuổi rồi, đi khám định kỳ ở đây vì xem lại được hết hồ sơ
   cũ." — Chị Linh, chủ bé Sushi · Chăm sóc bé cao tuổi
- Bố cục: ba thẻ ngang desktop, vuốt ngang mobile. KHÔNG tự động chạy.
- Chuyển động: hiện dần so le khi vào khung nhìn.
