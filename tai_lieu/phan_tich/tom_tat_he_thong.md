# Tóm tắt tính năng hệ thống

Nguồn: `tai_lieu/nguon/do_an_phan_tich_thiet_ke.docx`, bản đã sửa từ Google Doc. Đối chiếu với hệ thống đang chạy ngày 13/10/2026.

**Đề tài:** hệ thống quản lý dịch vụ chăm sóc và đặt lịch khám thú cưng, có trợ lý ảo.

Hệ thống có 4 vai trò: **Khách (chủ thú cưng)**, **Bác sĩ**, **Y tá**, **Admin**. Tất cả đều đăng nhập bằng tài khoản Google.

## 1. Khách (chủ thú cưng)

**Không cần đăng nhập**

- Xem trang chủ: giới thiệu cơ sở, dịch vụ nổi bật, đội ngũ bác sĩ.
- Xem danh sách dịch vụ, tìm theo tên, lọc theo loại và mức giá. Mỗi dịch vụ hiện số sao trung bình và nhận xét của khách đã dùng.
- Đọc tin tức: bài kiến thức chăm sóc, thông báo lịch nghỉ, khuyến mãi. Trang chủ hiện 4 bài mới nhất; bài quan trọng (ví dụ phòng khám đóng cửa) hiện thành thanh ở đầu mọi trang.
- Chat hỏi về dịch vụ và giá. Chatbot đọc cả các thông báo đang hiện, nên trả lời đúng khi khách hỏi ngày nghỉ.

**Tài khoản**

- Đăng nhập bằng Google. Lần đầu đăng nhập thì tài khoản được tạo tự động, lấy sẵn họ tên và ảnh đại diện từ Google.
- Mỗi tài khoản chỉ đăng nhập ở một nơi: đăng nhập ở trình duyệt khác thì phiên cũ bị hủy.
- Sửa thông tin cá nhân: họ tên, số điện thoại, địa chỉ, ảnh đại diện.
- Đăng xuất.

**Thú cưng**

- Thêm, sửa và xem danh sách thú cưng của mình. Một tài khoản có nhiều thú cưng.
- Xem chi tiết từng thú cưng: thông tin, lịch sử đặt lịch, hồ sơ bệnh án của từng lần khám.

**Đặt lịch và thanh toán**

- Thêm dịch vụ vào danh sách đã chọn, tick chọn dịch vụ cần làm. Hệ thống tự tính tổng tiền và tổng thời gian.
- Đặt lịch theo các bước:
  1. Chọn thú cưng.
  2. Chọn ngày giờ.
  3. Chọn bác sĩ còn rảnh.
  4. Chọn cách thanh toán.
- Lần đặt lịch đầu tiên, khách phải điền số điện thoại và địa chỉ.
- Mỗi lượt đặt lịch chỉ cho một thú cưng.
- Thanh toán online bằng mã QR, hoặc trả tại quầy. Sau khi khách chuyển khoản, hệ thống tự nhận biết trong vài giây và chuyển lịch hẹn sang "Đã thanh toán". Khách không cần gửi ảnh chụp, y tá không cần kiểm tra tay.
- Xem danh sách lịch hẹn của mình, lọc theo thú cưng, trạng thái hoặc thời gian. Xem tiến độ từng dịch vụ trong lịch hẹn.

**Đánh giá dịch vụ**

- Chỉ khách đã dùng dịch vụ mới đánh giá được: lịch hẹn phải của chính khách và đã hoàn thành.
- Đánh giá từng dịch vụ trong lịch hẹn: 1–5 sao, kèm nhận xét (không bắt buộc, tối đa 1.000 ký tự). Sửa lại được, không tạo đánh giá trùng.
- Lịch hẹn hoàn thành mà chưa đánh giá thì có nhãn "Chưa đánh giá" trong danh sách lịch hẹn.

**Chuông thông báo**

- Khi bác sĩ bấm hoàn thành lịch hẹn, chuông trên thanh menu của khách hiện ngay thông báo mời đánh giá, không cần tải lại trang. Email báo hoàn tất cũng có link đánh giá.
- Bấm vào thông báo thì mở thẳng phần đánh giá của lịch hẹn đó. Đánh giá xong, thông báo tự chuyển thành đã đọc.

**Chat tư vấn**

