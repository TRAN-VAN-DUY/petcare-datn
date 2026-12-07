# Thú Cưng

Hệ thống quản lý dịch vụ chăm sóc và đặt lịch khám thú cưng, tích hợp trợ lý ảo (đồ án tốt nghiệp).

Bản đang chạy: https://thu-cung-4amj.onrender.com

| Thư mục | Nội dung |
| --- | --- |
| [backend/](backend/) | API NodeJS (Express, MVC), MySQL, Socket.IO |
| [src/](src/) (thư mục gốc) | Giao diện ReactJS (TanStack Start, Vite), Tailwind CSS; gọi backend qua REST API |

## Dịch vụ bên ngoài

Tất cả đều dùng gói miễn phí.

| Việc | Dịch vụ | Ghi chú |
| --- | --- | --- |
| Đăng nhập | Google Identity Services | Đăng nhập bằng tài khoản Google, không có mật khẩu riêng |
| Chatbot | Gemini (`gemini-3.8-flash`) | Bot chậm quá 20 giây hoặc bị lỗi thì chuyển sang y tá |
| Thanh toán QR | SePay + tài khoản MB | Tiền vào là SePay báo về qua webhook, hệ thống tự đánh dấu đã thanh toán. Vẫn giữ payOS để dùng khi cần |
| Gửi email | Gmail SMTP (chạy trên máy), Brevo (trên Render) | Render bản miễn phí chặn cổng SMTP |
| Lưu ảnh | Cloudinary (trên Render), thư mục `backend/uploads` (trên máy) | Ảnh thú cưng, ảnh đại diện, ảnh dịch vụ, ảnh bìa bài viết |
| Chạy web | Render (Web Service) | Backend phục vụ luôn frontend đã build |
| Database | Aiven MySQL | Database `thu_cung_db` |
| Giữ server thức | UptimeRobot | Gọi `/health/db` mỗi 5 phút |

## Tính năng chính

- Khách: đặt lịch theo bác sĩ còn rảnh, thanh toán QR tự xác nhận, theo dõi hồ sơ khám, đánh giá dịch vụ sau khi khám, chuông thông báo, đọc tin tức.
- Bác sĩ, y tá: lịch làm việc, lịch hẹn, hồ sơ bệnh án, thu tiền tại quầy, tư vấn chat.
- Admin: quản lý tài khoản, dịch vụ, lịch bác sĩ, lịch hẹn, bài viết, đánh giá.
- Chatbot Gemini trả lời theo dữ liệu dịch vụ và thông báo của phòng khám; chuyển sang y tá khi cần.

## Tài liệu

- Backend: [backend/README.md](backend/README.md)
- Deploy backend lên Render + Aiven: [DEPLOY_RENDER.md](DEPLOY_RENDER.md)

## Tài liệu API (Swagger)

- Swagger UI: https://thu-cung-4amj.onrender.com/api-docs (chạy trên máy: http://localhost:4000/api-docs)
- File OpenAPI (import vào Postman, sinh code client): `/api-docs.json`

Đầu trang Swagger có hướng dẫn đăng nhập, Socket.IO và cách thử API bằng nút **Authorize**.

### Làm frontend khác dùng chung backend này

1. **Cho phép địa chỉ frontend mới:** thêm vào biến `CORS_ORIGINS` của backend, nhiều địa chỉ thì cách nhau bằng dấu phẩy. Ví dụ `http://localhost:3000,https://fe-moi.vercel.app`. Trên Render: **Environment → Edit**, rồi deploy lại.
2. **Cho phép đăng nhập Google:** thêm cùng địa chỉ đó vào **Authorized JavaScript origins** của OAuth Client trên Google Cloud. Gmail dùng để thử phải có trong **Test users**.
3. **Đăng nhập:** frontend dùng cùng Google Client ID, gửi Google ID token lên `POST /api/auth/google`. Lưu `data.token` và gửi header `Authorization: Bearer <token>` ở mọi lần gọi. Nếu frontend khác tên miền với backend thì không dùng cookie được, vì trình duyệt hay chặn cookie bên thứ ba.
4. **Socket.IO** (chuông, chat): `io('<địa chỉ backend>', { auth: { token } })`.
5. **Khách vãng lai chat:** lưu `data.guestKey` từ `POST /api/chat/conversations` và gửi header `X-Guest-Key` ở các lần sau.

Frontend trong repo này làm đúng theo các bước trên: lưu token và gửi header `Authorization: Bearer`. Thông báo và chat hỏi lại API định kỳ thay cho Socket.IO.

Token trả về trong `data.token` thì JavaScript đọc được, nên frontend mới phải chống XSS cẩn thận: không chèn HTML từ dữ liệu người dùng, không nạp script lạ.

## Chạy frontend

```bash
npm install
npm run dev
```

Địa chỉ backend và Google Client ID đặt trong `.env` ở thư mục gốc:

| Biến | Ví dụ |
| --- | --- |
| `VITE_API_BASE_URL` | `https://thu-cung-4amj.onrender.com/api` hoặc `http://localhost:4000/api` |
| `VITE_GOOGLE_CLIENT_ID` | Cùng Client ID với backend |

Địa chỉ frontend (ví dụ `http://localhost:8080`) phải có trong `CORS_ORIGINS` của backend và trong Authorized JavaScript origins trên Google Cloud.

## Lệnh backend

Cài một lần: `npm run backend:install`. Chạy backend từ thư mục gốc: `npm run backend:dev`.


Chạy trong thư mục `backend/`:

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Chạy backend ở cổng 4000, tự khởi động lại khi sửa code |
| `npm run db:init` | Tạo database, các bảng và dịch vụ mẫu |
| `npm run db:seed-demo` | Xóa dữ liệu cũ, tạo dữ liệu demo |
| `npm run test:e2e` | Kiểm thử toàn bộ API (backend phải đang chạy) |
| `npm run mail:test -- <email>` | Gửi thử một email |
| `npm run chatbot:test -- "<câu hỏi>"` | Hỏi thử chatbot Gemini |
