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

## Kiến trúc

Mỗi request đi qua 4 lớp, lớp trên chỉ gọi lớp ngay dưới nó:

| Lớp | Thư mục | Nhiệm vụ |
| --- | --- | --- |
| Routes | `src/routes/index.js` | Khai báo đường dẫn, gắn middleware đăng nhập và phân quyền, trỏ tới controller |
| Controllers | `src/controllers/` | Đọc `req` (params, query, body, user), gọi service, trả `ok(res, …)` / `created(res, …)` |
| Services | `src/services/` | Toàn bộ nghiệp vụ: kiểm tra dữ liệu, quyền sở hữu, gom dữ liệu; báo lỗi bằng `badRequest`, `notFound`, `forbidden`, `conflict` |
| Models | `src/models/` | Chỉ chứa câu SQL (mysql2) |

Service chia theo miền nghiệp vụ: `userService` (khách, nhân viên, hồ sơ), `petService`, `catalogService` (dịch vụ khám, loại dịch vụ),
`appointmentService`, `availabilityService`, `scheduleService` (giờ làm bác sĩ), `leaveService`, `paymentService`, `reviewService`,
`favoriteService`, `contentService` (bài viết, nội dung trang), `homeService`, `notificationService`, `chatService`, `authService`…
Service không nhận `req`/`res`, nên gọi lại được từ chỗ khác (socket, script).

Kiểm tra quy tắc phân lớp (không cần MySQL):

```bash
npm run check:layers
```

Lệnh báo lỗi (mã thoát 1) nếu controller import `models/`, route import `models/` hoặc `services/`,
service import `controllers/`, model import `services/` hoặc `controllers/`.

## Đăng nhập

Theo cơ chế của `wc-vote/voting-backend`:
1. Frontend gửi Google ID token lên `POST /api/auth/google`.
2. Server kiểm tra token với Google, rồi tìm tài khoản theo `google_id`, không có thì theo email; chưa có tài khoản thì tạo mới.
3. Server hủy các phiên cũ, tạo JWT 7 ngày, lưu vào `session_tokens` và trả về trong cookie HttpOnly `sessionToken`.

Kiểm tra phiên: `GET /api/auth/check-login`. Đăng xuất: `POST /api/auth/logout`.
