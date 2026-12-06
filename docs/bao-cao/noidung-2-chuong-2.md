# CHƯƠNG 2: PHÂN TÍCH THIẾT KẾ HỆ THỐNG
## 1. Sơ đồ tổng quan usecase của hệ thống
Tác nhân tham gia vào hệ thống:
- Khách vãng lai
- Khách hàng
- Bác sĩ
- Y tá
- Quản trị viên
- Hệ thống ngoài: Google (xác thực), Google Gemini (AI), cổng thanh toán (payOS / SePay)
!TABLE Mô tả tác nhân của hệ thống
| STT | Tác nhân | Mô tả |
| 1 | Khách vãng lai | Người truy cập website khi chưa đăng nhập. Xem trang chủ, giới thiệu, hỏi đáp, đội ngũ bác sĩ, bài viết Góc chăm sóc; tìm kiếm, lọc và xem chi tiết dịch vụ kèm đánh giá; chat với trợ lý ảo và yêu cầu gặp nhân viên tư vấn. |
| 2 | Khách hàng | Chủ thú cưng đã đăng nhập bằng Google. Kế thừa chức năng của khách vãng lai; cập nhật thông tin cá nhân, quản lý thú cưng và dịch vụ yêu thích, đặt lịch hẹn, thanh toán online, theo dõi và hủy lịch hẹn, đánh giá dịch vụ, xem hồ sơ khám bệnh. |
| 3 | Bác sĩ | Nhân viên khám bệnh. Xem lịch làm việc, đăng ký lịch nghỉ, xem lịch hẹn được phân công, cập nhật hồ sơ bệnh án, xem hồ sơ thú cưng đã khám. |
| 4 | Y tá | Nhân viên tiếp đón. Xem lịch hẹn, lịch làm việc và lịch nghỉ của tất cả bác sĩ; check-in khi khách đến; tiếp nhận thanh toán tại quầy; tra cứu hồ sơ bệnh án; tư vấn khách qua chat khi trợ lý ảo chuyển sang. |
| 5 | Quản trị viên | Người quản lý phòng khám, kế thừa toàn bộ chức năng của y tá. Xem bảng điều khiển; quản lý tài khoản người dùng, tài khoản nhân viên, dịch vụ, lịch làm việc, lịch nghỉ, lịch hẹn, thanh toán, thú cưng, tin tức và đánh giá. |
| 6 | Hệ thống ngoài | Google xác thực tài khoản; Google Gemini sinh câu trả lời cho trợ lý ảo; cổng thanh toán (payOS / SePay) tạo mã QR và báo kết quả giao dịch về hệ thống. |
Biểu đồ usecase tổng quát của hệ thống:
!LANDFIG ../phan-tich-thiet-ke/usecase/png/UC-00-TongQuat.png | Usecase tổng quát của hệ thống
## 2. Một số chức năng chính của hệ thống
### 2.1. Đăng ký và đăng nhập bằng Google
Mô tả chức năng: Hệ thống không có mật khẩu riêng. Người dùng đăng nhập bằng tài khoản Google; lần đầu đăng nhập, hệ thống tự tạo tài khoản vai trò khách hàng. Bác sĩ, y tá, quản trị viên dùng email Google mà quản trị viên đã khai báo và được chuyển tới cổng riêng theo vai trò.
!TABLE Kịch bản chức năng Đăng ký và đăng nhập bằng Google
| Tên use case | Đăng ký / đăng nhập bằng Google |
| Tác nhân | Khách vãng lai, nhân viên; hệ thống ngoài Google |
| Điều kiện | Người dùng chưa đăng nhập, có tài khoản Google |
| Đảm bảo tối thiểu | Người dùng được đăng nhập lại |
| Đảm bảo thành công | Người dùng đăng nhập thành công, được chuyển tới trang phù hợp với vai trò |
| Chuỗi sự kiện chính | 1. Người dùng nhấn "Đăng nhập bằng Google".<br>2. Google mở cửa sổ đăng nhập, người dùng chọn tài khoản và đồng ý chia sẻ thông tin.<br>3. Google trả mã xác thực (ID token) về trình duyệt, trình duyệt gửi lên hệ thống.<br>4. Hệ thống kiểm tra mã với Google, tìm tài khoản theo mã Google hoặc email.<br>5. Chưa có tài khoản thì hệ thống tạo tài khoản vai trò Khách hàng, lấy họ tên và ảnh từ Google.<br>6. Hệ thống hủy các phiên cũ, tạo phiên đăng nhập mới (JWT hạn 7 ngày).<br>7. Khách hàng được chuyển về trang đang xem; bác sĩ, y tá, quản trị viên được chuyển tới cổng riêng. |
| Ngoại lệ | • Mã xác thực không hợp lệ hoặc email chưa xác minh: hệ thống thông báo đăng nhập thất bại.<br>• Tài khoản bị khóa: hệ thống thông báo tài khoản bị khóa, đề nghị liên hệ quản trị viên. |
### 2.2. Cập nhật thông tin cá nhân
Mô tả chức năng: Khách hàng sửa họ tên, số điện thoại, địa chỉ và ảnh đại diện. Số điện thoại và địa chỉ được dùng để phòng khám liên hệ khi đặt lịch.
!TABLE Kịch bản chức năng Cập nhật thông tin cá nhân
| Tên use case | Cập nhật thông tin cá nhân |
| Tác nhân | Khách hàng |
| Điều kiện | Khách hàng đã đăng nhập |
| Đảm bảo tối thiểu | Thông tin cũ được giữ nguyên nếu lưu thất bại |
| Đảm bảo thành công | Thông tin mới được lưu và hiển thị trên đầu trang |
| Chuỗi sự kiện chính | 1. Khách hàng mở trang Tài khoản.<br>2. Hệ thống hiển thị họ tên, email, số điện thoại, địa chỉ, ảnh đại diện hiện tại.<br>3. Khách hàng chọn ảnh đại diện mới (nếu muốn); hệ thống kiểm tra định dạng, dung lượng, lưu ảnh và hiển thị ảnh xem trước.<br>4. Khách hàng sửa họ tên, số điện thoại, địa chỉ và nhấn Lưu.<br>5. Hệ thống kiểm tra dữ liệu, lưu thông tin mới.<br>6. Hệ thống thông báo đã lưu, cập nhật tên và ảnh trên đầu trang. |
| Ngoại lệ | • Ảnh sai định dạng hoặc quá dung lượng: hệ thống thông báo ảnh không hợp lệ.<br>• Họ tên trống hoặc số điện thoại sai định dạng: hệ thống báo lỗi tại trường tương ứng. |
### 2.3. Quản lý thú cưng của tôi
Mô tả chức năng: Khách hàng thêm, sửa thông tin các bé cưng của mình (tên, loài, giới tính, giống, ngày sinh, cân nặng, đặc điểm nhận dạng, triệt sản, ảnh) và xem hồ sơ khám của từng bé.
!TABLE Kịch bản chức năng Thêm / sửa thú cưng
| Tên use case | Thêm / sửa thú cưng của tôi |
| Tác nhân | Khách hàng |
| Điều kiện | Khách hàng đã đăng nhập |
| Đảm bảo tối thiểu | Khách hàng được nhập lại |
| Đảm bảo thành công | Thú cưng được lưu và hiện trong danh sách Thú cưng của tôi |
| Chuỗi sự kiện chính | 1. Khách hàng mở trang Thú cưng của tôi, nhấn Thêm thú cưng hoặc Sửa trên một bé.<br>2. Hệ thống hiển thị form trống hoặc thông tin hiện tại.<br>3. Khách hàng chọn ảnh của bé (nếu có); hệ thống lưu ảnh và trả đường dẫn.<br>4. Khách hàng nhập tên, loài, giới tính, giống, ngày sinh, cân nặng, đặc điểm, triệt sản, ghi chú và nhấn Lưu.<br>5. Hệ thống kiểm tra dữ liệu: cân nặng 0–200 kg, ngày sinh không ở tương lai.<br>6. Thêm mới: hệ thống tạo thú cưng với chủ là khách hàng. Sửa: hệ thống kiểm tra bé thuộc khách hàng rồi lưu.<br>7. Hệ thống thông báo thành công và cập nhật danh sách. |
| Ngoại lệ | • Thiếu tên, loài, giới tính hoặc dữ liệu sai: hệ thống báo lỗi tại trường tương ứng.<br>• Sửa thú cưng không thuộc khách hàng: hệ thống báo lỗi không có quyền. |
### 2.4. Tìm kiếm, lọc dịch vụ
Mô tả chức năng: Người dùng tìm dịch vụ theo từ khóa, lọc theo loại dịch vụ, khoảng giá, thời lượng, sắp xếp kết quả và xem chi tiết dịch vụ kèm điểm đánh giá.
!TABLE Kịch bản chức năng Tìm kiếm, lọc dịch vụ
| Tên use case | Tìm kiếm, lọc dịch vụ |
| Tác nhân | Khách vãng lai, khách hàng |
| Điều kiện | Không |
| Đảm bảo tối thiểu | Người dùng được tìm kiếm lại |
| Đảm bảo thành công | Danh sách dịch vụ phù hợp được hiển thị |
| Chuỗi sự kiện chính | 1. Người dùng mở trang Dịch vụ.<br>2. Hệ thống lấy danh sách loại dịch vụ và hiển thị bộ lọc.<br>3. Người dùng nhập từ khóa, chọn loại dịch vụ, khoảng giá, khoảng thời lượng, cách sắp xếp.<br>4. Hệ thống tìm dịch vụ đang cung cấp theo bộ lọc, kèm điểm đánh giá, rồi hiển thị danh sách.<br>5. Người dùng chọn một dịch vụ để xem chi tiết.<br>6. Hệ thống hiển thị mô tả, quy trình, lưu ý, giá, thời lượng, nhận xét, nút Yêu thích và Đặt lịch. |
| Ngoại lệ | • Không có dịch vụ phù hợp: hệ thống hiển thị trạng thái rỗng, gợi ý xóa bộ lọc. |
### 2.5. Đặt lịch hẹn
Mô tả chức năng: Khách hàng chọn thú cưng, một hoặc nhiều dịch vụ, ngày khám; hệ thống tính tổng thời lượng và tổng tiền, chỉ hiển thị các khung giờ có ít nhất một bác sĩ rảnh suốt thời lượng đó. Khách chọn giờ, bác sĩ, phương thức thanh toán và xác nhận.
!TABLE Kịch bản chức năng Đặt lịch hẹn
| Tên use case | Đặt lịch hẹn |
| Tác nhân | Khách hàng |
| Điều kiện | Khách hàng đã đăng nhập và có ít nhất một thú cưng |
| Đảm bảo tối thiểu | Không có lịch hẹn nào được tạo khi đặt thất bại |
| Đảm bảo thành công | Lịch hẹn được tạo ở trạng thái Đã đặt, giữ đúng giờ của bác sĩ đã chọn |
| Chuỗi sự kiện chính | 1. Khách hàng mở trang Đặt lịch (hoặc nhấn Đặt lịch từ một dịch vụ).<br>2. Khách hàng chọn thú cưng, dịch vụ và ngày khám.<br>3. Hệ thống lấy giá, thời lượng các dịch vụ, tính tổng thời lượng và tổng tiền.<br>4. Hệ thống lấy giờ làm, lịch nghỉ đã duyệt và lịch hẹn còn hiệu lực trong ngày, lọc các khung giờ (bước 30 phút) có ít nhất một bác sĩ rảnh và thú cưng chưa có lịch trùng.<br>5. Khách hàng chọn khung giờ; hệ thống hiển thị các bác sĩ rảnh.<br>6. Khách hàng chọn bác sĩ, nhập số điện thoại, địa chỉ, ghi chú, chọn phương thức thanh toán (Online / Tại quầy) và xác nhận.<br>7. Hệ thống kiểm tra lại bác sĩ còn trống và thú cưng không trùng lịch trong một giao dịch, rồi tạo lịch hẹn kèm dịch vụ, giá và thời lượng lúc đặt.<br>8. Thanh toán tại quầy: hệ thống gửi email xác nhận cho khách, thông báo lịch mới cho bác sĩ. Thanh toán online: hệ thống giữ chỗ và chuyển sang bước thanh toán (mục 2.6). |
| Ngoại lệ | • Ngày đã chọn hết chỗ: hệ thống thông báo, đề nghị chọn ngày khác.<br>• Bác sĩ vừa bị người khác đặt mất giờ, hoặc bé đã có lịch trùng giờ: hệ thống thông báo trùng lịch, đề nghị chọn giờ hoặc bác sĩ khác.<br>• Thiếu số điện thoại, địa chỉ hoặc số điện thoại sai định dạng: hệ thống báo lỗi. |
### 2.6. Thanh toán online
Mô tả chức năng: Khách hàng thanh toán lịch hẹn bằng cách quét mã QR VietQR. Khi tiền vào tài khoản, cổng thanh toán báo về hệ thống qua webhook, hệ thống tự đánh dấu lịch hẹn đã thanh toán mà không cần nhân viên đối soát.
!TABLE Kịch bản chức năng Thanh toán online
| Tên use case | Thanh toán online qua mã QR |
| Tác nhân | Khách hàng; hệ thống ngoài cổng thanh toán |
| Điều kiện | Lịch hẹn của khách chọn thanh toán online, chưa hủy, chưa thanh toán |
| Đảm bảo tối thiểu | Hệ thống ghi nhận yêu cầu thanh toán và hiển thị mã QR |
| Đảm bảo thành công | Giao dịch và lịch hẹn chuyển sang Đã thanh toán, khách nhận email xác nhận |
| Chuỗi sự kiện chính | 1. Ngay sau khi đặt lịch, hoặc khi khách nhấn Thanh toán trên một lịch hẹn chưa thanh toán, hệ thống lấy lịch hẹn và tổng tiền.<br>2. Có giao dịch đang chờ cùng số tiền thì hệ thống dùng lại mã QR cũ; nếu không, hệ thống tạo mã đơn mới với nội dung chuyển khoản chứa mã lịch hẹn.<br>3. Hệ thống lưu giao dịch Chờ thanh toán, hiển thị mã QR, số tiền, thông tin chuyển khoản.<br>4. Khách quét mã QR bằng ứng dụng ngân hàng và chuyển khoản.<br>5. Cổng thanh toán báo kết quả giao dịch về hệ thống (webhook).<br>6. Hệ thống kiểm tra chữ ký hoặc khóa API, đối chiếu mã lịch hẹn và số tiền.<br>7. Hệ thống cập nhật giao dịch và lịch hẹn Đã thanh toán, gửi email cho khách, thông báo lịch mới cho bác sĩ.<br>8. Giao diện kiểm tra trạng thái mỗi vài giây và hiển thị thanh toán thành công. |
| Ngoại lệ | • Lịch hẹn không thuộc khách, đã hủy hoặc đã thanh toán: hệ thống báo lỗi.<br>• Khách đóng mã QR khi chưa chuyển khoản: hệ thống hủy lịch giữ chỗ, quay về form đặt lịch.<br>• Quá 15 phút chưa nhận được tiền: hệ thống tự hủy lịch giữ chỗ để trả giờ trống cho bác sĩ.<br>• Số tiền hoặc nội dung chuyển khoản không khớp: lịch hẹn giữ Chưa thanh toán, y tá xác nhận thủ công. |
### 2.7. Hủy lịch hẹn
Mô tả chức năng: Khách hàng tự hủy lịch hẹn chưa check-in, chưa tới giờ hẹn, bắt buộc kèm lý do.
!TABLE Kịch bản chức năng Hủy lịch hẹn
| Tên use case | Hủy lịch hẹn |
| Tác nhân | Khách hàng |
| Điều kiện | Khách hàng đã đăng nhập, có lịch hẹn ở trạng thái Đã đặt |
| Đảm bảo tối thiểu | Lịch hẹn giữ nguyên trạng thái nếu hủy thất bại |
| Đảm bảo thành công | Lịch hẹn chuyển sang Đã hủy kèm lý do, giờ của bác sĩ được trả lại |
| Chuỗi sự kiện chính | 1. Khách hàng mở Lịch hẹn của tôi, chọn lịch hẹn và nhấn Hủy lịch.<br>2. Hệ thống hiển thị hộp thoại nhập lý do hủy.<br>3. Khách hàng nhập lý do và xác nhận.<br>4. Hệ thống kiểm tra lịch hẹn thuộc khách, chưa check-in và chưa tới giờ hẹn.<br>5. Hệ thống cập nhật trạng thái Đã hủy kèm lý do, vô hiệu mã QR đang chờ.<br>6. Hệ thống báo bác sĩ giờ đã trống, gửi email xác nhận hủy và cập nhật danh sách. |
| Ngoại lệ | • Lịch hẹn không thuộc khách: hệ thống báo lỗi không có quyền.<br>• Lịch đã check-in, đang khám hoặc đã tới giờ hẹn: hệ thống đề nghị liên hệ phòng khám để hủy.<br>• Không nhập lý do: hệ thống yêu cầu nhập lý do hủy. |
### 2.8. Đánh giá dịch vụ
Mô tả chức năng: Sau khi khám xong, khách hàng chấm sao (1–5) và nhận xét cho từng dịch vụ trong lịch hẹn. Chỉ người đã dùng dịch vụ mới đánh giá được, nên điểm đánh giá đáng tin cậy.
!TABLE Kịch bản chức năng Đánh giá dịch vụ
| Tên use case | Đánh giá dịch vụ |
| Tác nhân | Khách hàng |
| Điều kiện | Lịch hẹn của khách ở trạng thái Hoàn thành |
| Đảm bảo tối thiểu | Khách hàng được nhập lại |
| Đảm bảo thành công | Đánh giá được lưu và tính vào điểm trung bình của dịch vụ |
| Chuỗi sự kiện chính | 1. Khách hàng mở lịch hẹn đã hoàn thành từ danh sách hoặc từ thông báo mời đánh giá.<br>2. Hệ thống hiển thị form đánh giá cho từng dịch vụ.<br>3. Khách hàng chọn số sao, nhập nhận xét và nhấn Gửi.<br>4. Hệ thống kiểm tra lịch hẹn thuộc khách và đã hoàn thành, số sao trong 1–5, nhận xét tối đa 1.000 ký tự.<br>5. Hệ thống lưu đánh giá từng dịch vụ (gửi lại thì sửa đánh giá cũ).<br>6. Hệ thống đánh dấu đã đọc thông báo mời đánh giá và hiển thị lời cảm ơn. |
| Ngoại lệ | • Lịch hẹn chưa hoàn thành: hệ thống thông báo chỉ đánh giá được lịch đã khám xong.<br>• Dữ liệu không hợp lệ: hệ thống báo lỗi. |
### 2.9. Chat với trợ lý ảo
Mô tả chức năng: Khách vãng lai và khách hàng hỏi đáp với trợ lý ảo Gemini ở góc màn hình. Trợ lý tra dữ liệu thật của phòng khám (dịch vụ, giá, giờ trống bác sĩ; với khách hàng thì thêm thú cưng, lịch hẹn, hồ sơ khám của chính họ), có thể mở thẻ đặt lịch hoặc hủy lịch ngay trong khung chat, và chuyển sang y tá khi cần.
!TABLE Kịch bản chức năng Chat với trợ lý ảo
| Tên use case | Chat với trợ lý ảo |
| Tác nhân | Khách vãng lai, khách hàng; hệ thống ngoài Google Gemini |
| Điều kiện | Không (khách vãng lai chỉ xem được thông tin chung) |
| Đảm bảo tối thiểu | Tin nhắn của khách được lưu vào cuộc trò chuyện |
| Đảm bảo thành công | Khách nhận câu trả lời dựa trên dữ liệu thật, hoặc được chuyển sang y tá |
| Chuỗi sự kiện chính | 1. Người dùng mở khung chat và nhập câu hỏi.<br>2. Hệ thống lưu tin nhắn, kiểm tra dấu hiệu cấp cứu và câu chào hỏi đơn giản.<br>3. Hệ thống gửi câu hỏi, 10 tin nhắn gần nhất và danh sách công cụ theo vai trò người dùng tới Gemini.<br>4. Gemini chọn công cụ cần dùng; hệ thống chạy công cụ trên cơ sở dữ liệu với quyền của người đang chat và trả kết quả cho Gemini.<br>5. Gemini viết câu trả lời; hệ thống lưu và hiển thị câu trả lời kèm liên kết tới dịch vụ được nhắc tới. |
| Ngoại lệ | • Câu có dấu hiệu cấp cứu (khó thở, co giật, ngộ độc…): hệ thống hiện hotline và chuyển ngay sang y tá.<br>• Khách hỏi triệu chứng, thuốc, khiếu nại hoặc muốn gặp người thật: cuộc trò chuyện chuyển sang chờ y tá.<br>• Khách hàng muốn đặt hoặc hủy lịch: hệ thống hiện thẻ đặt lịch / thẻ xác nhận hủy trong khung chat.<br>• Gemini lỗi hoặc quá thời gian: hệ thống báo trợ lý đang bận, giữ chế độ bot để khách hỏi lại hoặc tự bấm gặp nhân viên. |
### 2.10. Đăng ký lịch nghỉ
Mô tả chức năng: Bác sĩ đăng ký nghỉ theo buổi (sáng / chiều) cho tuần sau. Yêu cầu chờ quản trị viên duyệt; buổi nghỉ đã duyệt bị loại khỏi các khung giờ khách đặt được.
!TABLE Kịch bản chức năng Đăng ký lịch nghỉ
| Tên use case | Đăng ký lịch nghỉ |
| Tác nhân | Bác sĩ |
| Điều kiện | Bác sĩ đã đăng nhập |
| Đảm bảo tối thiểu | Bác sĩ được gửi lại yêu cầu |
| Đảm bảo thành công | Yêu cầu nghỉ được tạo ở trạng thái Chờ duyệt |
| Chuỗi sự kiện chính | 1. Bác sĩ nhấn Đăng ký lịch nghỉ.<br>2. Hệ thống hiển thị form đăng ký nghỉ.<br>3. Bác sĩ chọn ngày, buổi (sáng / chiều), nhập lý do, ghi chú và gửi.<br>4. Hệ thống kiểm tra lý do không trống (tối đa 500 ký tự), ngày thuộc tuần sau, là ngày làm việc và buổi này chưa đăng ký.<br>5. Hệ thống tạo yêu cầu nghỉ Chờ duyệt, kèm cảnh báo nếu buổi đó đã có lịch hẹn.<br>6. Hệ thống thông báo đã gửi, chờ quản trị viên duyệt. |
| Ngoại lệ | • Dữ liệu không hợp lệ hoặc buổi đã đăng ký: hệ thống báo lỗi kèm lý do. |
### 2.11. Cập nhật hồ sơ bệnh án
Mô tả chức năng: Bác sĩ ghi kết quả khám (ghi chú, tình trạng sức khỏe, cân nặng), đánh dấu từng dịch vụ đã làm xong và hoàn thành lịch hẹn. Khi hoàn thành, khách nhận email kết quả khám và thông báo mời đánh giá.
!TABLE Kịch bản chức năng Cập nhật hồ sơ bệnh án
| Tên use case | Cập nhật hồ sơ bệnh án |
| Tác nhân | Bác sĩ |
| Điều kiện | Lịch hẹn được phân công cho bác sĩ, chưa hoàn thành, chưa hủy |
| Đảm bảo tối thiểu | Hồ sơ cũ được giữ nguyên nếu lưu thất bại |
| Đảm bảo thành công | Hồ sơ khám được lưu; nếu nhấn Hoàn thành thì lịch hẹn chuyển sang Hoàn thành |
| Chuỗi sự kiện chính | 1. Bác sĩ chọn lịch hẹn; hệ thống hiển thị thông tin bé, chủ, dịch vụ và các lần khám trước.<br>2. Bác sĩ nhập ghi chú khám, tình trạng sức khỏe, cân nặng, đánh dấu dịch vụ đã làm xong.<br>3. Bác sĩ nhấn Lưu hoặc Hoàn thành.<br>4. Hệ thống kiểm tra lịch thuộc phân công, ghi chú không trống, cân nặng hợp lệ; nếu Hoàn thành thì mọi dịch vụ phải xong.<br>5. Hệ thống lưu hồ sơ khám và đánh dấu các dịch vụ đã xong.<br>6. Nhấn Lưu: lịch hẹn chuyển sang Đang khám. Nhấn Hoàn thành: lịch hẹn chuyển sang Hoàn thành, hệ thống gửi email kết quả khám và mời khách đánh giá. |
| Ngoại lệ | • Lịch hẹn không thuộc phân công: hệ thống báo lỗi không có quyền.<br>• Lịch hẹn đã hoàn thành hoặc đã hủy: hệ thống báo không thể cập nhật.<br>• Hoàn thành khi còn dịch vụ chưa xong: hệ thống yêu cầu hoàn thành mọi dịch vụ. |
### 2.12. Check-in khi khách đến
Mô tả chức năng: Khi khách đến phòng khám, y tá check-in lịch hẹn; bác sĩ thấy ngay bé đã đến trên danh sách của mình.
!TABLE Kịch bản chức năng Check-in
| Tên use case | Check-in khi khách đến |
| Tác nhân | Y tá |
| Điều kiện | Y tá đã đăng nhập; lịch hẹn ở trạng thái Đã đặt |
| Đảm bảo tối thiểu | Lịch hẹn giữ nguyên trạng thái nếu thất bại |
| Đảm bảo thành công | Lịch hẹn chuyển sang Đã đến |
| Chuỗi sự kiện chính | 1. Y tá mở tab Lịch hẹn, lọc theo ngày, bác sĩ hoặc tên khách / bé / số điện thoại.<br>2. Hệ thống hiển thị danh sách lịch hẹn của mọi bác sĩ theo giờ.<br>3. Y tá chọn lịch hẹn của khách vừa đến, nhấn Check-in.<br>4. Hệ thống kiểm tra trạng thái Đã đặt, cập nhật sang Đã đến.<br>5. Hệ thống thông báo check-in thành công. |
| Ngoại lệ | • Lịch hẹn không ở trạng thái Đã đặt: hệ thống báo không check-in được. |
### 2.13. Tiếp nhận thanh toán tại quầy
Mô tả chức năng: Với lịch hẹn chưa thanh toán, y tá tạo mã QR cho khách quét tại quầy, hoặc xác nhận đã nhận tiền khi khách trả tiền mặt hay chuyển khoản sai nội dung.
!TABLE Kịch bản chức năng Tiếp nhận thanh toán tại quầy
| Tên use case | Tiếp nhận thanh toán tại quầy |
| Tác nhân | Y tá; khách hàng; hệ thống ngoài cổng thanh toán |
| Điều kiện | Y tá đã đăng nhập; lịch hẹn chưa thanh toán, chưa hủy |
| Đảm bảo tối thiểu | Lịch hẹn giữ Chưa thanh toán nếu thất bại |
| Đảm bảo thành công | Lịch hẹn chuyển sang Đã thanh toán, ghi nhận người xác nhận |
| Chuỗi sự kiện chính | 1. Y tá mở tab Thanh toán, tìm lịch hẹn chưa thanh toán của khách.<br>2. Hệ thống hiển thị dịch vụ và tổng tiền.<br>3. Y tá nhấn Tạo mã QR chuyển khoản; hệ thống tạo giao dịch Tại quầy và hiển thị mã QR.<br>4. Khách quét mã và chuyển khoản; cổng thanh toán báo kết quả về hệ thống.<br>5. Hệ thống đối chiếu mã lịch hẹn và số tiền, cập nhật Đã thanh toán, gửi email cho khách.<br>6. Khách trả tiền mặt: y tá nhấn Xác nhận đã nhận tiền; hệ thống cập nhật Đã thanh toán và ghi tên y tá xác nhận. |
| Ngoại lệ | • Lịch hẹn đã thanh toán: hệ thống báo lỗi.<br>• Chuyển khoản sai nội dung hoặc số tiền: hệ thống không tự khớp, y tá xác nhận thủ công. |
### 2.14. Quản lý tài khoản nhân viên
Mô tả chức năng: Quản trị viên thêm, sửa, khóa tài khoản bác sĩ, y tá, quản trị viên bằng email Google của họ. Hệ thống giữ ràng buộc: luôn còn ít nhất một quản trị viên; không bỏ vai trò hay khóa bác sĩ còn lịch hẹn sắp tới.
!TABLE Kịch bản chức năng Thêm tài khoản nhân viên
| Tên use case | Thêm tài khoản nhân viên |
| Tác nhân | Quản trị viên |
| Điều kiện | Quản trị viên đã đăng nhập |
| Đảm bảo tối thiểu | Quản trị viên được nhập lại |
| Đảm bảo thành công | Tài khoản nhân viên được tạo hoặc cập nhật vai trò |
| Chuỗi sự kiện chính | 1. Quản trị viên nhấn Thêm nhân viên, nhập email Google.<br>2. Hệ thống tìm tài khoản theo email; nếu đã có thì điền sẵn thông tin, báo số thú cưng và lịch hẹn sắp tới của tài khoản đó.<br>3. Quản trị viên nhập họ tên, số điện thoại, vai trò, số năm kinh nghiệm, thành tích và nhấn Lưu.<br>4. Hệ thống kiểm tra dữ liệu.<br>5. Email chưa có tài khoản: hệ thống tạo tài khoản với vai trò đã chọn. Email đã có: hệ thống kiểm tra ràng buộc đổi vai trò, cập nhật và hủy phiên cũ để người đó nhận vai trò mới.<br>6. Hệ thống thông báo thành công. |
| Ngoại lệ | • Dữ liệu không hợp lệ: hệ thống báo lỗi.<br>• Đổi vai trò vi phạm ràng buộc (bác sĩ còn lịch hẹn, quản trị viên cuối cùng): hệ thống báo lý do và không lưu. |
### 2.15. Quản lý dịch vụ
Mô tả chức năng: Quản trị viên thêm, sửa dịch vụ, chuyển dịch vụ sang Ngừng cung cấp và quản lý loại dịch vụ. Dịch vụ ngừng cung cấp không hiện với khách; lịch hẹn cũ giữ nguyên giá đã chốt.
!TABLE Kịch bản chức năng Thêm dịch vụ
| Tên use case | Thêm dịch vụ |
| Tác nhân | Quản trị viên |
| Điều kiện | Quản trị viên đã đăng nhập |
| Đảm bảo tối thiểu | Quản trị viên được nhập lại |
| Đảm bảo thành công | Dịch vụ mới được lưu và hiện trong danh sách |
| Chuỗi sự kiện chính | 1. Quản trị viên nhấn Thêm dịch vụ.<br>2. Hệ thống lấy danh sách loại dịch vụ và hiển thị form.<br>3. Quản trị viên nhập tên, loại, giá, thời lượng, mô tả, quy trình, lưu ý, ảnh, trạng thái và nhấn Lưu.<br>4. Hệ thống kiểm tra tên, loại, giá ≥ 0, thời lượng 1–480 phút, độ dài mô tả.<br>5. Hệ thống lưu dịch vụ mới, thông báo thành công và làm mới danh sách. |
| Ngoại lệ | • Dữ liệu không hợp lệ: hệ thống báo lỗi tại trường tương ứng. |
### 2.16. Duyệt lịch nghỉ của bác sĩ
Mô tả chức năng: Quản trị viên xem các yêu cầu nghỉ kèm cảnh báo (buổi nghỉ đã có lịch hẹn, vượt một buổi nghỉ mỗi tuần) và duyệt hoặc từ chối.
!TABLE Kịch bản chức năng Duyệt lịch nghỉ
| Tên use case | Duyệt / từ chối yêu cầu nghỉ |
| Tác nhân | Quản trị viên |
| Điều kiện | Quản trị viên đã đăng nhập; có yêu cầu nghỉ Chờ duyệt |
| Đảm bảo tối thiểu | Yêu cầu giữ nguyên trạng thái nếu thất bại |
| Đảm bảo thành công | Yêu cầu được duyệt hoặc từ chối, ghi người duyệt và thời điểm duyệt |
| Chuỗi sự kiện chính | 1. Quản trị viên mở danh sách yêu cầu nghỉ, lọc theo trạng thái.<br>2. Hệ thống hiển thị danh sách, kèm cảnh báo buổi nghỉ có lịch hẹn hoặc vượt một buổi mỗi tuần.<br>3. Quản trị viên chọn yêu cầu, chọn Duyệt hoặc Từ chối, nhập lý do từ chối hoặc ghi chú.<br>4. Hệ thống cập nhật trạng thái, người duyệt, thời điểm duyệt.<br>5. Buổi nghỉ đã duyệt bị loại khỏi các khung giờ khách đặt được; hệ thống thông báo thành công. |
| Ngoại lệ | • Từ chối mà không nhập lý do: hệ thống yêu cầu nhập lý do.<br>• Yêu cầu đã được xử lý trước đó: hệ thống báo lỗi. |
### 2.17. Quản lý lịch hẹn
Mô tả chức năng: Quản trị viên xem, tìm lịch hẹn theo khoảng ngày, bác sĩ, trạng thái; đổi ngày giờ hoặc bác sĩ của lịch hẹn chưa khám; cập nhật trạng thái hoặc hủy lịch hẹn kèm lý do.
!TABLE Kịch bản chức năng Đổi lịch hẹn
| Tên use case | Đổi ngày giờ / bác sĩ của lịch hẹn |
| Tác nhân | Quản trị viên |
| Điều kiện | Quản trị viên đã đăng nhập; lịch hẹn chưa khám |
| Đảm bảo tối thiểu | Lịch hẹn giữ nguyên nếu đổi thất bại |
| Đảm bảo thành công | Lịch hẹn có ngày giờ, bác sĩ mới; khách và bác sĩ nhận thông báo |
| Chuỗi sự kiện chính | 1. Quản trị viên chọn lịch hẹn, nhấn Đổi lịch.<br>2. Hệ thống lấy lịch hẹn và tổng thời lượng.<br>3. Quản trị viên chọn ngày, giờ, bác sĩ mới và nhấn Lưu.<br>4. Hệ thống tính giờ kết thúc, kiểm tra bác sĩ làm việc, không nghỉ, không trùng lịch và thú cưng không trùng lịch (bỏ qua chính lịch hẹn này).<br>5. Hệ thống cập nhật ngày giờ, bác sĩ, gửi thông báo đổi lịch cho khách và bác sĩ. |
| Ngoại lệ | • Lịch hẹn đã khám: hệ thống thông báo chỉ đổi được lịch chưa khám.<br>• Bác sĩ không rảnh hoặc trùng lịch: hệ thống đề nghị chọn giờ hoặc bác sĩ khác. |
## 3. Biểu đồ hoạt động
### 3.1. Đăng ký và đăng nhập bằng Google
!FIG ../phan-tich-thiet-ke/activity/png/AD-01a-DangKyDangNhapGoogle.png | Module đăng ký và đăng nhập bằng Google
Biểu đồ hoạt động mô tả quy trình đăng nhập có ba làn: người dùng, Google và hệ thống. Người dùng nhấn đăng nhập, Google trả mã xác thực, hệ thống kiểm tra mã rồi tìm hoặc tạo tài khoản. Tài khoản bị khóa thì dừng; ngược lại hệ thống hủy phiên cũ, tạo phiên mới và chuyển người dùng tới trang theo vai trò.
### 3.2. Cập nhật thông tin cá nhân
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.5-CapNhatThongTinCaNhan.png | Module cập nhật thông tin cá nhân
Khách hàng mở trang tài khoản, có thể đổi ảnh đại diện trước. Khi nhấn Lưu, hệ thống kiểm tra họ tên và số điện thoại; dữ liệu sai thì báo lỗi để nhập lại, hợp lệ thì lưu và cập nhật đầu trang.
### 3.3. Thêm / sửa thú cưng
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.10b-ThemSuaThuCung.png | Module thêm / sửa thú cưng
Khách hàng mở form thêm hoặc sửa, chọn ảnh và nhập thông tin bé. Hệ thống kiểm tra dữ liệu, lặp lại đến khi hợp lệ. Thêm mới thì tạo thú cưng thuộc khách; sửa thì kiểm tra quyền sở hữu trước khi lưu.
### 3.4. Tìm kiếm, lọc dịch vụ
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.13-TimKiemLocDichVu.png | Module tìm kiếm, lọc dịch vụ
Người dùng nhập từ khóa và chọn bộ lọc. Không có kết quả thì hệ thống hiển thị trạng thái rỗng và gợi ý xóa bộ lọc; có kết quả thì hiển thị danh sách, người dùng có thể mở chi tiết dịch vụ.
### 3.5. Đặt lịch hẹn
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.14-DatLichHen.png | Module đặt lịch hẹn
Biểu đồ có hai vòng lặp. Vòng thứ nhất tìm ngày còn khung giờ trống theo dịch vụ đã chọn. Vòng thứ hai kiểm tra lại bác sĩ và thú cưng ngay trước khi lưu, vì giờ trống có thể vừa bị người khác đặt mất. Sau khi tạo lịch, luồng tách theo phương thức thanh toán tại quầy hoặc online.
### 3.6. Thanh toán online
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.15a-ThanhToanOnline.png | Module thanh toán online qua mã QR
Hệ thống tạo hoặc dùng lại mã QR, cổng thanh toán báo kết quả về qua webhook. Hệ thống đối chiếu mã lịch hẹn và số tiền rồi cập nhật Đã thanh toán; song song đó, giao diện kiểm tra trạng thái mỗi vài giây đến khi thanh toán xong.
### 3.7. Hủy lịch hẹn
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.16b-HuyLichHen.png | Module hủy lịch hẹn
Khách nhập lý do hủy. Hệ thống kiểm tra quyền sở hữu và thời điểm: lịch đã bắt đầu khám hoặc đã tới giờ hẹn thì đề nghị liên hệ phòng khám, còn lại cập nhật Đã hủy.
### 3.8. Đánh giá dịch vụ
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.16c-DanhGiaDichVu.png | Module đánh giá dịch vụ
Khách chấm sao và nhận xét cho từng dịch vụ. Hệ thống chỉ nhận đánh giá của lịch đã hoàn thành, lưu từng dịch vụ một, rồi đánh dấu đã đọc thông báo mời đánh giá.
### 3.9. Đăng ký lịch nghỉ
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.18-DangKyLichNghi.png | Module đăng ký lịch nghỉ
Bác sĩ chọn ngày, buổi và lý do. Hệ thống kiểm tra ngày thuộc tuần sau, là ngày làm việc và chưa đăng ký, sau đó tạo yêu cầu Chờ duyệt kèm cảnh báo nếu buổi đó đã có lịch hẹn.
### 3.10. Cập nhật hồ sơ bệnh án
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.20-CapNhatHoSoBenhAn.png | Module cập nhật hồ sơ bệnh án
Bác sĩ nhập kết quả khám và đánh dấu dịch vụ đã xong. Nhấn Lưu thì lịch hẹn chuyển sang Đang khám; nhấn Hoàn thành thì hệ thống yêu cầu mọi dịch vụ đã xong, chuyển lịch hẹn sang Hoàn thành và gửi email kết quả cho khách.
### 3.11. Check-in khi khách đến
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.21b-CheckIn.png | Module check-in
Y tá chọn lịch hẹn của khách vừa đến. Hệ thống chỉ check-in lịch đang ở trạng thái Đã đặt và chuyển sang Đã đến.
### 3.12. Tiếp nhận thanh toán tại quầy
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.23a-ThanhToanTaiQuayQR.png | Module thanh toán tại quầy bằng chuyển khoản QR
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.23b-XacNhanDaNhanTien.png | Module y tá xác nhận đã nhận tiền
Luồng thứ nhất: y tá tạo mã QR, khách quét và chuyển khoản, hệ thống tự đối chiếu. Luồng thứ hai dùng khi khách trả tiền mặt hoặc chuyển sai nội dung: y tá xác nhận thủ công, hệ thống ghi tên người xác nhận.
### 3.13. Thêm tài khoản nhân viên
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.26a-ThemNhanVien.png | Module thêm tài khoản nhân viên
Quản trị viên nhập email Google. Email chưa có tài khoản thì hệ thống tạo mới; email đã có thì kiểm tra ràng buộc đổi vai trò, cập nhật và hủy phiên đăng nhập để người đó nhận vai trò mới.
### 3.14. Thêm dịch vụ
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.27a-ThemDichVu.png | Module thêm dịch vụ
Quản trị viên nhập thông tin dịch vụ. Hệ thống kiểm tra giá, thời lượng và độ dài mô tả, lặp lại đến khi hợp lệ rồi lưu dịch vụ mới.
### 3.15. Duyệt lịch nghỉ
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.28b-DuyetNghi.png | Module duyệt / từ chối yêu cầu nghỉ
Hệ thống duyệt qua từng yêu cầu để gắn cảnh báo trước khi hiển thị. Quản trị viên chọn duyệt hoặc từ chối; từ chối phải có lý do, yêu cầu đã xử lý thì không xử lý lại.
### 3.16. Đổi lịch hẹn
!FIG ../phan-tich-thiet-ke/activity/png/AD-2.29b-DoiLichHen.png | Module đổi ngày giờ / bác sĩ của lịch hẹn
Quản trị viên chọn ngày, giờ, bác sĩ mới. Hệ thống kiểm tra bác sĩ làm việc, không nghỉ và không trùng lịch, lặp lại đến khi hợp lệ, rồi cập nhật và báo cho khách và bác sĩ.
## 4. Cấu trúc cơ sở dữ liệu
### 4.1. Entity Relation Diagram
!FIG ../phan-tich-thiet-ke/erd/ERD-PetCare.png | Entity Relation Diagram
Cơ sở dữ liệu gồm 19 bảng, dùng bộ mã utf8mb4 để lưu đúng tiếng Việt. Sơ đồ vẽ theo tệp `backend/database/schema.sql`.
### 4.2. Mối quan hệ giữa các bảng
Hệ thống sử dụng các mối quan hệ một – nhiều (1–N), một – một (1–1) và nhiều – nhiều (N–N) để đáp ứng nghiệp vụ thực tế.
- Một người dùng (users) có thể:
    - Sở hữu nhiều thú cưng (pets) nếu là khách hàng.
    - Đặt nhiều lịch hẹn (appointments); nếu là bác sĩ thì được phân công nhiều lịch hẹn qua `appointments.doctor_id`.
    - Có nhiều phiên đăng nhập (session_tokens) và nhận nhiều thông báo (notifications).
    - Có giờ làm theo thứ (doctor_schedules) và nhiều yêu cầu nghỉ (doctor_leaves) nếu là bác sĩ.
    - Yêu thích nhiều dịch vụ, quan hệ N–N qua bảng trung gian favorites.
