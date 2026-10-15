# 09 — Thẻ dịch vụ — component dùng lại

> Làm chuẩn cái này trước, nó xuất hiện ở 4 trang.

---

Dựng component ServiceCard kiểu thẻ sản phẩm sàn thương mại điện tử.

Props: id, name, category, description, price, originalPrice, durationMinutes,
rating, bookedCount, petTypes, badge, imageUrl, isFavorite.

Bố cục trong thẻ, từ trên xuống:
1. Ảnh tỉ lệ 4:3, bo góc trên 14px.
   - Nhãn góc trái trên: "Đặt nhiều" nền warn / "Ưu đãi" nền danger /
     "Mới" nền accent. Tối đa MỘT nhãn mỗi thẻ.
   - Nút trái tim góc phải trên: tròn 34px, nền surface mờ 86%, viền line.
     Khi đã lưu: viền và fill màu danger.
2. Nhãn nhóm dịch vụ, in hoa 11px, màu muted.
3. Tên dịch vụ, font display 15.5px weight 600, tối đa 2 dòng.
4. Mô tả 12.5px màu muted, cắt 2 dòng bằng line-clamp.
5. Dòng đánh giá: icon sao màu warn + điểm + "1.840 lượt đặt".
6. Hai chip nhỏ: thời lượng và loài áp dụng.
7. Giá: giá hiện tại font display 18px màu accent, giá gốc gạch ngang bên cạnh
   nếu có. tabular-nums.
8. Nút "Đặt lịch" chiếm hết chiều ngang, nền accent.

Hành vi:
- Hover: thẻ nâng lên 3px, viền đổi sang accent, transition 150ms.
- Bấm trái tim: đổi trạng thái, thẻ tim phóng to 1.22 trong 220ms rồi về,
  hiện thông báo nổi "Đã lưu {tên} vào yêu thích.", số đếm trên thanh điều
  hướng nảy nhẹ.
- Chưa đăng nhập mà bấm trái tim hoặc Đặt lịch: KHÔNG làm mờ nút, không gắn ổ
  khoá. Chạy luồng chặn đăng nhập ở prompt 12.
- Trạng thái đang tải: khung chờ lấp lánh đúng hình dạng thẻ, không dùng spinner.
