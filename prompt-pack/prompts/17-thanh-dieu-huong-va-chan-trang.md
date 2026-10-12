# 17 — Thanh điều hướng và chân trang

> Khung chung của mọi trang.

---

Dựng Header và Footer.

Header: dính đầu trang, nền bg mờ 88% kèm backdrop-blur, viền dưới 1px line.
- Logo "PetCare Clinic" bên trái
- Menu giữa, ĐÚNG NĂM mục: Trang chủ · Về chúng tôi · Dịch vụ · Đặt lịch ·
  Yêu thích
- Bên phải: nút chuyển sáng tối, icon trái tim có số đếm dịch vụ yêu thích,
  nút "Đăng nhập". Khi đã đăng nhập thì đổi thành avatar có menu thả xuống:
  Thông tin cá nhân · Thú cưng của tôi · Lịch hẹn của tôi · Cài đặt · Đăng xuất
- Mục đang ở được tô nền accentSoft và chữ đậm hơn
- Mobile dưới 768px: menu thu vào nút hamburger, mở ra dạng tấm trượt từ phải

Footer: nền surface, viền trên 1px line.
- Cột 1: tên và một câu "Phòng khám thú cưng với đội ngũ bác sĩ tận tâm, trang
  thiết bị hiện đại và trợ lý ảo hỗ trợ bạn 24/7."
- Cột 2 "Liên kết": Dịch vụ · Về chúng tôi · Đặt lịch hẹn · Dịch vụ yêu thích
- Cột 3 "Chi nhánh": 120 Nguyễn Trãi, Thanh Xuân, Hà Nội · 1900 6868 ·
  08:00 – 20:00 mỗi ngày
- Cột 4: công tắc "Giảm hiệu ứng chuyển động", lưu lựa chọn vào localStorage
  và thêm class reduce-motion vào thẻ html
- Dòng cuối: "© 2026 PetCare Clinic. Mọi quyền được bảo lưu."

Chuyển động: số đếm trên icon trái tim nảy nhẹ 120ms mỗi khi tăng. Menu mobile
trượt vào 200ms. Không có hiệu ứng nào khác ở header và footer.
