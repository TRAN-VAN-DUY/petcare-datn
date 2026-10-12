# 10 — Lưới dịch vụ và bộ lọc

> Trang /dich-vu. Đang lỗi hiện 0 dịch vụ, prompt này dựng lại.

---

Dựng trang /dich-vu — lưới dịch vụ kiểu sàn thương mại điện tử.

Đầu trang:
- H1: "Dịch vụ và bảng giá"
- Mô tả: "Giá hiển thị áp dụng cho chó mèo dưới 10kg. Chọn dịch vụ bạn cần, lưu
  vào yêu thích rồi đặt lịch một lần cho cả nhóm."

Thanh lọc dính ở đầu trang khi cuộn, gồm:
- Ô tìm theo tên dịch vụ, có icon kính lúp
- Select khoảng giá: Mọi mức giá / Dưới 200.000đ / 200.000–400.000đ /
  400.000–800.000đ / Trên 800.000đ
- Select sắp xếp: Phổ biến nhất / Giá thấp đến cao / Giá cao đến thấp /
  Thời lượng ngắn nhất
- Hàng chip nhóm dịch vụ: Tất cả · Khám và điều trị · Phòng bệnh ·
  Xét nghiệm và chẩn đoán · Làm đẹp và chăm sóc · Phẫu thuật

Dòng kết quả: "Đang hiện {n} dịch vụ" và "Đã lưu {m} dịch vụ vào yêu thích".

Lưới: grid auto-fill minmax(230px, 1fr), gap 14px, dùng ServiceCard ở prompt 09.

Dữ liệu 12 dịch vụ, mỗi dịch vụ MỘT giá cố định:
Khám tổng quát 250.000đ 30p · Khám da liễu 320.000đ 40p ·
Khám tiêu hoá 320.000đ 40p · Tiêm phòng 180.000đ 15p ·
Tẩy giun và phòng ve rận 150.000đ 15p (giá gốc 180.000đ) ·
Xét nghiệm máu tổng quát 350.000đ 45p · Siêu âm ổ bụng 400.000đ 30p ·
Chụp X-quang 300.000đ 30p · Tắm gội và cắt tỉa 200.000đ 60p (gốc 250.000đ) ·
Chăm sóc răng miệng 750.000đ 60p · Triệt sản 1.200.000đ 90p ·
Chăm sóc bé cao tuổi 900.000đ 90p (gốc 1.100.000đ)

Thanh tổng kết dính đáy màn hình khi đã chọn ít nhất một dịch vụ:
"{n} dịch vụ đã chọn · {tổng} phút · tạm tính {tổng tiền}" và nút
"Đặt lịch với dịch vụ đã chọn".

Trạng thái rỗng khi lọc không ra kết quả: ảnh
/public/images/rong-04-khong-tim-thay.png, tiêu đề "Không có dịch vụ nào khớp",
mô tả "Thử bỏ bớt bộ lọc, hoặc xem toàn bộ 12 dịch vụ của phòng khám.", nút
"Xoá bộ lọc".

Chuyển động: thẻ sắp xếp lại mượt 200ms khi đổi bộ lọc, KHÔNG để thẻ biến mất
đột ngột. Lưới hiện dần so le 80ms khi tải lần đầu.
