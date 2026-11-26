# Hướng dẫn kỹ thuật: Email, Gemini, Thanh toán QR, Lưu ảnh

File này trả lời các câu hỏi kỹ thuật. Danh sách tính năng nằm ở `tom_tat_he_thong.md`.
Thông tin tra cứu ngày 01/10/2026, cập nhật theo hệ thống đang chạy ngày 08/10/2026. Giá và hạn mức của các dịch vụ có thể đổi, nên kiểm tra lại trước khi dùng.

---

## 1. Gửi email bằng Gmail

### 1.1. Giới hạn gửi mỗi ngày

| Câu hỏi | Trả lời |
| --- | --- |
| Một ngày gửi được bao nhiêu? | Gmail cá nhân: tối đa **500 email mỗi ngày**, mỗi email tối đa 500 người nhận. |
| Vượt giới hạn thì sao? | Tài khoản **không bị khóa**, chỉ tạm thời không gửi được. Gmail báo lỗi "You have reached a limit for sending mail". |
| Bao lâu thì gửi lại được? | Gmail tự mở lại trong vòng **1 đến 24 giờ**. Hôm sau gửi bình thường, không cần làm gì. |
| Hệ thống có biết là gửi lỗi không? | Có. Khi Gmail từ chối, lệnh gửi trả về lỗi, nên hệ thống ghi lại và gửi lại sau. |
| Mail vào thư mục spam của khách thì có thông báo không? | **Không.** Với Gmail, mail đó vẫn tính là đã gửi thành công. Người gửi không nhận được thông báo nào. |
| Gửi lỗi vì sai địa chỉ thì sao? | Gmail gửi lại một thư báo lỗi (người gửi là "Mail Delivery Subsystem") vào hộp thư của tài khoản dùng để gửi. |

Lưu ý:
- Nếu nhiều người bấm "Báo cáo spam" hoặc nội dung giống thư rác, Google có thể chặn quyền gửi lâu hơn.
- Với đồ án, mỗi lịch hẹn gửi khoảng 2–3 email, nên 500 email/ngày là dư.
- Khi chạy thật, nên chuyển sang dịch vụ gửi mail chuyên dụng như Brevo, Resend hoặc Amazon SES.

**Hệ thống đang dùng:**
- **Chạy trên máy:** Gmail SMTP với mật khẩu ứng dụng (`SMTP_*`).
- **Trên Render:** Brevo, gửi qua API HTTPS (`MAIL_PROVIDER=brevo`, `BREVO_API_KEY`). Render bản miễn phí chặn cổng SMTP 465/587, nên không gửi Gmail trực tiếp được. Gói Free của Brevo cho 300 mail/ngày. Cách đăng ký xem `DEPLOY_RENDER.md` phần 3.
- **Không gửi** tới địa chỉ demo hoặc kiểm thử (`@example.com`, `.local`, `.test`…).
- Kiểm tra gửi mail: `npm run mail:test -- <email người nhận>`.

### 1.2. Cách bật Mật khẩu ứng dụng (App Password)

Hệ thống không dùng mật khẩu Gmail thật để gửi mail. Thay vào đó, bạn tạo một mật khẩu riêng gồm 16 ký tự, chỉ dùng cho ứng dụng.

**Bước 1. Bật xác minh 2 bước**

1. Vào https://myaccount.google.com/security
2. Chọn **Xác minh 2 bước** (2-Step Verification) và bật lên theo hướng dẫn. Thường bạn sẽ dùng số điện thoại hoặc ứng dụng Google trên điện thoại.

**Bước 2. Tạo mật khẩu ứng dụng**

1. Vào https://myaccount.google.com/apppasswords
2. Đặt tên ứng dụng, ví dụ `thu-cung`, rồi bấm **Tạo**.
3. Google hiện ra một mật khẩu 16 ký tự. **Chép lại ngay**, vì đóng cửa sổ là không xem lại được.

**Bước 3. Thông tin để cấu hình gửi mail**

| Mục | Giá trị |
| --- | --- |
| Máy chủ | `smtp.gmail.com` |
| Cổng | `465` (SSL) hoặc `587` (STARTTLS) |
| Tài khoản | địa chỉ Gmail của bạn |
| Mật khẩu | mật khẩu ứng dụng 16 ký tự |

