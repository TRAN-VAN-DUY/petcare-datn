# Deploy lên Render (miễn phí) + MySQL trên Aiven

Kết quả: web chạy ở `https://<tên>.onrender.com`. Bản hiện tại là https://thu-cung-4amj.onrender.com.
Frontend và backend dùng chung một địa chỉ: backend phục vụ luôn frontend đã build (`frontend/dist`).

| Phần | Nơi chạy | Gói miễn phí |
| --- | --- | --- |
| Backend + Frontend | Render (Web Service) | 512 MB RAM, 0,1 CPU, 750 giờ/tháng. **Ngủ sau 15 phút** không có ai truy cập; lần mở sau chờ 30–60 giây |
| MySQL | Aiven | 1 GB RAM, 1 GB dung lượng, không hết hạn. Lâu không dùng thì Aiven có thể **tự tắt** dịch vụ |
| Gửi email | Brevo | 300 mail/ngày. Render bản miễn phí **chặn cổng SMTP**, nên không gửi qua Gmail trực tiếp được |
| Lưu ảnh | Cloudinary | 25 credit/tháng (khoảng 25 GB). Ổ đĩa của Render **bị xóa mỗi lần deploy hoặc khởi động lại**, nên ảnh phải để ở ngoài |
| Thanh toán QR | SePay | 50 giao dịch tiền vào/tháng |
| Giữ server thức | UptimeRobot | 50 monitor, kiểm tra 5 phút/lần |

Làm lần lượt 9 phần. Tất cả chỉ làm một lần.

---

## Phần 1. Tạo MySQL trên Aiven

1. Vào https://console.aiven.io và đăng ký. Có thể đăng nhập bằng Google, không cần thẻ.
2. Bấm **Create service** và chọn **MySQL**.
3. Ở mục **Plan**, chọn **Free**. Đừng chọn Developer: gói đó mất khoảng 5 USD/tháng. Chọn khu vực gần Việt Nam nhất trong danh sách được phép, đặt tên `thu-cung-db`, rồi bấm **Create service**.
4. Chờ khoảng 2–5 phút đến khi trạng thái chuyển sang **Running**.
5. Mở dịch vụ, vào tab **Overview**, mục **Connection information**. Chép các giá trị sau:

   | Trên Aiven | Điền vào |
   | --- | --- |
   | Host | `DB_HOST` |
   | Port | `DB_PORT` |
   | User (thường là `avnadmin`) | `DB_USER` |
   | Password | `DB_PASSWORD` |
   | — | `DB_NAME=thu_cung_db`. Script ở phần 2 tự tạo database này; `defaultdb` có sẵn của Aiven thì để nguyên |

6. Ở dòng **CA certificate**, bấm **Download** và lưu file thành `backend/ca.pem`. File này đã được git bỏ qua.

## Phần 2. Tạo bảng và dữ liệu demo trên Aiven (chạy từ máy bạn)

1. Mở `backend/.env.aiven` (file đã tạo sẵn, không đưa lên git) và điền các giá trị `DB_*` ở phần 1. File phải có `DB_SSL=true` và `DB_SSL_CA_FILE=./ca.pem`.
2. Chạy:

   ```bash
   cd "/media/vc/New Volume/Sangbx/Code/thu_cung/backend" && node --env-file=.env.aiven scripts/initDb.js && node --env-file=.env.aiven scripts/seedDemo.js
   ```

3. Thấy `Đã tạo cơ sở dữ liệu thu_cung_db …` và `Đã tạo dữ liệu demo` là được.

Đừng xóa database `thu_cung_db` trên trang Aiven (tab **Databases**), vì web sẽ mất toàn bộ dữ liệu.

Muốn database trống, không có dữ liệu demo, thì chỉ chạy `initDb.js`.

Xem dữ liệu bằng DBeaver: tạo kết nối MySQL với Host, Port, User, Password ở trên. Ở tab **SSL**, bật **Use SSL** và chọn file `ca.pem` làm CA certificate.

## Phần 3. Tạo tài khoản gửi mail Brevo

1. Vào https://www.brevo.com và đăng ký gói **Free**.
2. Vào **Senders, Domains & Dedicated IPs → Senders → Add a sender**. Nhập tên `Phòng khám Thú Cưng` và email `bsang260699@gmail.com`. Mở Gmail và bấm link xác nhận Brevo gửi tới.
3. Vào **SMTP & API → API Keys → Generate a new API key**, đặt tên `thu-cung`, rồi chép key (dạng `xkeysib-...`).
4. Thử key ngay trên máy: điền `MAIL_PROVIDER=brevo`, `BREVO_API_KEY`, `MAIL_FROM_EMAIL` vào `backend/.env`, rồi chạy `npm run mail:test -- <gmail của bạn>`.

