# Hướng dẫn chạy thử trên máy (Ubuntu)

Làm lần lượt 7 bước. Bước 1–4 chỉ làm một lần.

| Bước | Việc | Thời gian |
| --- | --- | --- |
| 1 | Cài Node.js | 2 phút |
| 2 | Cài MySQL trên máy | 3 phút |
| 3 | Kết nối MySQL bằng DBeaver (để xem dữ liệu) | 2 phút |
| 4 | Tạo Google Client ID (để đăng nhập Google) | 5 phút |
| 5 | Cấu hình và chạy backend | 3 phút |
| 6 | Cấu hình và chạy frontend | 2 phút |
| 7 | Dùng thử | — |

---

## Bước 1. Cài Node.js

```bash
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash - && sudo apt-get install -y nodejs
```

Kiểm tra: `node -v` ra `v24...` là được.

## Bước 2. Cài MySQL trên máy

> DBeaver chỉ là công cụ **xem** database, không phải database. Cần cài MySQL server riêng.
> Không dùng các server công ty đang có trong DBeaver (adn, sspdb_production…).

```bash
sudo apt-get install -y mysql-server
```

Tạo tài khoản MySQL riêng cho đồ án: user `sangbx`, mật khẩu `123456`:

```bash
sudo mysql -e "CREATE USER 'sangbx'@'localhost' IDENTIFIED BY '123456'; GRANT ALL PRIVILEGES ON thu_cung.* TO 'sangbx'@'localhost'; FLUSH PRIVILEGES;"
```

## Bước 3. Kết nối bằng DBeaver (không bắt buộc)

1. Mở DBeaver, bấm **New Database Connection** (biểu tượng ổ cắm), chọn **MySQL**.
2. Điền các ô:

   | Ô | Giá trị |
   | --- | --- |
   | Host | `localhost` |
   | Port | `3306` |
   | Username | `sangbx` |
   | Password | `123456` |

3. Vào tab **Driver properties**, đặt `allowPublicKeyRetrieval` = `true` và `useSSL` = `false`. Thiếu bước này DBeaver báo lỗi **Public Key Retrieval is not allowed**.
4. Bấm **Test Connection**, rồi **Finish**.

Database `thu_cung` sẽ xuất hiện sau bước 5, khi chạy `npm run db:init`.

## Bước 4. Tạo Google Client ID

1. Vào https://console.cloud.google.com và tạo project mới, ví dụ `thu-cung`.
2. Vào **APIs & Services → OAuth consent screen** (màn hình xin quyền):
   - chọn **External**;
   - điền tên ứng dụng và email hỗ trợ;
   - lưu lại.
   - Ở mục **Test users** (hoặc **Audience**), thêm các Gmail bạn sẽ dùng để đăng nhập thử.
3. Vào **Credentials → Create credentials → OAuth client ID**:
   - **Application type:** chọn `Web application`.
   - **Authorized JavaScript origins:** thêm `http://localhost:5173` và `http://localhost`.
   - Bấm **Create**, rồi chép **Client ID** (dạng `xxxx.apps.googleusercontent.com`). Không cần Client secret.

## Bước 5. Chạy backend

```bash
cd backend
cp .env.example .env
```

Mở `backend/.env` và điền **tối thiểu** các dòng sau:

```ini
DB_USER=sangbx
DB_PASSWORD=123456
GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com
JWT_SECRET=<chuỗi ngẫu nhiên, tạo bằng lệnh: openssl rand -hex 32>
ADMIN_EMAIL=gmail-cua-ban@gmail.com
```

Các phần còn lại có thể để trống. Khi đó:

| Để trống | Hệ thống sẽ |
| --- | --- |
| `SMTP_*` / `BREVO_API_KEY` | Không gửi email, chỉ in nội dung ra log |
| `GEMINI_API_KEY` | Không có chatbot, chat chuyển thẳng sang nhân viên |
| `PAYMENT_PROVIDER`, `SEPAY_*`, `PAYOS_*` | Không có QR tự xác nhận, y tá xác nhận thanh toán bằng tay |
| `CLOUDINARY_URL` | Lưu ảnh tải lên vào thư mục `backend/uploads` (đã được git bỏ qua) |