- Lúc đầu chatbot AI trả lời, dùng đúng dịch vụ và giá có trong hệ thống.
- Hội thoại chuyển sang nhân viên khi khách bấm "Gặp nhân viên", khi câu hỏi cần tư vấn kỹ (bệnh, thuốc, khiếu nại…), hoặc khi bot không trả lời được hay trả lời chậm.
- Bot chờ tối đa 20 giây. Nếu nhân viên chưa nhận hội thoại sau 3 phút, hoặc đang ngoài giờ làm việc, hệ thống báo khách sẽ được trả lời sau.
- Muốn hỏi về lịch hẹn hoặc hồ sơ của mình thì phải đăng nhập.

## 2. Bác sĩ

- Xem lịch làm việc theo tuần (thứ Hai đến thứ Bảy, 08:00–16:00), có đánh dấu các buổi nghỉ đã được duyệt.
- Đăng ký nghỉ cho tuần sau, tối đa một buổi mỗi tuần. Buổi nghỉ chỉ có hiệu lực khi Admin duyệt.
- Xem các lịch hẹn được giao cho mình, kèm thông tin khách, thú cưng và dịch vụ.
- Ghi hồ sơ bệnh án (ghi chú khám, tình trạng sức khỏe, cân nặng) và đánh dấu từng dịch vụ đã làm xong.

## 3. Y tá

- Xem và tra cứu lịch hẹn của mọi khách, để hướng dẫn khách đến đúng bác sĩ khi khách tới cơ sở.
- Xem lịch làm việc và lịch nghỉ của tất cả bác sĩ (chỉ xem, không sửa).
- Xem hồ sơ bệnh án của mọi thú cưng.
- Thu tiền tại quầy: hiện mã QR cho khách quét, rồi xác nhận đã nhận tiền.
- Nhận các cuộc chat do chatbot chuyển sang, xem lại phần khách đã chat với bot, rồi nhắn tin tư vấn trực tiếp.

## 4. Admin

- Quản lý tài khoản khách: xem, tìm kiếm, khóa hoặc mở khóa.
- Quản lý tài khoản nhân viên: tạo tài khoản bằng email Google của người đó, sửa thông tin, phân quyền, vô hiệu hóa.
  - Phân được mọi vai trò: Admin, Bác sĩ, Y tá, Khách.
  - Nhập email đã có tài khoản thì hệ thống tự điền họ tên, số điện thoại, ảnh, và cho đổi vai trò. Khách còn thú cưng hoặc lịch hẹn sắp tới thì có cảnh báo.
  - Không tự đổi vai trò hoặc tự khóa chính mình. Hệ thống luôn còn ít nhất một Admin hoạt động. Bác sĩ còn lịch hẹn sắp tới thì không đổi sang vai trò khác được.
- Quản lý dịch vụ: tên, loại, giá, thời lượng, mô tả, hình ảnh, trạng thái, có hiện ở trang chủ hay không (dịch vụ nổi bật). Thêm loại dịch vụ mới.
- Quản lý nội dung trang chủ: đoạn giới thiệu và hotline.
- Đăng bài viết: tiêu đề, mô tả ngắn, nội dung, ảnh bìa. Lưu nháp, hẹn giờ đăng, đặt ngày hết hạn (hết hạn thì tự ẩn), ghim lên thanh đầu trang. Sửa, xóa bài.
- Quản lý đánh giá: xem, lọc theo dịch vụ, số sao, trạng thái; ẩn nhận xét không phù hợp (quảng cáo, ngôn từ xấu). Nhận xét bị ẩn không hiện công khai và không tính vào điểm trung bình.
- Quản lý lịch làm việc của bác sĩ, duyệt hoặc từ chối yêu cầu nghỉ.
- Quản lý lịch hẹn: xem toàn bộ, lọc, cập nhật trạng thái, hủy kèm lý do.
- Xem thông tin thú cưng, chủ sở hữu và lịch sử dùng dịch vụ.

## 5. Tải ảnh

- Ảnh đại diện, ảnh thú cưng, ảnh dịch vụ, ảnh nhân viên, ảnh bìa bài viết: bấm **Chọn ảnh** hoặc kéo thả ảnh vào khung. Vẫn dán được link ảnh nếu muốn.
- Chỉ nhận JPG, PNG, WebP, tối đa 2 MB.

## 6. Email gửi cho khách

- Đặt lịch thành công.
- Thanh toán online thành công.
- Lịch hẹn đã hoàn thành, kèm link mời đánh giá dịch vụ.
- Có tin nhắn mới từ nhân viên khi khách đã rời trang chat.