Gửi từ địa chỉ `@gmail.com` qua Brevo thì mail dễ vào thư mục Spam. Muốn mail vào hộp thư chính, cần tên miền riêng đã xác minh trong Brevo.

Hệ thống không gửi mail tới các địa chỉ demo hoặc kiểm thử (`@example.com`, `.local`, `.test`…), để khỏi tốn hạn mức và khỏi bị trả thư về.

## Phần 4. Tạo tài khoản lưu ảnh Cloudinary

1. Vào https://cloudinary.com và đăng ký gói **Free**. Có thể đăng nhập bằng Google, không cần thẻ.
2. Vào **Settings → API Keys**. Ghi lại:
   - **Cloud name**, ví dụ `o2xzeouf`;
   - **API Key** của dòng `Root`;
   - **API Secret**: bấm biểu tượng con mắt để hiện.
3. Ghép thành một dòng, thay đúng 3 giá trị và bỏ dấu `< >`:

   ```ini
   CLOUDINARY_URL=cloudinary://<API Key>:<API Secret>@<Cloud name>
   ```

Ảnh được lưu vào thư mục `thu-cung/pets`, `thu-cung/services`, `thu-cung/avatars` trên Cloudinary. Ảnh lớn được thu nhỏ còn tối đa 1200×1200.

## Phần 5. Đưa code lên GitHub

Render lấy code từ GitHub. Mọi commit phải được đẩy lên repo `sangbx-template/thu_cung`, nhánh `main`.

## Phần 6. Tạo Web Service trên Render

1. Vào https://dashboard.render.com và đăng ký bằng **GitHub**. Dùng tài khoản có quyền quản lý org `sangbx-template`.
2. Bấm **New → Web Service**, rồi **Connect GitHub**. Cho phép Render truy cập org `sangbx-template`, ít nhất là repo `thu_cung`.
3. Chọn repo `thu_cung` và điền:

   | Ô | Giá trị |
   | --- | --- |
   | Name | `thu-cung`. Nếu tên đã có người dùng, Render thêm đuôi ngẫu nhiên, ví dụ `thu-cung-4amj`. |
   | Region | Singapore |
   | Branch | `main` |
   | Root Directory | để trống |
   | Runtime | Node |
   | Build Command | `npm run build` |
   | Start Command | `npm start` |
   | Instance Type | **Free** |

4. Mục **Environment Variables**:
   - Bấm **Add from .env** và dán toàn bộ nội dung file `backend/.env.render`. File này không đưa lên git.
   - Kiểm tra từng dòng đều có giá trị thật, **không còn chỗ nào dạng `<...>`**. Bảng biến ở cuối file này.
5. Mục **Secret Files**: bấm **Add Secret File**:
   - **Filename:** `ca.pem`.
   - **Contents:** dán nội dung file `backend/ca.pem`.

   Hệ thống đọc file này ở `/etc/secrets/ca.pem`.
6. Mục **Advanced → Health Check Path**: nhập `/health`.
7. Bấm **Create Web Service**. Mỗi lần deploy mất khoảng 3–5 phút: build khoảng 1 phút, phần còn lại Render chờ server mới chạy ổn rồi mới chuyển sang. Xem log ở tab **Logs**; thấy `Đã kết nối cơ sở dữ liệu` và `Your service is live 🎉` là xong.

Nếu địa chỉ thật khác `thu-cung.onrender.com`, sửa lại `FRONTEND_URL` trong **Environment** cho đúng.

Sửa biến môi trường: **Environment → Edit**, sửa xong bấm **Save, rebuild, and deploy**.

## Phần 7. Khai báo địa chỉ mới với Google

1. Mở Google Cloud Console → **Google Auth Platform → Clients**, chọn client của bạn.
2. Ở **Authorized JavaScript origins**, bấm **+ Add URI** và thêm `https://<tên>.onrender.com`. Giữ nguyên các origin `localhost`.
3. Bấm **Save** và chờ vài phút.
4. Mở `https://<tên>.onrender.com` và đăng nhập bằng `bsang260699@gmail.com`. Bạn sẽ vào với quyền Admin.

Ứng dụng Google đang ở chế độ **Testing**: chỉ các Gmail có trong **Audience → Test users** mới đăng nhập được, tối đa 100 người. Muốn mọi Gmail đều đăng nhập được thì phải **Publish app**; khi đó cần trang chủ và trang chính sách bảo mật công khai, xem thư mục `trang_cong_khai/`.

## Phần 8. Thanh toán QR bằng SePay