- Một lịch hẹn (appointments):
    - Gồm một hoặc nhiều dịch vụ (appointment_services); bảng này chụp lại tên, giá, thời lượng lúc đặt nên đổi giá dịch vụ sau này không ảnh hưởng lịch cũ.
    - Có tối đa một hồ sơ bệnh án (medical_records), quan hệ 1–1 nhờ ràng buộc UNIQUE trên `appointment_id`.
    - Có thể có nhiều giao dịch thanh toán (payments), vì mỗi lần tạo lại mã QR sinh một giao dịch mới.
    - Có nhiều đánh giá (service_reviews), mỗi dịch vụ trong lịch hẹn một đánh giá.
- Một dịch vụ (services) thuộc một loại dịch vụ (service_categories) và có nhiều ảnh (service_images).
- Một cuộc trò chuyện (conversations) có nhiều tin nhắn (messages); cuộc trò chuyện của khách vãng lai không gắn người dùng mà nhận diện bằng `guest_key`.
### 4.3. Mô tả các bảng chính
!TABLE Mô tả bảng users
| Cột | Kiểu dữ liệu | Mô tả |
| id | INT, khóa chính | Mã người dùng |
| email | VARCHAR(255), duy nhất | Email Google dùng để đăng nhập |
| google_id | VARCHAR(64), duy nhất | Mã tài khoản Google |
| full_name | VARCHAR(150) | Họ tên |
| avatar_url | VARCHAR(500) | Đường dẫn ảnh đại diện |
| phone, address | VARCHAR | Số điện thoại, địa chỉ liên hệ |
| role | ENUM | Vai trò: CUSTOMER, DOCTOR, NURSE, ADMIN |
| status | ENUM | Trạng thái tài khoản: ACTIVE, LOCKED |
| experience_years | INT | Số năm kinh nghiệm (bác sĩ) |
| achievements | TEXT | Thành tích, chuyên môn (bác sĩ) |
| created_at, updated_at | DATETIME | Thời điểm tạo, cập nhật |
!TABLE Mô tả bảng pets
| Cột | Kiểu dữ liệu | Mô tả |
| id | INT, khóa chính | Mã thú cưng |
| owner_id | INT, khóa ngoại → users | Chủ thú cưng |
| name | VARCHAR(100) | Tên bé |
| species, breed | VARCHAR | Loài, giống |
| gender | ENUM | Giới tính: MALE, FEMALE |
| birth_date | DATE | Ngày sinh |
| weight_kg | DECIMAL(5,2) | Cân nặng (kg) |
| identifying_marks | VARCHAR(255) | Đặc điểm nhận dạng |
| is_neutered | TINYINT(1) | Đã triệt sản hay chưa |
| avatar_url, note | VARCHAR, TEXT | Ảnh, ghi chú |
!TABLE Mô tả bảng services
| Cột | Kiểu dữ liệu | Mô tả |
| id | INT, khóa chính | Mã dịch vụ |
| category_id | INT, khóa ngoại → service_categories | Loại dịch vụ |
| name | VARCHAR(200) | Tên dịch vụ |
| description | TEXT | Mô tả |
| process_steps | TEXT | Quy trình thực hiện, mỗi bước một dòng |
| preparation_notes | TEXT | Lưu ý trước khi đến |
| aftercare_notes | TEXT | Chăm sóc tại nhà sau dịch vụ |
| target_species | VARCHAR(20) | Loài áp dụng: ALL, Chó, Mèo |
| price | INT | Giá (đồng) |
| duration_minutes | INT | Thời lượng (phút), dùng để tìm bác sĩ rảnh đủ lâu |
| is_featured | TINYINT(1) | Dịch vụ nổi bật |
| status | ENUM | ACTIVE (đang cung cấp), INACTIVE (ngừng) |
!TABLE Mô tả bảng appointments
| Cột | Kiểu dữ liệu | Mô tả |
| id | INT, khóa chính | Mã lịch hẹn |
| user_id | INT, khóa ngoại → users | Khách đặt lịch |
| pet_id | INT, khóa ngoại → pets | Thú cưng được khám |
| doctor_id | INT, khóa ngoại → users | Bác sĩ được phân công |
| start_at, end_at | DATETIME | Giờ bắt đầu, giờ kết thúc |
| total_duration | INT | Tổng thời lượng các dịch vụ (phút) |
| total_amount | INT | Tổng tiền (đồng) |
| status | ENUM | BOOKED, CHECKED_IN, IN_PROGRESS, COMPLETED, CANCELLED |
| payment_method | ENUM | ONLINE (QR), COUNTER (tại quầy) |
| payment_status | ENUM | UNPAID, PAID |
| source | ENUM | Nơi đặt: WEB (form) hoặc CHAT (chatbot) |
| cancel_reason, note | VARCHAR(500) | Lý do hủy, ghi chú của khách |
!TABLE Mô tả bảng appointment_services
| Cột | Kiểu dữ liệu | Mô tả |
| id | INT, khóa chính | Mã dòng |
| appointment_id | INT, khóa ngoại → appointments | Lịch hẹn |
| service_id | INT, khóa ngoại → services | Dịch vụ |
| service_name, price, duration_minutes | VARCHAR, INT | Tên, giá, thời lượng tại thời điểm đặt |
| is_done, done_at | TINYINT, DATETIME | Bác sĩ đã làm xong dịch vụ hay chưa, lúc nào |
!TABLE Mô tả bảng medical_records
| Cột | Kiểu dữ liệu | Mô tả |
| id | INT, khóa chính | Mã hồ sơ |
| appointment_id | INT, khóa ngoại, duy nhất | Lịch hẹn của lần khám (mỗi lịch một hồ sơ) |
| pet_id | INT, khóa ngoại → pets | Thú cưng |
| doctor_id | INT, khóa ngoại → users | Bác sĩ ghi hồ sơ |
| notes | TEXT | Ghi chú khám, chẩn đoán, lời dặn |
| health_status | VARCHAR(500) | Tình trạng sức khỏe |
| weight_kg | DECIMAL(5,2) | Cân nặng đo khi khám |
!TABLE Mô tả bảng payments
| Cột | Kiểu dữ liệu | Mô tả |
| id | INT, khóa chính | Mã giao dịch |
| appointment_id | INT, khóa ngoại → appointments | Lịch hẹn được thanh toán |
| order_code | BIGINT, duy nhất | Mã đơn gửi cổng thanh toán |
| amount | INT | Số tiền |
| method | ENUM | ONLINE (khách tự trả), COUNTER (tại quầy) |
| status | ENUM | PENDING, PAID, CANCELLED |
| checkout_url, qr_code | VARCHAR, TEXT | Liên kết thanh toán, mã QR |
| reference | VARCHAR(100) | Mã giao dịch ngân hàng |
| confirmed_by | INT | Y tá xác nhận (khi thu tay) |
| paid_at | DATETIME | Thời điểm nhận tiền |
!TABLE Mô tả bảng doctor_schedules và doctor_leaves
| Cột | Kiểu dữ liệu | Mô tả |
| doctor_schedules.doctor_id, weekday | INT, TINYINT, khóa chính ghép | Bác sĩ và thứ trong tuần (1 = thứ Hai) |
| doctor_schedules.start_time, end_time | TIME | Giờ bắt đầu, kết thúc làm việc |
| doctor_leaves.leave_date | DATE | Ngày nghỉ |
| doctor_leaves.session | ENUM | MORNING (sáng), AFTERNOON (chiều) |
| doctor_leaves.reason, note | VARCHAR(500) | Lý do nghỉ, ghi chú |
| doctor_leaves.status | ENUM | PENDING, APPROVED, REJECTED |
| doctor_leaves.reject_reason, admin_note | VARCHAR(500) | Lý do từ chối, ghi chú của quản trị viên |
| doctor_leaves.reviewed_by, reviewed_at | INT, DATETIME | Người duyệt, thời điểm duyệt |
!TABLE Mô tả bảng conversations và messages
| Cột | Kiểu dữ liệu | Mô tả |
| conversations.user_id, guest_key | INT, CHAR(36) | Khách đã đăng nhập, hoặc mã của khách vãng lai |
| conversations.guest_name, guest_phone | VARCHAR | Tên, số điện thoại khách vãng lai để lại khi gặp nhân viên |
| conversations.status | ENUM | BOT, WAITING_STAFF, WITH_STAFF, CLOSED |
| conversations.assigned_staff_id | INT | Y tá đang tư vấn |
| conversations.handover_reason | VARCHAR(255) | Lý do chuyển sang nhân viên |
| conversations.booking_draft | JSON | Lịch hẹn khách đang đặt dở trong khung chat |
| messages.sender_type | ENUM | USER, BOT, STAFF, SYSTEM |
| messages.content, meta | TEXT, JSON | Nội dung, dữ liệu kèm theo (thẻ đặt lịch, liên kết dịch vụ) |
### 4.4. Các bảng hỗ trợ
Ngoài các bảng chính, hệ thống còn sử dụng các bảng hỗ trợ để hoàn thiện chức năng:
- Phiên đăng nhập: session_tokens (lưu mã băm của JWT để có thể hủy phiên).
- Dịch vụ: service_categories, service_images, favorites, service_reviews.
- Nội dung: posts (bài viết Góc chăm sóc, thông báo), site_contents (nội dung tĩnh của trang).
- Thông báo: notifications (chuông thông báo cho khách và bác sĩ).
## 5. Sequence Diagrams
### 5.1. Đăng ký và đăng nhập bằng Google
!FIG ../phan-tich-thiet-ke/sequence/png/SD-01a-DangKyDangNhapGoogle.png | Sequence Diagram module đăng ký và đăng nhập bằng Google
### 5.2. Cập nhật thông tin cá nhân
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.5-CapNhatThongTinCaNhan.png | Sequence Diagram module cập nhật thông tin cá nhân
### 5.3. Thêm / sửa thú cưng
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.10b-ThemSuaThuCung.png | Sequence Diagram module thêm / sửa thú cưng
### 5.4. Tìm kiếm, lọc dịch vụ
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.13-TimKiemLocDichVu.png | Sequence Diagram module tìm kiếm, lọc dịch vụ
### 5.5. Đặt lịch hẹn
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.14-DatLichHen.png | Sequence Diagram module đặt lịch hẹn
### 5.6. Thanh toán online
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.15-ThanhToanOnline.png | Sequence Diagram module thanh toán online
### 5.7. Hủy lịch hẹn
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.16b-HuyLichHen.png | Sequence Diagram module hủy lịch hẹn
### 5.8. Đánh giá dịch vụ
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.16c-DanhGiaDichVu.png | Sequence Diagram module đánh giá dịch vụ
### 5.9. Đăng ký lịch nghỉ
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.18-DangKyLichNghi.png | Sequence Diagram module đăng ký lịch nghỉ
### 5.10. Cập nhật hồ sơ bệnh án
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.20-CapNhatHoSoBenhAn.png | Sequence Diagram module cập nhật hồ sơ bệnh án
### 5.11. Check-in khi khách đến
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.21b-CheckIn.png | Sequence Diagram module check-in
### 5.12. Tiếp nhận thanh toán tại quầy
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.23-ThanhToanTaiQuay.png | Sequence Diagram module thanh toán tại quầy
### 5.13. Thêm tài khoản nhân viên
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.26a-ThemNhanVien.png | Sequence Diagram module thêm tài khoản nhân viên
### 5.14. Thêm dịch vụ
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.27a-ThemDichVu.png | Sequence Diagram module thêm dịch vụ
### 5.15. Duyệt lịch nghỉ
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.28b-DuyetNghi.png | Sequence Diagram module duyệt lịch nghỉ
### 5.16. Đổi lịch hẹn
!FIG ../phan-tich-thiet-ke/sequence/png/SD-2.29b-DoiLichHen.png | Sequence Diagram module đổi lịch hẹn