Không thấy mục mật khẩu ứng dụng? Thường do một trong các lý do sau:
- chưa bật xác minh 2 bước;
- tài khoản là email trường hoặc công ty;
- tài khoản chỉ dùng khóa bảo mật (security key);
- tài khoản đang bật Bảo vệ nâng cao (Advanced Protection).

Nếu đổi mật khẩu Gmail, mọi mật khẩu ứng dụng sẽ mất hiệu lực và phải tạo lại.

Không đưa mật khẩu ứng dụng lên Git. Lưu nó trong file cấu hình riêng (`.env`).

---

## 2. Gemini có miễn phí không?

**Có gói miễn phí.** Bạn lấy API key ở Google AI Studio (https://aistudio.google.com) và không cần gắn thẻ.

| Câu hỏi | Trả lời |
| --- | --- |
| Model nào được dùng miễn phí? | Các bản **Flash** và **Flash-Lite**. Hệ thống đang dùng **`gemini-3.8-flash`** (biến `GEMINI_MODEL`). Các bản Pro thường phải trả tiền. |
| Giới hạn ra sao? | Giới hạn theo số lượt gọi mỗi phút và mỗi ngày, mỗi model một mức. Con số cụ thể xem trong AI Studio, mục Rate limit. |
| Vượt giới hạn thì sao? | API trả lỗi `429`. Chờ một lúc rồi gọi lại. Hạn mức ngày được đặt lại vào nửa đêm giờ Mỹ (khoảng 14–15h giờ Việt Nam). |
| Có điều kiện gì không? | Với gói miễn phí, Google **được dùng nội dung bạn gửi** để cải thiện sản phẩm. Không nên gửi dữ liệu nhạy cảm của khách. |
| Có bị tính tiền bất ngờ không? | Không, chừng nào chưa bật thanh toán (billing). Hết hạn mức thì chỉ bị lỗi, không bị trừ tiền. |

Áp dụng cho chatbot:
- Lỗi `429` hoặc Gemini trả lời chậm là một trường hợp **chuyển chat sang nhân viên** (đã có trong mục 2.4).
- Thời gian chờ tối đa là **20 giây** (`GEMINI_TIMEOUT_MS=20000`). Gemini báo quá tải (`503`) thì hệ thống thử lại một lần, trong cùng 20 giây đó.
- Gemini trả về JSON gồm câu trả lời, cờ "cần nhân viên" và loại câu hỏi, nên một lần gọi vừa trả lời vừa phân loại.
- Kiểm tra chatbot: `npm run chatbot:test -- "<câu hỏi>"`.
- Chỉ gửi cho Gemini dữ liệu dịch vụ và giá cùng câu hỏi của khách. Không gửi hồ sơ bệnh án.

---

## 3. Thanh toán QR: làm sao hệ thống tự biết khách đã trả tiền

### 3.1. Hiểu đúng trước khi làm

- **Tài khoản ngân hàng (MB) hay ví MoMo cá nhân đều không tự báo cho website** khi có tiền vào. Thông báo biến động số dư của MB chỉ hiện trên điện thoại của bạn; không có chỗ nào trong app MB để khai báo webhook.
- Cần một **bên trung gian** theo dõi tài khoản của bạn. Khi thấy tiền vào, bên đó gọi về server của bạn; lời gọi này gọi là webhook. Hai lựa chọn phổ biến là **payOS** và **SePay**.
- **payOS và SePay không phải thẻ, không phải ví và không phải tính năng của MB.** Đây là các **website dịch vụ** của công ty Việt Nam.
  - Bạn đăng ký tài khoản trên web của họ, rồi liên kết với tài khoản MB của bạn.
  - Tiền khách chuyển đi **thẳng vào tài khoản MB** của bạn. payOS hay SePay không giữ tiền, họ chỉ "nhìn" thấy giao dịch và báo về.

### 3.2. Còn MoMo thì sao?

- **Ví MoMo cá nhân:** không có webhook, nên không dùng để tự xác nhận thanh toán được.
- **Cổng thanh toán MoMo (MoMo Business):** có webhook, MoMo gọi là IPN. Nhưng phải đăng ký tài khoản doanh nghiệp, xác minh giấy tờ kinh doanh và làm kiểm thử với MoMo trước khi được chạy thật. Với đồ án sinh viên, cách này nặng và lâu.
- **Cách nên dùng:** tiền **nhận vào tài khoản MB**. Mã QR là chuẩn VietQR, nên khách quét được bằng **mọi app ngân hàng và cả app MoMo**, vì MoMo chuyển được tiền sang ngân hàng. Như vậy khách dùng MoMo vẫn trả được, còn bạn chỉ cần một tài khoản MB.

### 3.3. Làm sao biết đúng người, đúng lịch hẹn, không nhầm?

**Không dựa vào tên người chuyển.** Tên chủ tài khoản của khách có thể khác tên trên website, ví dụ chuyển hộ hoặc dùng tài khoản người nhà. Hệ thống nhận diện bằng **mã đơn**:

1. Mỗi lần thanh toán, hệ thống tạo một **mã riêng** cho lịch hẹn đó, ví dụ `TC1025`.
2. Mã QR được tạo sẵn với **số tiền** và **nội dung chuyển khoản chứa mã đó**. Khách quét là app tự điền, khách không phải gõ.
3. Khi có tiền vào, payOS hoặc SePay gửi về server: mã đơn, số tiền, nội dung, thời gian.
4. Server kiểm tra **ba điều**:
   - lời báo đúng là từ payOS hoặc SePay (xác thực, xem bên dưới);
   - mã đơn có thật và đang chờ thanh toán;
   - số tiền khớp với số phải trả.

   Đủ cả ba thì mới đánh dấu "Đã thanh toán".
5. Nếu payOS hoặc SePay báo trùng một giao dịch hai lần, server bỏ qua lần thứ hai.

**Trường hợp lệch:**
- Khách sửa nội dung chuyển khoản, chuyển thiếu hoặc chuyển thừa: hệ thống không tự khớp được.
- Khi đó y tá kiểm tra trong app MB rồi bấm **Xác nhận thanh toán** bằng tay. Tài liệu đã có sẵn bước này ở mục 2.20.

**Chặn kẻ giả lời báo:** người ngoài có thể tự gửi một lời báo giả "đã thanh toán" tới server. Vì vậy server phải kiểm tra:
- **payOS:** chữ ký `signature`, tính bằng HMAC-SHA256 với Checksum Key của bạn. Thư viện NodeJS của payOS có sẵn hàm `payOS.webhooks.verify()` để kiểm tra.
- **SePay:** header `Authorization: Apikey <API key của bạn>`, hoặc chữ ký HMAC nếu bạn chọn cách đó.

### 3.4. So sánh payOS và SePay

| | payOS | SePay |
| --- | --- | --- |
| Là gì | Cổng thanh toán của Casso, dùng chính tài khoản ngân hàng của bạn | Dịch vụ theo dõi giao dịch ngân hàng và báo về qua webhook |
| Ai đăng ký được | Cá nhân (chỉ cần CCCD), hộ kinh doanh, doanh nghiệp | Cá nhân và doanh nghiệp |
| Có hỗ trợ MB không | Có | Có |
| Chi phí mở tài khoản | Miễn phí | Miễn phí |
| Chi phí dùng | Tài khoản mới được tặng **600 giao dịch** (gói FREE100 và PIONEER500). Từ 23/01/2026 có thêm chương trình **miễn phí không giới hạn** nếu dùng tài khoản KienlongBank (các gói KLB-1000, dùng hết thì đăng ký tiếp). | Gói miễn phí **50 giao dịch/tháng**, vượt thì tính thêm phí. Gói trả phí từ khoảng **120.000đ/tháng** (180 giao dịch). |
| Mã QR và mã đơn | payOS tạo sẵn trang thanh toán, mã QR và mã đơn (`orderCode`) | Tự ghép mã QR có nội dung chứa mã đơn |
| Xác thực lời báo | Chữ ký HMAC-SHA256 | API Key hoặc HMAC |
| Báo lại khi server lỗi | Có | Có, tối đa 7 lần trong khoảng 5 giờ |

**payOS khi dùng hết giao dịch, hoặc đăng ký xong để đó:**
- **Không tự trừ tiền.** payOS không giữ thẻ hay tiền của bạn. Gói nào cũng phải tự bấm "Nhận gói" trên my.payos.vn mới có.
- **Khi hết gói:** payOS gửi email báo lúc đã dùng 80% và 95%. Dùng hết 100% mà chưa nhận gói mới thì hệ thống **không tạo được link/mã QR thanh toán mới** nữa.
- **Cách tiếp tục:** nhận thêm gói miễn phí, hoặc mua gói trả phí. Giá gói trả phí chưa xem được trên trang của payOS; hỏi cskh@payos.vn nếu cần.
- **Đăng ký xong để đó:** payOS ghi "miễn phí khởi tạo, miễn phí duy trì", nên **không mất phí** và **không cần đóng tài khoản**.
- **Trường hợp tài khoản bị lộ Client ID / API Key / Checksum Key:** vào kênh thanh toán để tạo lại key mới.

**Hệ thống đang dùng: SePay.**
- Ban đầu chọn payOS, vì payOS tự tạo mã QR theo từng đơn, có chữ ký và có thư viện NodeJS.
- Khi đăng ký, payOS bắt xác minh danh tính bằng cách **đọc chip CCCD qua NFC**, mà điện thoại đang dùng không có NFC. SePay không cần bước này.
- Code hỗ trợ cả hai. Chọn bằng `PAYMENT_PROVIDER=sepay` hoặc `PAYMENT_PROVIDER=payos`.
- Gói Free của SePay cho 50 giao dịch tiền vào mỗi tháng, đủ cho demo.

### 3.5. Các bước làm với payOS

**Phần đăng ký (làm trên web, không cần code):**

1. Vào https://my.payos.vn, đăng ký tài khoản và xác minh danh tính bằng CCCD.
2. **Liên kết tài khoản ngân hàng:** chọn MB, nhập số tài khoản của bạn và xác thực theo hướng dẫn trên màn hình (thường là mã OTP).
3. **Tạo kênh thanh toán** gắn với tài khoản MB vừa liên kết. Bạn nhận được 3 thông tin:
   - `Client ID`
   - `API Key`
   - `Checksum Key`

   Ba thông tin này lưu vào `.env`, không đưa lên Git.
4. **Khai báo webhook:** trong phần cài đặt của kênh thanh toán, nhập địa chỉ server, ví dụ `https://ten-mien-cua-ban/api/payments/webhook`.
   - Địa chỉ phải là **HTTPS và truy cập được từ Internet**.
   - Khi đang chạy trên máy cá nhân, dùng **ngrok** hoặc **Cloudflare Tunnel** để có địa chỉ tạm.
   - Khi lưu, payOS gửi thử một lời báo. Server trả về thành công thì webhook được kích hoạt.

**Phần hệ thống làm khi khách thanh toán:**

1. Khách bấm thanh toán. Server gọi payOS để tạo link thanh toán với mã đơn, số tiền và mô tả. payOS trả lại mã QR.
2. Website hiện mã QR. Khách quét bằng app ngân hàng hoặc MoMo, và tiền vào tài khoản MB.
3. payOS gọi webhook về server.
4. Server kiểm tra chữ ký, mã đơn và số tiền, rồi đánh dấu "Đã thanh toán" và gửi email cho khách.

### 3.6. Dùng SePay (đang dùng)

Bật bằng dòng `PAYMENT_PROVIDER=sepay`. Phần payOS vẫn giữ nguyên, đổi lại bằng `PAYMENT_PROVIDER=payos`.

**Bước 1. Đăng ký** tại https://my.sepay.vn/register:
- điền họ tên, số điện thoại, email, mật khẩu;
- loại tài khoản: **Cá nhân / Hộ kinh doanh**;
- URL website: địa chỉ web, ví dụ `https://thu-cung-4amj.onrender.com`. Ô này không bắt buộc;
- xác thực bằng mã OTP gửi qua Zalo hoặc SMS.

**Bước 2. Chọn gói:** vào **Cấu hình công ty → Gói dịch vụ**, chọn **FREE 0đ/tháng** (50 giao dịch/tháng). Popup khuyến mãi VietinBank hiện ra thì bấm **Tiếp tục gói 50 GD/tháng**. Màn hình đơn hàng ghi tổng cộng **0đ** thì bấm **Tiếp tục**.

**Bước 3. Liên kết MB:** vào **Ngân hàng**, chọn **MBBank**, loại **Cá nhân**.
- Điền số tài khoản MB, số CCCD đã dùng khi mở tài khoản và số điện thoại đăng ký với MB. Đồng ý điều khoản (theo Nghị định 13), rồi nhập mã OTP do MB gửi.
- Ở bước **Cấu hình**, bật **Đồng bộ giao dịch tiền vào** và **tắt Đồng bộ giao dịch tiền ra**. Hệ thống không cần tiền ra; tắt đi thì SePay không thấy các khoản chi tiêu cá nhân và không lo tốn hạn mức.
- Bước **Thử một giao dịch** không bắt buộc. Nếu thử, chuyển 1.000đ từ **một tài khoản khác** vào tài khoản MB.

**Bước 4. Tạo API Token:** vào **Cấu hình công ty → API Access → + Thêm API**. Đặt tên `thu-cung`, trạng thái **Hoạt động**. Token dùng để hệ thống tự hỏi SePay về giao dịch, cần khi chạy trên máy (không có webhook) và để dự phòng khi webhook chưa tới.

**Bước 5. Tạo webhook:** vào **Tích hợp WebHooks → + Thêm webhook**. Form có 4 bước:

| Bước | Ô | Điền |
| --- | --- | --- |
| 1. Cơ bản | Tên webhook | `thu-cung` |
| | URL nhận webhook | `https://<tên-miền>/api/payments/sepay-webhook` |
| | Loại giao dịch | **Tiền vào** |
| | Định dạng dữ liệu | **JSON** |
| | Tự động gửi lại khi server trả lỗi | **Bật**. Server Render bản miễn phí có thể đang ngủ ở lần gọi đầu |
| 2. Tài khoản | Tài khoản ngân hàng | **Tất cả tài khoản**, hoặc chọn riêng tài khoản MB |
| | Dùng để xác thực thanh toán | **Tắt**. Hệ thống tự đọc mã `TC…` và so số tiền, không cần SePay lọc theo mã thanh toán |
| 3. Bảo mật | Phương thức xác thực | **API Key**. Dán chuỗi bí mật tự tạo, ví dụ bằng lệnh `openssl rand -base64 24`. Không chọn HMAC-SHA256, vì code chỉ kiểm tra API Key |
| 4. Cảnh báo | — | Để mặc định |

SePay gửi kèm header `Authorization: Apikey <chuỗi bí mật>`. Server so header này với `SEPAY_WEBHOOK_API_KEY`, sai thì trả lỗi 401.

**Bước 6. Điền vào `backend/.env`** (khi chạy trên máy) **và Environment trên Render:**

```ini
PAYMENT_PROVIDER=sepay
SEPAY_ACCOUNT_NUMBER=<số tài khoản MB>
SEPAY_BANK=MBBank
SEPAY_ACCOUNT_NAME=<TÊN CHỦ TÀI KHOẢN, viết hoa không dấu>
SEPAY_API_TOKEN=<API Token ở bước 4>
SEPAY_WEBHOOK_API_KEY=<chuỗi API Key đặt ở bước 5>
```

**Cách hệ thống nhận biết đã trả tiền:**
- Mã QR được tạo qua `qr.sepay.vn`, có sẵn số tài khoản, số tiền và nội dung `TC<mã lịch hẹn>` (ví dụ `TC129`). Khách quét được bằng mọi app ngân hàng và cả MoMo. Trang thanh toán hiện thêm số tài khoản, tên chủ tài khoản và nội dung, để khách tự chuyển khoản nếu không quét được.
- Khi tiền vào, hệ thống nhận biết qua hai đường:
  - SePay gọi webhook, chỉ dùng được trên server có HTTPS công khai (Render);
  - trang thanh toán đang mở thì cứ khoảng 5 giây hỏi API SePay một lần, dùng được cả trên máy.
- Hệ thống tìm mã `TC…` trong nội dung chuyển khoản và so số tiền. Khớp cả hai thì đánh dấu đã thanh toán và gửi email cho khách.
- SePay gửi lại cùng một giao dịch thì hệ thống bỏ qua lần sau, không ghi trùng.
- Khách chuyển sai nội dung hoặc sai số tiền thì y tá kiểm tra app MB rồi bấm **Xác nhận thanh toán**.

**Kiểm tra không cần chuyển tiền thật:** giả lập SePay gọi webhook, xem lệnh `curl` trong `HUONG_DAN_CHAY_LOCAL.md` mục "Thử thanh toán QR thật".

| Kết quả trả về | Ý nghĩa |
| --- | --- |
| `"handled":true` | Đã đánh dấu đã thanh toán |
| `"reason":"no payment code"` | Nội dung không có mã `TC…` |
| `"reason":"amount mismatch"` | Sai số tiền |
| `"reason":"no pending payment"` | Lịch hẹn không có đơn đang chờ, hoặc đã thanh toán rồi |
| `Sai API key webhook` | Header `Authorization` sai, hoặc server chưa có `SEPAY_WEBHOOK_API_KEY` |

---

## 4. Lưu ảnh tải lên

Người dùng chọn ảnh từ máy, hoặc kéo thả ảnh vào khung, thay cho việc dán link. Áp dụng cho:
- ảnh đại diện của khách;
- ảnh thú cưng;
- ảnh dịch vụ;
- ảnh nhân viên;
- ảnh bìa bài viết (thư mục `thu-cung/posts`).

Vẫn có nút **Dán link** cho ai muốn dùng ảnh có sẵn trên mạng.

| Quy định | Giá trị |
| --- | --- |
| Định dạng | JPG, PNG, WebP. Server kiểm tra nội dung file, không chỉ đuôi tên file |
| Dung lượng | Tối đa 2 MB |
| Ai được tải | Người đã đăng nhập |

**Nơi lưu** (biến `UPLOAD_PROVIDER`, để trống thì tự chọn):

| | Cloudinary (`cloudinary`) | Trên máy (`local`) |
| --- | --- | --- |
| Dùng khi | Có `CLOUDINARY_URL`, ví dụ trên Render | Không có `CLOUDINARY_URL`, khi chạy trên máy |
| Ảnh nằm ở | Thư mục `thu-cung/pets`, `thu-cung/services`, `thu-cung/avatars` trên Cloudinary | `backend/uploads/...`, mở qua đường dẫn `/uploads/...` |
| Xử lý ảnh | Ảnh lớn được thu nhỏ còn tối đa 1200×1200 | Giữ nguyên |
| Gói miễn phí | 25 credit/tháng, khoảng 25 GB lưu trữ hoặc băng thông | — |

Trên Render bắt buộc dùng Cloudinary: ổ đĩa của Render bị xóa mỗi lần deploy hoặc khởi động lại, ảnh lưu ở đó sẽ mất.

Cách lấy `CLOUDINARY_URL` xem `DEPLOY_RENDER.md` phần 4.

Khi người dùng đăng nhập Google lần đầu, hệ thống lấy luôn ảnh đại diện và họ tên từ Google. Áp dụng cả với tài khoản nhân viên do Admin tạo sẵn mà chưa có ảnh.

---

## Nguồn tham khảo

- [Gmail: giới hạn gửi thư](https://support.google.com/mail/answer/22839)
- [Google: tạo mật khẩu ứng dụng](https://support.google.com/accounts/answer/185833)
- [Gemini API: bảng giá và gói miễn phí](https://ai.google.dev/gemini-api/docs/pricing)
- [Gemini API: giới hạn tốc độ](https://ai.google.dev/gemini-api/docs/rate-limits)
- [payOS: trang chủ](https://payos.vn/)
- [payOS: gói miễn phí không giới hạn từ 23/01/2026](https://payos.vn/cong-thanh-toan-mien-phi-2026/)
- [payOS: hạn chế tạo đơn khi dùng hết gói](https://payos.vn/thong-bao-han-che-tinh-nang-tao-don/)
- [payOS: hướng dẫn nhận/nâng cấp gói](https://payos.vn/huong-dan-nang-cap-goi-payos/)
- [payOS: kiểm tra webhook bằng chữ ký](https://payos.vn/docs/tich-hop-webhook/kiem-tra-du-lieu-voi-signature/)
- [payOS: NodeJS SDK](https://payos.vn/docs/sdks/back-end/node/)
- [SePay: bảng giá](https://sepay.vn/bang-gia.html)
- [SePay: tích hợp webhook](https://docs.sepay.vn/tich-hop-webhooks.html)
- [MoMo Developers: quy trình tích hợp](https://developers.momo.vn/v3/vi/docs/payment/onboarding/integration-process/)
- [Brevo: bảng giá](https://www.brevo.com/pricing/)
- [Cloudinary: bảng giá](https://cloudinary.com/pricing)
- [Render: gói miễn phí](https://render.com/docs/free)
