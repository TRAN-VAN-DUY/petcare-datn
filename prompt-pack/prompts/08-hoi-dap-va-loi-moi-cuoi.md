# 08 — Hỏi đáp và lời mời cuối

> Accordion năm câu, câu đầu mở sẵn.

---

Dựng component FaqAndCta.

Phần A — năm câu hỏi dạng accordion, câu đầu mở sẵn:
1. "Tôi có phải đăng nhập mới xem được giá không?" — "Không. Bảng giá, chi tiết
   dịch vụ và thông tin bác sĩ mở cho tất cả. Chỉ khi lưu dịch vụ vào yêu thích
   hoặc đặt lịch mới cần đăng nhập, vì hệ thống cần biết đang làm việc với bé
   cưng nào của bạn."
2. "Một lần đặt lịch được mấy bé?" — "Một bé. Xong bé thứ nhất, bạn quay lại
   chọn dịch vụ và đặt tiếp cho bé thứ hai."
3. "Tôi chọn được bác sĩ không?" — "Được. Sau khi chọn ngày giờ, hệ thống hiện
   danh sách bác sĩ còn trống trọn khung giờ đó để bạn chọn."
4. "Hủy lịch thế nào?" — "Vào Lịch hẹn của tôi, chọn lịch cần hủy. Nên hủy
   trước giờ hẹn để nhường chỗ cho khách khác."
5. "Thanh toán bằng cách nào?" — "Quét mã QR khi đặt lịch, hoặc trả tại quầy
   sau khi làm xong dịch vụ."

Phần B — dải mời cuối trang:
- H2: "Bé cưng nhà bạn đến lịch khám chưa?"
- Nút: "Đặt lịch ngay" → /dat-lich
- Nền: quầng sáng trôi giống hero nhưng opacity thấp hơn, 0.4.

Chuyển động accordion: dùng grid-template-rows 0fr → 1fr với transition 200ms,
KHÔNG dùng max-height. Mũi tên xoay 180 độ. Dùng thẻ details/summary gốc hoặc
button với aria-expanded, không dùng div thuần.
