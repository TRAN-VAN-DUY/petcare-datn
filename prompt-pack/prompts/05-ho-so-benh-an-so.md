# 05 — Hồ sơ bệnh án số

> Điểm bán hàng mạnh nhất, trang chủ hiện chưa nói.

---

Dựng component MedicalRecordFeature — hai cột: chữ bên trái, ảnh chụp màn hình
giao diện hồ sơ bên phải.

Nội dung chính xác:
- H2: "Cả đời bé cưng trong một hồ sơ"
- Mô tả: "Mỗi bé có một trang riêng: thông tin cơ bản, toàn bộ lịch hẹn đã đặt
  và ghi chú của bác sĩ ở từng lần khám."
- Ba gạch đầu dòng có icon check:
  "Xem lại chẩn đoán và cân nặng của mọi lần khám trước."
  "Biết bé đã tiêm mũi nào, còn thiếu mũi nào."
  "Bác sĩ mới đọc được toàn bộ tiền sử ngay khi bạn tới."
- Nút: "Xem thú cưng của tôi" → /thu-cung

Ảnh bên phải: /public/images/csvc-01-phong-kham.png làm tạm, bo góc 16px,
viền 1px màu line, đổ bóng nhẹ.

Chuyển động: ảnh hiện bằng clip-path inset(0 100% 0 0) chạy về inset(0),
transition 750ms cubic-bezier(.76,0,.24,1), kích hoạt bằng IntersectionObserver.
Cột chữ hiện dần so le 80ms mỗi dòng.

Mobile: một cột, ảnh xuống dưới chữ.
