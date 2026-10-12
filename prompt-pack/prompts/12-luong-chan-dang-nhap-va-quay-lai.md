# 12 — Luồng chặn đăng nhập và quay lại

> Dùng chung cho mọi điểm chặn.

---

Dựng luồng yêu cầu đăng nhập, dùng chung cho toàn site.

Điểm chặn: menu Yêu thích · menu Đặt lịch · nút "Đặt lịch ngay" ở hero ·
nút Đặt lịch và nút trái tim trên thẻ dịch vụ · nút Đặt lịch ở trang chi tiết.

Hành vi bốn bước:
1. Hiện thông báo nổi ở giữa trên màn hình, trượt xuống 200ms:
   "Bạn cần đăng nhập để xem dịch vụ yêu thích." hoặc
   "Bạn cần đăng nhập để đặt lịch cho bé cưng."
2. Sau 1 giây tự điều hướng sang /dang-nhap. Lưu đường dẫn đích vào
   sessionStorage key "returnTo".
3. Trang đăng nhập hiện dòng ngữ cảnh ngay dưới tiêu đề:
   "Đăng nhập xong, bạn sẽ quay lại trang Dịch vụ yêu thích."
4. Đăng nhập hoặc đăng ký thành công thì điều hướng về đúng returnTo rồi xoá
   key. Nếu không có returnTo thì về trang chủ.

Trang /dang-nhap:
- Hai tab Đăng nhập / Đăng ký, chuyển tab trượt ngang 200ms
- Nút "Tiếp tục với Google" đặt TRÊN form email, có gạch ngang "hoặc dùng email"
- Form đăng ký: họ tên, email, số điện thoại, địa chỉ, mật khẩu, xác nhận mật
  khẩu. Email là định danh, ghi chú rõ không đổi được sau này.
- Dòng dưới form: "Chúng tôi cần email để gửi xác nhận lịch hẹn và nhắc lịch
  cho bé cưng."
- Lỗi hiện ngay dưới ô nhập, ô rung ngang một nhịp nhỏ 120ms.

Lưu ý: KHÔNG làm mờ hay khoá các nút ở trang dịch vụ khi chưa đăng nhập.
Người dùng chỉ gặp yêu cầu đăng nhập đúng lúc họ thực sự muốn làm gì đó.
