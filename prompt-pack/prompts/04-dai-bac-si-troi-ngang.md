# 04 — Dải bác sĩ trôi ngang

> Marquee dừng khi rê chuột.

---

Dựng component DoctorMarquee — dải thẻ bác sĩ trôi ngang vô tận.

Tiêu đề: "Những người chăm sóc bé cưng"
Mô tả: "Tất cả bác sĩ tại PetCare đều là bác sĩ thú y đa khoa. Khác biệt nằm ở
số năm kinh nghiệm và ca bệnh từng làm nhiều."

Dữ liệu 6 bác sĩ, ảnh /public/images/bacsi-01…bacsi-06:
- BS. Nguyễn Minh Anh — 12 năm — Nội tổng quát và chăm sóc thú cưng cao tuổi
- BS. Trần Hải Đăng — 8 năm — Ngoại khoa, đã thực hiện hơn 600 ca triệt sản
- BS. Lê Thuỳ Dương — 6 năm — Da liễu và dị ứng ở chó mèo lông dài
- BS. Phạm Quốc Bảo — 10 năm — Chẩn đoán hình ảnh, siêu âm tim
- BS. Vũ Khánh Linh — 9 năm — Chỉ nhận ca mèo, khám chậm để bé bớt sợ
- BS. Đỗ Nhật Nam — 9 năm — Răng miệng và gây mê

Mỗi thẻ: ảnh vuông, tên, số năm, một dòng thế mạnh, nút "Đặt lịch với bác sĩ".

Chuyển động:
1. Nhân đôi danh sách trong DOM, track dùng width max-content và
   animation slide 28s linear infinite dịch translateX(-50%).
2. animation-play-state: paused khi hover vào dải.
3. Thẻ được hover nghiêng nhẹ theo con trỏ tối đa 10 độ và đổ bóng sâu hơn.
4. Hai mép dải làm mờ bằng mask-image linear-gradient.
5. Tắt hoàn toàn animation dưới prefers-reduced-motion.