Đăng ký SePay, liên kết MB, tạo API Token và webhook theo `tai_lieu/phan_tich/huong_dan_ky_thuat.md` mục 3.6. Ở bước tạo webhook:
- **URL nhận webhook:** `https://<tên>.onrender.com/api/payments/sepay-webhook`.
- **Phương thức xác thực:** API Key, giống giá trị `SEPAY_WEBHOOK_API_KEY` trên Render.

Kiểm tra sau khi deploy: giả lập SePay gọi webhook từ máy bạn.

```bash
curl -X POST https://<tên>.onrender.com/api/payments/sepay-webhook -H 'Content-Type: application/json' -H 'Authorization: Apikey <SEPAY_WEBHOOK_API_KEY>' -d '{"id":1,"transferType":"in","transferAmount":1000,"content":"kiem tra","referenceCode":"CHECK"}'
```

- Trả về `{"success":true,"handled":false,"reason":"no payment code"}`: đúng. Server đã nhận và xác thực được; giao dịch thử không có mã `TC…` nên được bỏ qua.
- Trả về `Sai API key webhook`: trên Render chưa có `SEPAY_WEBHOOK_API_KEY`, hoặc giá trị khác key trên SePay.

## Phần 9. Giữ server thức bằng UptimeRobot

Render bản miễn phí ngủ sau 15 phút không có ai truy cập, còn Aiven có thể tự tắt khi database lâu không được dùng. UptimeRobot gọi web 5 phút một lần để giữ cả hai luôn hoạt động.

1. Vào https://uptimerobot.com và đăng ký gói **Free**.
2. Bấm **New monitor** và điền:

   | Ô | Giá trị |
   | --- | --- |
   | Monitor type | HTTP(s) |
   | URL | `https://<tên>.onrender.com/health/db` |
   | Monitoring interval | 5 minutes |

3. Bấm **Create monitor**. Trạng thái **Up** màu xanh là được.

`/health/db` chạy một câu `SELECT 1` trên MySQL, nên mỗi lần gọi cũng giữ cho database hoạt động. Nếu database lỗi, trang này trả mã 503, UptimeRobot báo **Down** và gửi email cho bạn.

750 giờ miễn phí mỗi tháng của Render đủ cho một server chạy liên tục.

---

## Biến môi trường trên Render

Giá trị đầy đủ nằm trong `backend/.env.render`.

Không cần đặt múi giờ: server tự chạy theo `Asia/Ho_Chi_Minh` và MySQL theo `+07:00`, kể cả khi Render đặt ở nước ngoài. Muốn đổi thì dùng `CLINIC_TIMEZONE` và `DB_TIMEZONE`.

| Biến | Giá trị |
| --- | --- |
| `NODE_VERSION`, `NODE_ENV` | `24`, `production` |
| `FRONTEND_URL` | `https://<tên>.onrender.com` |
| `CORS_ORIGINS` | Không bắt buộc. Địa chỉ các frontend khác dùng chung backend, cách nhau bằng dấu phẩy |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` | Lấy ở phần 1 |
| `DB_NAME` | `thu_cung_db` |
| `DB_SSL`, `DB_SSL_CA_FILE` | `true`, `/etc/secrets/ca.pem` |
| `GOOGLE_CLIENT_ID`, `VITE_GOOGLE_CLIENT_ID` | Cùng một Client ID của Google. Biến `VITE_` được đưa vào frontend lúc build |
| `JWT_SECRET`, `JWT_EXPIRATION_DAYS` | Chuỗi ngẫu nhiên dài ít nhất 32 ký tự, `7` |
| `COOKIE_SAMESITE`, `COOKIE_SECURE` | `Lax`, `true` |
| `ADMIN_EMAIL` | `bsang260699@gmail.com` |
| `MAIL_PROVIDER`, `BREVO_API_KEY`, `MAIL_FROM_EMAIL`, `MAIL_FROM_NAME` | `brevo`, key ở phần 3, email người gửi đã xác nhận, `Phòng khám Thú Cưng` |
| `UPLOAD_PROVIDER`, `CLOUDINARY_URL` | `cloudinary`, dòng đã ghép ở phần 4 |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TIMEOUT_MS` | key Gemini, `gemini-3.8-flash`, `20000` |
| `PAYMENT_PROVIDER` | `sepay` |
| `SEPAY_ACCOUNT_NUMBER`, `SEPAY_BANK`, `SEPAY_ACCOUNT_NAME` | Số tài khoản MB, `MBBank`, tên chủ tài khoản in hoa không dấu |
| `SEPAY_API_TOKEN`, `SEPAY_WEBHOOK_API_KEY` | Lấy ở mục 3.6 của hướng dẫn kỹ thuật |
| `CHAT_STAFF_WAIT_MS`, `CLINIC_HOTLINE` | `180000` (3 phút chờ nhân viên), số hotline |