Cách lấy các key này xem `tai_lieu/phan_tich/huong_dan_ky_thuat.md`. Kiểm tra nhanh sau khi điền:
- email: `npm run mail:test -- gmail-cua-ban@gmail.com`
- chatbot: `npm run chatbot:test -- "Giá tiêm phòng dại bao nhiêu?"`

Server chạy theo **giờ Việt Nam** (`Asia/Ho_Chi_Minh`) dù máy hay MySQL đặt múi giờ nào.

Sau đó chạy:

```bash
npm install
npm run db:init     # tạo database thu_cung, các bảng và 8 dịch vụ mẫu
npm run db:seed-demo  # (tùy chọn) xóa dữ liệu cũ, tạo dữ liệu demo: 5 bác sĩ, 3 y tá, 15 khách, 23 thú cưng, 18 dịch vụ, ~130 lịch hẹn
npm run dev         # backend chạy tại http://localhost:4000
```

Kiểm tra: mở http://localhost:4000/health, thấy `{"status":true}` là được. Tài liệu API (Swagger): http://localhost:4000/api-docs.
Muốn kiểm tra kỹ hơn, mở terminal khác và chạy `npm run test:e2e`; kết quả đúng là dòng "Tất cả kiểm tra đều đạt".

## Bước 6. Chạy frontend

Mở **terminal thứ hai**, vì terminal đầu vẫn đang chạy backend:

```bash
cd frontend
cp .env.example .env
```

Điền vào `frontend/.env`:

```ini
VITE_GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com
```

```bash
npm install
npm run dev         # mở http://localhost:5173
```

## Bước 7. Dùng thử

Nếu đã chạy `npm run db:seed-demo`, các tài khoản demo dùng email `@example.com` nên không đăng nhập Google được.
Muốn xem giao diện bác sĩ hoặc y tá có sẵn dữ liệu, đổi email của một tài khoản demo thành Gmail của bạn, ví dụ trong DBeaver:

```sql
UPDATE users SET email = 'gmail-thu-hai@gmail.com', google_id = NULL WHERE email = 'khoa.nguyen@example.com';
```

Đăng nhập bằng Gmail đó là thành BS. Nguyễn Minh Khoa. Chạy lại `npm run db:seed-demo` sẽ đưa mọi thứ về như ban đầu.

Mỗi vai trò cần **một Gmail khác nhau**. Dùng cửa sổ ẩn danh hoặc profile Chrome khác để đăng nhập cùng lúc.

1. **Admin:**
   - Đăng nhập bằng Gmail đã điền ở `ADMIN_EMAIL`.
   - Vào **Nhân viên**, tạo một bác sĩ và một y tá bằng hai Gmail khác. Ô vai trò chọn được cả Admin và Khách.
   - Nhập email đã có tài khoản thì form tự điền tên, số điện thoại, ảnh; bấm Lưu là đổi vai trò. Người đó cần đăng nhập lại.
2. **Khách:** đăng nhập bằng một Gmail khác nữa, rồi làm lần lượt:
   1. thêm thú cưng, bấm **Chọn ảnh** hoặc kéo thả ảnh vào khung (JPG, PNG, WebP, tối đa 2 MB);
   2. chọn dịch vụ;
   3. đặt lịch, chọn **Thanh toán tại quầy**.
3. **Y tá:** vào **Lịch hẹn**, check-in rồi bấm **Xác nhận thanh toán**.
4. **Bác sĩ:** mở lịch hẹn, ghi hồ sơ, tick hết dịch vụ rồi bấm **Hoàn thành**.
5. **Chat:**
   - Khách bấm biểu tượng chat ở góc màn hình, hỏi trợ lý AI hoặc bấm **Đặt lịch** để đặt lịch ngay trong khung chat.
   - Phòng khám không có nhân viên chat: câu hỏi về triệu chứng, thuốc, khiếu nại được chatbot hướng dẫn gọi hotline.

