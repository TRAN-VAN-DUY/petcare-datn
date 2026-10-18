# Thú Cưng – Backend

API cho hệ thống chăm sóc và đặt lịch khám thú cưng: NodeJS (Express, MVC), MySQL, Socket.IO.

## Chạy trên máy

Cần Node.js 22 trở lên và một server MySQL.

```bash
cp .env.example .env      # điền thông tin MySQL, GOOGLE_CLIENT_ID, JWT_SECRET, ADMIN_EMAIL…
npm install
npm run db:init           # tạo database, bảng và dữ liệu mẫu
npm run dev               # http://localhost:4000
npm run test:e2e          # (terminal khác) kiểm thử 39 bước luồng chính với MySQL thật, tự xóa dữ liệu test
```

Tài khoản Admin đầu tiên được tạo từ `ADMIN_EMAIL`. Người đó đăng nhập bằng Google với đúng email này.
Admin tạo tài khoản bác sĩ, y tá bằng email Google của họ trên trang quản trị.

Các dịch vụ bên ngoài (để trống thì phần tương ứng tắt):

| Biến | Dùng cho | Khi để trống |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID` | Đăng nhập Google | Không đăng nhập được |
| `SMTP_USER`, `SMTP_PASSWORD` | Gửi email qua Gmail (mật khẩu ứng dụng) | Email chỉ in ra log |
| `GEMINI_API_KEY` | Chatbot | Chat chuyển thẳng sang nhân viên |
| `PAYOS_*` | Mã QR thanh toán | Chỉ thanh toán tại quầy, y tá xác nhận tay |

Webhook payOS: khai báo `https://<domain>/api/payments/webhook` trong kênh thanh toán trên my.payos.vn.
Khi chạy local cần địa chỉ HTTPS công khai (ngrok hoặc Cloudflare Tunnel).

## Cấu trúc

```
src/
  config/       cấu hình, kết nối MySQL
  models/       truy vấn dữ liệu (M)
  controllers/  nhận request, trả response (C)
  routes/       khai báo API
  services/     nghiệp vụ: đăng nhập, đặt lịch, thanh toán, chat, email
  middlewares/  kiểm tra phiên, phân quyền, xử lý lỗi
  sockets/      Socket.IO cho chat
database/       schema.sql, seed.sql
```

## Đăng nhập

Theo cơ chế của `wc-vote/voting-backend`:
1. Frontend gửi Google ID token lên `POST /api/auth/google`.
2. Server kiểm tra token với Google, rồi tìm tài khoản theo `google_id`, không có thì theo email; chưa có tài khoản thì tạo mới.
3. Server hủy các phiên cũ, tạo JWT 7 ngày, lưu vào `session_tokens` và trả về trong cookie HttpOnly `sessionToken`.

Kiểm tra phiên: `GET /api/auth/check-login`. Đăng xuất: `POST /api/auth/logout`.