## Cập nhật code về sau

Mỗi lần đẩy code mới lên nhánh `main`, Render **tự build và deploy lại**, mất khoảng 3–5 phút. Trong lúc đó web vẫn chạy bản cũ.

Bản cập nhật có thêm bảng mới trong `backend/database/schema.sql` thì chạy lệnh dưới **trước khi** đẩy code. Lệnh chỉ tạo bảng còn thiếu, không xóa và không sửa dữ liệu đang có:

```bash
cd "/media/vc/New Volume/Sangbx/Code/thu_cung/backend" && node --env-file=.env.aiven scripts/initDb.js
```

Nút **Manual Deploy** ở góc phải trên:
- **Deploy latest commit:** deploy lại khi bản trước bị lỗi hoặc chạy quá 15 phút.
- **Clear build cache & deploy:** build lỗi lạ, nghi do bộ nhớ đệm.
- **Restart service:** chỉ khởi động lại server, không build.

Đừng bấm **Cancel** ở dòng deploy đang chạy, trừ khi muốn hủy bản đó.

## Lỗi thường gặp

| Hiện tượng | Cách xử lý |
| --- | --- |
| Mở web chờ lâu 30–60 giây | Server đang ngủ. Kiểm tra monitor UptimeRobot ở phần 9 còn **Up** không. Trước khi demo, mở web trước khoảng 1 phút. |
| Web báo "Cơ sở dữ liệu tạm thời không truy cập được", log có `ENOTFOUND` | Dịch vụ MySQL trên Aiven đang tắt. Vào Aiven bấm **Power on**, chờ **Running**. Server tự kết nối lại sau 30 giây, không cần deploy lại. |
| Log báo `ENOENT … /etc/secrets/ca.pem` | Chưa thêm Secret File `ca.pem` ở bước 6.5. |
| Log báo `Access denied` hoặc `ETIMEDOUT` khi kết nối MySQL | Kiểm tra lại `DB_HOST`, `DB_PORT`, `DB_PASSWORD`, và dịch vụ trên Aiven đang **Running**. |
| Log báo `Unknown database 'thu_cung_db'` | Database đã bị xóa trên Aiven. Chạy lại lệnh ở phần 2. |
| Nút Google báo `origin not allowed` | Chưa thêm `https://<tên>.onrender.com` ở phần 7, hoặc chưa chờ đủ vài phút. |
| Google báo "Access blocked" | Gmail đó chưa có trong **Test users** (phần 7). |
| Đăng nhập xong vẫn bị coi là chưa đăng nhập | Kiểm tra `COOKIE_SECURE=true`, `COOKIE_SAMESITE=Lax`, và `FRONTEND_URL` đúng địa chỉ đang mở. |
| Không nhận được email | Xem log có dòng `[mail] … thất bại` không. Kiểm tra `MAIL_PROVIDER=brevo`, `BREVO_API_KEY`, email người gửi đã xác nhận trong Brevo chưa, và thư mục Spam. |
| Tải ảnh báo "Không tải được ảnh lên", log có `[upload] Cloudinary lỗi: Invalid Signature` | API Secret trong `CLOUDINARY_URL` sai, hoặc còn nguyên chữ `<secret>`. Sửa theo phần 4. |
| Ảnh đã tải lên bị mất sau khi deploy | Chưa có `CLOUDINARY_URL`, nên ảnh đang lưu vào ổ đĩa tạm của Render. |
| Khách đã chuyển khoản nhưng lịch hẹn vẫn "Chưa thanh toán" | Xem log có `[sepay webhook] …` không. Kiểm tra webhook trên SePay (tab **Lịch sử gửi**), `SEPAY_WEBHOOK_API_KEY`, `SEPAY_API_TOKEN`. Khách chuyển sai nội dung hoặc sai số tiền thì y tá bấm **Xác nhận thanh toán** bằng tay. |
| Giờ hẹn hoặc giờ làm việc lệch 7 tiếng | Xóa `CLINIC_TIMEZONE` và `DB_TIMEZONE` trên Render nếu có đặt, để server dùng mặc định giờ Việt Nam. |
| Nút Google không hiện trên web đã deploy | Thiếu `VITE_GOOGLE_CLIENT_ID`. Thêm vào rồi deploy lại, vì biến này chỉ có tác dụng lúc build. |
| Frontend khác báo lỗi CORS (`blocked by CORS policy`) | Thêm đúng địa chỉ frontend đó (có `https://`, không có `/` ở cuối) vào `CORS_ORIGINS` rồi deploy lại. |
| Build lỗi ở bước `npm ci` | Kiểm tra trong repo có `frontend/package-lock.json` và `backend/package-lock.json`. |