### Thử thanh toán QR thật (không bắt buộc)

Dùng SePay. Cách đăng ký và lấy key xem `tai_lieu/phan_tich/huong_dan_ky_thuat.md` mục 3.6.

1. Điền vào `backend/.env`:

   ```ini
   PAYMENT_PROVIDER=sepay
   SEPAY_ACCOUNT_NUMBER=<số tài khoản MB đã liên kết SePay>
   SEPAY_BANK=MBBank
   SEPAY_ACCOUNT_NAME=<TÊN CHỦ TÀI KHOẢN, in hoa không dấu>
   SEPAY_API_TOKEN=<API Token>
   SEPAY_WEBHOOK_API_KEY=<API Key đặt ở webhook>
   ```

2. Tắt backend (Ctrl+C) và chạy lại `npm run dev` để nạp cấu hình mới.
3. Đặt lịch, chọn **Thanh toán online**. Dùng app ngân hàng của **tài khoản khác** quét QR và chuyển đúng số tiền, giữ nguyên nội dung `TC<mã lịch hẹn>`.

Trên máy không cần ngrok. Webhook của SePay chỉ gọi tới server trên Render, nhưng khi trang thanh toán đang mở, backend ở máy cứ khoảng 5 giây lại dùng `SEPAY_API_TOKEN` hỏi SePay một lần. Thấy giao dịch khớp mã và số tiền là trang tự báo **Đã thanh toán**.

Không muốn chuyển tiền thật thì giả lập SePay gọi webhook, ví dụ cho lịch hẹn #129 giá 150.000đ:

```bash
curl -X POST localhost:4000/api/payments/sepay-webhook -H 'Content-Type: application/json' -H 'Authorization: Apikey <SEPAY_WEBHOOK_API_KEY>' -d '{"id":1,"transferType":"in","transferAmount":150000,"content":"TC129","referenceCode":"TEST1"}'
```

Kết quả `"handled":true` là lịch hẹn đã chuyển sang Đã thanh toán.

## Lỗi thường gặp

| Hiện tượng | Cách xử lý |
| --- | --- |
| Backend báo `JWT_SECRET chưa được cấu hình` | Điền `JWT_SECRET` dài ít nhất 32 ký tự |
| `Access denied for user 'sangbx'` | Kiểm tra `DB_USER`, `DB_PASSWORD`, chạy lại lệnh tạo user ở bước 2 |
| Lệnh tạo user báo `Your password does not satisfy the current policy` | MySQL đang bật kiểm tra độ mạnh mật khẩu; chạy `sudo mysql -e "UNINSTALL COMPONENT 'file://component_validate_password';"` rồi tạo lại |
| Nút Google không hiện hoặc báo `origin not allowed` | Kiểm tra `VITE_GOOGLE_CLIENT_ID` và đã thêm `http://localhost:5173` vào Authorized JavaScript origins |
| Google báo "Access blocked" hoặc "app not verified" | Thêm Gmail đó vào **Test users** ở OAuth consent screen |
| Đăng nhập xong vẫn bị coi là chưa đăng nhập | Mở web bằng `http://localhost:5173`, không dùng `127.0.0.1` |
| Backend báo `Cổng 4000 đang được chương trình khác dùng` | Backend đã chạy ở terminal khác. Tắt nó (Ctrl+C), hoặc xem tiến trình bằng `lsof -i :4000` |
| Sửa `.env` mà backend vẫn dùng giá trị cũ | `npm run dev` chỉ tự khởi động lại khi sửa code. Tắt (Ctrl+C) rồi chạy lại |
| Webhook giả lập báo `Sai API key webhook` | Header phải là `Authorization: Apikey <key>`, đúng giá trị `SEPAY_WEBHOOK_API_KEY` mà backend đang dùng |
| Trang báo "Cơ sở dữ liệu tạm thời không truy cập được" | MySQL chưa chạy: `sudo systemctl start mysql`. Backend tự kết nối lại sau 30 giây |
