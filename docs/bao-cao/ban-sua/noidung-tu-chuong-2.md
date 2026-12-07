# CHƯƠNG 2: PHÂN TÍCH THIẾT KẾ HỆ THỐNG
## Sơ đồ tổng quan usecase của hệ thống
Tác nhân tham gia vào hệ thống:
- Người dùng (User): gồm khách vãng lai (chưa đăng nhập) và khách hàng (chủ thú cưng đã đăng nhập)
- Bác sĩ
- Y tá
- Admin
- Hệ thống ngoài: Google (xác thực), Google Gemini (trợ lý ảo), cổng thanh toán (SePay / payOS)
!TABLE Bảng mô tả tác nhân của hệ thống
| STT | Tác nhân | Mô tả | Các usecase |
| 1 | Người dùng (User) | Chủ thú cưng, tác nhân chính sử dụng website. Một tài khoản đại diện cho một chủ và có thể quản lý nhiều thú cưng. Khi chưa đăng nhập vẫn được xem thông tin giới thiệu, dịch vụ và hỏi trợ lý ảo; các chức năng cần định danh như đặt lịch và thanh toán yêu cầu đăng nhập bằng tài khoản Google. | Đăng nhập bằng Google; Đăng xuất; Xem trang chủ; Tìm kiếm, lọc dịch vụ; Sử dụng Chatbot AI; Đặt lịch qua chatbot; Cập nhật thông tin cá nhân; Quản lý thú cưng của tôi; Quản lý dịch vụ yêu thích; Đặt lịch hẹn; Thanh toán online; Xem và theo dõi lịch hẹn; Xem hồ sơ khám bệnh. |
| 2 | Bác sĩ | Nhân sự chuyên môn của cơ sở, trực tiếp thực hiện dịch vụ và ghi nhận kết quả vào hồ sơ bệnh án của thú cưng. Chỉ làm việc trên các lịch hẹn được phân công cho mình. | Xem lịch làm việc của bản thân; Đăng ký lịch nghỉ; Xem lịch hẹn được phân công; Cập nhật hồ sơ bệnh án; Đánh dấu hoàn thành dịch vụ. |
| 3 | Y tá | Nhân sự tiếp đón tại quầy, phụ trách điều phối khách hàng, thu tiền và tư vấn khách qua chat. Có quyền xem toàn bộ lịch hẹn và hồ sơ bệnh án nhưng không có quyền thay đổi lịch làm việc của bác sĩ. | Xem và theo dõi lịch hẹn của tất cả khách hàng; Check-in khi khách đến; Xem lịch làm việc và lịch nghỉ của bác sĩ; Xem hồ sơ bệnh án; Tiếp nhận thanh toán tại quầy; Tư vấn khách qua chat. |
| 4 | Admin | Người quản trị hệ thống, chịu trách nhiệm về dữ liệu danh mục, tài khoản và cấu hình vận hành. Là người ra quyết định cuối cùng với các yêu cầu nghỉ của bác sĩ. Admin dùng được toàn bộ chức năng của y tá. | Quản lý tài khoản người dùng; Quản lý tài khoản nhân viên; Quản lý dịch vụ; Quản lý lịch làm việc của bác sĩ; Duyệt hoặc từ chối lịch nghỉ; Quản lý lịch hẹn; Quản lý thông tin thú cưng; Quản lý tin tức và đánh giá. |
Biểu đồ usecase tổng quát của hệ thống:
!FIGREL rId11 5753100 4406900 | Usecase tổng quát của hệ thống
## Một số chức năng chính của hệ thống
!GROUP NHÓM CHỨC NĂNG NGƯỜI DÙNG (CHỦ THÚ CƯNG)
### Đăng nhập bằng tài khoản Google
!DESC Hệ thống không dùng mật khẩu riêng. Người dùng đăng nhập bằng tài khoản Google; lần đầu đăng nhập, hệ thống tự tạo tài khoản vai trò Khách hàng từ email, họ tên và ảnh đại diện mà Google trả về. Bác sĩ, y tá và Admin cũng đăng nhập bằng email Google mà Admin đã khai báo, sau đó được chuyển tới cổng riêng theo vai trò.
!TABLE Kịch bản chức năng Đăng nhập bằng tài khoản Google
| Tên usecase | Đăng nhập bằng tài khoản Google |
| Tác nhân | Người dùng, nhân viên; hệ thống ngoài Google |
| Điều kiện | Người dùng chưa đăng nhập và có tài khoản Google |
| Đảm bảo tối thiểu | Hệ thống hiển thị nút Đăng nhập bằng Google |
| Đảm bảo thành công | Hệ thống xác thực thành công, tạo hoặc tìm thấy tài khoản, tạo phiên đăng nhập (JWT) và đưa người dùng tới trang theo vai trò |
| Chuỗi sự kiện chính | 1. Người dùng bấm nút Đăng nhập bằng Google.<br>2. Google mở cửa sổ xác thực, người dùng chọn tài khoản và đồng ý chia sẻ thông tin cơ bản.<br>3. Google trả mã xác thực (ID token) về trình duyệt, trình duyệt gửi lên hệ thống.<br>4. Hệ thống kiểm tra mã với Google, tìm tài khoản theo mã Google, không có thì theo email.<br>5. Chưa có tài khoản thì hệ thống tạo tài khoản vai trò Khách hàng.<br>6. Hệ thống hủy các phiên cũ của tài khoản, tạo phiên mới hạn 7 ngày.<br>7. Khách hàng được đưa về trang đang xem; bác sĩ, y tá, Admin được đưa tới cổng riêng. |
| Ngoại lệ | • Người dùng đóng cửa sổ Google hoặc từ chối chia sẻ thông tin.<br>Hệ thống giữ nguyên trạng thái chưa đăng nhập.<br>• Mã xác thực không hợp lệ hoặc email chưa xác minh.<br>Hệ thống thông báo đăng nhập thất bại.<br>• Tài khoản đã bị Admin khóa.<br>Hệ thống thông báo tài khoản không được phép đăng nhập, đề nghị liên hệ quản trị viên. |
### Đăng xuất
!DESC Cho phép người dùng đã đăng nhập kết thúc phiên làm việc. Phiên đăng nhập bị vô hiệu ngay trên máy chủ, nên token cũ không dùng lại được.
!TABLE Kịch bản chức năng Đăng xuất
| Tên usecase | Đăng xuất |
| Tác nhân | Người dùng, nhân viên |
| Điều kiện | Người dùng đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Không |
| Đảm bảo thành công | Hệ thống hủy phiên đăng nhập và chuyển về trang chủ ở trạng thái chưa đăng nhập |
| Chuỗi sự kiện chính | 1. Người dùng bấm vào Avatar và chọn Đăng xuất.<br>2. Hệ thống đánh dấu phiên đăng nhập đã hủy và xóa phiên khỏi bộ nhớ đệm.<br>3. Hệ thống xóa thông tin đăng nhập trên trình duyệt và chuyển về trang chủ. |
| Ngoại lệ | Không |
### Cập nhật thông tin cá nhân
!DESC Cho phép người dùng xem và chỉnh sửa họ tên, số điện thoại, địa chỉ và ảnh đại diện trong trang Tài khoản của menu Avatar. Số điện thoại và địa chỉ được dùng để phòng khám liên hệ khi đặt lịch.
!TABLE Kịch bản chức năng Cập nhật thông tin cá nhân
| Tên usecase | Cập nhật thông tin cá nhân |
| Tác nhân | Người dùng |
| Điều kiện | Người dùng đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Thông tin cũ được giữ nguyên nếu lưu thất bại |
| Đảm bảo thành công | Hệ thống lưu thông tin thay đổi và cập nhật tên, ảnh trên đầu trang |
| Chuỗi sự kiện chính | 1. Người dùng bấm vào Avatar và chọn Tài khoản.<br>2. Hệ thống hiển thị họ tên, email, số điện thoại, địa chỉ và ảnh đại diện hiện tại.<br>3. Người dùng thay đổi các trường thông tin, chọn ảnh đại diện mới (nếu muốn) và nhấn Lưu.<br>4. Hệ thống kiểm tra dữ liệu, lưu thông tin và thông báo thành công. |
| Ngoại lệ | • Người dùng bỏ trống họ tên.<br>Hệ thống thông báo lỗi và yêu cầu người dùng nhập lại.<br>• Người dùng nhập số điện thoại sai định dạng.<br>Hệ thống thông báo lỗi định dạng và yêu cầu nhập lại.<br>• Người dùng tải lên ảnh sai định dạng hoặc vượt dung lượng cho phép.<br>Hệ thống thông báo lỗi và yêu cầu chọn ảnh khác. |
### Sử dụng Chatbot AI tư vấn dịch vụ
!DESC Chatbot AI cho phép người dùng hỏi về dịch vụ, giá, giờ trống của bác sĩ và các thông tin liên quan. Hệ thống dùng cơ chế gọi hàm (function calling): Gemini đọc câu hỏi và chọn công cụ tra dữ liệu, máy chủ chạy công cụ trên cơ sở dữ liệu với quyền của người đang chat rồi trả kết quả để Gemini viết câu trả lời. Chatbot không tự tạo ra dịch vụ hoặc mức giá không tồn tại trong hệ thống.
!TABLE Kịch bản chức năng Sử dụng Chatbot AI tư vấn dịch vụ
| Tên usecase | Sử dụng Chatbot AI tư vấn dịch vụ |
| Tác nhân | Người dùng; hệ thống ngoài Google Gemini |
| Điều kiện | Không yêu cầu đăng nhập; câu hỏi liên quan dữ liệu cá nhân yêu cầu người dùng đã đăng nhập |
| Đảm bảo tối thiểu | Hệ thống hiển thị khung chat và lưu tin nhắn của người dùng |
| Đảm bảo thành công | Hệ thống trả lời câu hỏi dựa trên dữ liệu có thật trong hệ thống |
| Chuỗi sự kiện chính | 1. Người dùng bấm vào biểu tượng Chatbot ở góc màn hình.<br>2. Hệ thống hiển thị khung hội thoại.<br>3. Người dùng nhập câu hỏi và gửi.<br>4. Hệ thống lưu tin nhắn, kiểm tra dấu hiệu cấp cứu và câu chào hỏi đơn giản.<br>5. Hệ thống gửi câu hỏi, 10 tin nhắn gần nhất và danh sách công cụ theo vai trò người dùng tới Gemini.<br>6. Gemini chọn công cụ cần dùng; hệ thống chạy công cụ và trả kết quả cho Gemini.<br>7. Hệ thống hiển thị câu trả lời kèm liên kết tới dịch vụ tương ứng và lưu lịch sử hội thoại. |
| Ngoại lệ | • Câu hỏi có dấu hiệu cấp cứu (khó thở, co giật, ngộ độc…).<br>Hệ thống hiện số hotline và chuyển cuộc trò chuyện sang y tá.<br>• Người dùng hỏi về triệu chứng, thuốc, khiếu nại hoặc muốn gặp người thật.<br>Hệ thống chuyển cuộc trò chuyện sang trạng thái chờ y tá.<br>• Người dùng chưa đăng nhập nhưng hỏi về lịch hẹn hoặc hồ sơ cá nhân.<br>Hệ thống mời người dùng đăng nhập để tiếp tục.<br>• Dịch vụ AI gặp sự cố hoặc quá thời gian.<br>Hệ thống thông báo trợ lý đang bận, đề nghị thử lại sau hoặc gọi hotline. |
### Đặt lịch qua chatbot
!DESC Khách hàng đã đăng nhập đặt lịch bằng câu nói tự nhiên trong khung chat, ví dụ "đặt lịch 15h chiều thứ 6 cho bé Mướp". Gemini chỉ rút thông tin từ câu chữ (tên bé, ngày, giờ, bác sĩ, dịch vụ); máy chủ dẫn từng bước, lưu bản nháp đặt lịch trong cuộc trò chuyện và hiện thẻ để khách chọn phần còn thiếu. Bước xác nhận dùng đúng chức năng đặt lịch của form web, nên lịch đặt qua chat cũng được kiểm tra trùng giờ, có mã QR, email và hiện trong Lịch hẹn của tôi.
!TABLE Kịch bản chức năng Đặt lịch qua chatbot
| Tên usecase | Đặt lịch qua chatbot |
| Tác nhân | Khách hàng; hệ thống ngoài Google Gemini |
| Điều kiện | Khách hàng đã đăng nhập và có ít nhất một thú cưng |
| Đảm bảo tối thiểu | Bản nháp đặt lịch được lưu trong cuộc trò chuyện, khách đặt tiếp được sau |
| Đảm bảo thành công | Lịch hẹn được tạo (nguồn CHAT), khách nhận thẻ đặt lịch thành công hoặc thẻ mã QR thanh toán |
| Chuỗi sự kiện chính | 1. Khách nhắn yêu cầu đặt lịch trong khung chat.<br>2. Gemini nhận ra ý định đặt lịch và gọi công cụ startBooking kèm thông tin rút từ câu chữ.<br>3. Hệ thống lọc lại từng giá trị cho đúng định dạng và ghép vào bản nháp.<br>4. Hệ thống tìm bước còn thiếu theo thứ tự dịch vụ, bé, ngày, giờ, bác sĩ, phương thức thanh toán, thông tin liên hệ; mỗi bước chỉ liệt kê lựa chọn còn hợp lệ (giờ còn bác sĩ rảnh, bé thuộc khách).<br>5. Khách bấm chọn trên thẻ hoặc nhắn tiếp, ví dụ "đổi sang 3 giờ chiều".<br>6. Khi đủ thông tin, hệ thống hiện thẻ tóm tắt; khách bấm Xác nhận.<br>7. Hệ thống kiểm tra lại giờ trống trong một giao dịch và tạo lịch hẹn.<br>8. Thanh toán tại quầy: hệ thống hiện thẻ đặt lịch thành công. Thanh toán online: hệ thống hiện thẻ mã QR. |
| Ngoại lệ | • Khách chưa có thú cưng.<br>Hệ thống đề nghị thêm bé cưng trước khi đặt lịch.<br>• Ngày khách chọn là Chủ nhật hoặc đã hết giờ trống.<br>Hệ thống báo lý do và hiện các giờ, ngày còn trống.<br>• Giờ vừa bị khách khác đặt mất ở bước xác nhận.<br>Hệ thống báo lý do, xóa giờ và bác sĩ trong bản nháp, quay lại bước chọn giờ.<br>• Khách nhắn dừng đặt lịch.<br>Hệ thống xóa bản nháp. |
### Quản lý dịch vụ yêu thích
!DESC Trang Dịch vụ đã chọn hiển thị danh sách dịch vụ mà người dùng đã lựa chọn, cho phép xóa dịch vụ, chọn hoặc bỏ chọn dịch vụ bằng checkbox, tự động tính tổng tiền và tổng thời lượng của các dịch vụ được chọn, sau đó chuyển sang trang đặt lịch. Sau khi hoàn tất đặt lịch, danh sách dịch vụ đã chọn không bị xóa để người dùng có thể tái sử dụng cho thú cưng khác.
!TABLE Kịch bản chức năng Quản lý dịch vụ yêu thích
| Tên usecase | Quản lý dịch vụ yêu thích |
| Tác nhân | Người dùng |
| Điều kiện | Người dùng đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Không |
| Đảm bảo thành công | Dịch vụ được thêm hoặc xóa trong phần yêu thích |
| Chuỗi sự kiện chính | 1. Người dùng nhấn vào nút Yêu thích tại trang danh sách dịch vụ hoặc trang chi tiết dịch vụ.<br>2. Hệ thống thêm dịch vụ vào mục yêu thích và đổi biểu tượng sang đã yêu thích.<br>3. Người dùng truy cập trang Dịch vụ đã chọn.<br>4. Hệ thống hiển thị danh sách dịch vụ đã chọn kèm checkbox và nút xóa.<br>5. Người dùng tích chọn, bỏ chọn hoặc xóa dịch vụ khỏi danh sách.<br>6. Hệ thống tự động tính lại tổng tiền và tổng thời lượng của các dịch vụ được chọn.<br>7. Người dùng bấm Đặt lịch.<br>8. Hệ thống chuyển sang trang đặt lịch kèm các dịch vụ đã được chọn. |
| Ngoại lệ | • Người dùng chưa đăng nhập vào hệ thống.<br>Hệ thống yêu cầu người dùng đăng nhập.<br>• Danh sách chưa có dịch vụ nào.<br>Hệ thống hiển thị trạng thái rỗng và gợi ý xem các dịch vụ. |
### Quản lý thú cưng của tôi
!DESC Cho phép người dùng thêm, sửa và xem danh sách thú cưng của mình. Một tài khoản có thể quản lý nhiều thú cưng và thú cưng được lựa chọn khi đặt lịch hẹn.
!TABLE Kịch bản chức năng Quản lý thú cưng của tôi
| Tên usecase | Quản lý thú cưng của tôi |
| Tác nhân | Người dùng |
| Điều kiện | Người dùng đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Hệ thống hiển thị danh sách thú cưng của người dùng |
| Đảm bảo thành công | Hệ thống lưu thông tin thú cưng được thêm mới hoặc chỉnh sửa |
| Chuỗi sự kiện chính | 1. Người dùng bấm vào Avatar và chọn Thú cưng của tôi.<br>2. Hệ thống hiển thị danh sách thú cưng đang có.<br>3. Người dùng bấm Thêm thú cưng hoặc chọn một thú cưng để chỉnh sửa.<br>4. Hệ thống hiển thị form thông tin thú cưng.<br>5. Người dùng nhập các thông tin bắt buộc gồm tên, loài, giới tính cùng các thông tin giống, ngày sinh, cân nặng, đặc điểm nhận dạng, tình trạng triệt sản, ảnh đại diện, ghi chú và bấm Lưu.<br>6. Hệ thống kiểm tra dữ liệu, lưu thú cưng gắn với tài khoản chủ và cập nhật lại danh sách. |
| Ngoại lệ | • Người dùng bỏ trống trường bắt buộc.<br>Hệ thống thông báo lỗi và yêu cầu người dùng nhập lại.<br>• Người dùng nhập cân nặng ngoài khoảng 0–200 kg hoặc ngày sinh ở tương lai.<br>Hệ thống thông báo lỗi và yêu cầu nhập lại.<br>• Người dùng tải lên ảnh sai định dạng hoặc vượt dung lượng cho phép.<br>Hệ thống thông báo lỗi và yêu cầu chọn ảnh khác. |
### Xem chi tiết thú cưng và hồ sơ bệnh án
!DESC Khi người dùng bấm vào một thú cưng trong danh sách Thú cưng của tôi, hệ thống hiển thị màn hình chi tiết của thú cưng đó gồm ba phần: thông tin chi tiết của thú cưng, lịch sử các lần đặt lịch và hồ sơ bệnh án của từng lần sử dụng dịch vụ. Màn hình này cũng là nơi người dùng truy cập từ mục Hồ sơ khám bệnh trong menu Avatar sau khi chọn thú cưng.
!TABLE Kịch bản chức năng Xem chi tiết thú cưng và hồ sơ bệnh án
| Tên usecase | Xem chi tiết thú cưng và hồ sơ bệnh án |
| Tác nhân | Người dùng |
| Điều kiện | Người dùng đã đăng nhập và đã có ít nhất một thú cưng trong hệ thống |
| Đảm bảo tối thiểu | Hệ thống hiển thị thông tin chi tiết của thú cưng được chọn |
| Đảm bảo thành công | Hệ thống hiển thị đầy đủ thông tin thú cưng, lịch sử đặt lịch và hồ sơ bệnh án |
| Chuỗi sự kiện chính | 1. Người dùng bấm vào một thú cưng trong danh sách Thú cưng của tôi.<br>2. Hệ thống hiển thị ảnh đại diện, thông tin của thú cưng và danh sách lịch sử đặt lịch theo thứ tự thời gian kèm ngày hẹn, bác sĩ, dịch vụ, trạng thái lịch hẹn và trạng thái thanh toán.<br>3. Người dùng chọn xem một lần đặt lịch.<br>4. Hệ thống hiển thị ngày khám, bác sĩ phụ trách, các dịch vụ đã thực hiện, cân nặng ghi nhận tại lần khám và ghi chú khám chữa bệnh của bác sĩ. |
| Ngoại lệ | • Người dùng chọn thú cưng chưa từng đặt lịch.<br>Hệ thống hiển thị thông tin thú cưng và thông báo chưa có lịch sử đặt lịch.<br>• Thú cưng không thuộc tài khoản đang đăng nhập.<br>Hệ thống thông báo không tìm thấy bé cưng. |
### Xem trang chủ
!DESC Trang chủ hiển thị thông tin tổng quan về cơ sở, số liệu nổi bật (số dịch vụ, số bác sĩ, điểm đánh giá trung bình), các dịch vụ nổi bật và đội ngũ bác sĩ lấy trực tiếp từ cơ sở dữ liệu.
!TABLE Kịch bản chức năng Xem trang chủ
| Tên usecase | Xem trang chủ |
| Tác nhân | Người dùng |
| Điều kiện | Không yêu cầu đăng nhập |
| Đảm bảo tối thiểu | Hệ thống hiển thị phần nội dung tĩnh của trang chủ |
| Đảm bảo thành công | Hệ thống hiển thị đầy đủ nội dung tĩnh và nội dung động của trang chủ |
| Chuỗi sự kiện chính | 1. Người dùng truy cập địa chỉ website.<br>2. Hệ thống truy vấn các nội dung động gồm số liệu tổng quan, dịch vụ nổi bật và đội ngũ bác sĩ.<br>3. Người dùng xem nội dung và bấm vào một mục để tìm hiểu thêm.<br>4. Hệ thống điều hướng tới trang tương ứng với mục được chọn. |
| Ngoại lệ | • Không tải được dữ liệu động.<br>Hệ thống vẫn hiển thị phần nội dung tĩnh của trang chủ. |
### Tìm kiếm, lọc dịch vụ theo tên, loại, giá dịch vụ
!DESC Trang Dịch vụ hiển thị toàn bộ dịch vụ đang cung cấp kèm giá, thời lượng và điểm đánh giá. Hệ thống cung cấp ô tìm kiếm theo tên, bộ lọc theo loại dịch vụ, khoảng giá, khoảng thời lượng và cách sắp xếp để người dùng lựa chọn dịch vụ phù hợp.
!TABLE Kịch bản chức năng Tìm kiếm, lọc dịch vụ
| Tên usecase | Tìm kiếm, lọc dịch vụ theo tên, loại, giá dịch vụ |
| Tác nhân | Người dùng |
| Điều kiện | Không |
| Đảm bảo tối thiểu | Người dùng được tìm kiếm lại |
| Đảm bảo thành công | Danh sách dịch vụ phù hợp được hiển thị |
| Chuỗi sự kiện chính | 1. Người dùng truy cập trang Dịch vụ.<br>2. Hệ thống hiển thị toàn bộ dịch vụ kèm tên, giá, thời lượng, điểm đánh giá và bộ lọc.<br>3. Người dùng nhập từ khóa, chọn loại dịch vụ, khoảng giá, khoảng thời lượng hoặc cách sắp xếp.<br>4. Hệ thống hiển thị danh sách dịch vụ phù hợp.<br>5. Người dùng chọn một dịch vụ để xem chi tiết.<br>6. Hệ thống hiển thị mô tả, quy trình, lưu ý, giá, thời lượng, nhận xét và nút Đặt lịch. |
| Ngoại lệ | • Không có dịch vụ phù hợp.<br>Hệ thống hiển thị trạng thái rỗng và gợi ý xóa bộ lọc. |
### Đặt lịch hẹn
!DESC Cho phép người dùng đặt lịch hẹn sử dụng dịch vụ tại cơ sở. Một lịch hẹn được xác định bởi một thú cưng, một bác sĩ, nhiều dịch vụ và một khoảng thời gian liên tục bằng tổng thời lượng các dịch vụ. Hệ thống chỉ hiển thị các khung giờ (bước 30 phút) có ít nhất một bác sĩ rảnh suốt khoảng thời gian đó, dựa trên giờ làm việc, lịch nghỉ đã duyệt và các lịch hẹn hiện có. Mỗi lần đặt lịch chỉ áp dụng cho một thú cưng.
!TABLE Kịch bản chức năng Đặt lịch hẹn
| Tên usecase | Đặt lịch hẹn |
| Tác nhân | Người dùng |
| Điều kiện | Người dùng đã đăng nhập và đã có ít nhất một thú cưng trong hệ thống |
| Đảm bảo tối thiểu | Không có lịch hẹn nào được tạo khi đặt thất bại |
| Đảm bảo thành công | Hệ thống tạo lịch hẹn ở trạng thái Đã đặt, giữ đúng giờ của bác sĩ đã chọn |
| Chuỗi sự kiện chính | 1. Người dùng chọn một hoặc nhiều dịch vụ cần sử dụng và nhấn Đặt lịch.<br>2. Hệ thống tính tổng thời lượng, tổng tiền và mở trang đặt lịch.<br>3. Người dùng chọn một thú cưng trong danh sách Thú cưng của tôi và chọn ngày khám.<br>4. Hệ thống hiển thị các khung giờ còn ít nhất một bác sĩ rảnh suốt thời lượng dịch vụ và thú cưng chưa có lịch trùng.<br>5. Người dùng chọn khung giờ.<br>6. Hệ thống hiển thị danh sách bác sĩ có thể nhận toàn bộ khoảng thời gian đã chọn.<br>7. Người dùng chọn bác sĩ, nhập số điện thoại, địa chỉ, ghi chú, chọn phương thức thanh toán và bấm Xác nhận đặt lịch.<br>8. Hệ thống kiểm tra lại khả năng nhận lịch trong một giao dịch, lưu lịch hẹn cùng giá và thời lượng dịch vụ tại thời điểm đặt.<br>9. Thanh toán tại quầy: hệ thống gửi email xác nhận cho khách và báo lịch mới cho bác sĩ. Thanh toán online: hệ thống chuyển sang bước thanh toán. |
| Ngoại lệ | • Người dùng chưa có thú cưng nào trong hệ thống.<br>Hệ thống yêu cầu người dùng thêm thú cưng trước khi đặt lịch.<br>• Ngày đã chọn không còn khung giờ trống.<br>Hệ thống thông báo hết chỗ và đề nghị chọn ngày khác.<br>• Bác sĩ vừa bị người khác đặt mất giờ, hoặc thú cưng đã có lịch trùng giờ.<br>Hệ thống thông báo trùng lịch và yêu cầu chọn giờ hoặc bác sĩ khác.<br>• Thiếu số điện thoại, địa chỉ hoặc số điện thoại sai định dạng.<br>Hệ thống thông báo lỗi và yêu cầu nhập lại. |
### Thanh toán online
!DESC Cho phép người dùng thanh toán lịch hẹn bằng cách quét mã QR VietQR do hệ thống sinh ra. Nội dung chuyển khoản chứa mã lịch hẹn; khi tiền vào tài khoản, cổng thanh toán báo về hệ thống qua webhook, hệ thống đối chiếu mã lịch hẹn và số tiền rồi tự cập nhật trạng thái đã thanh toán và gửi email xác nhận, không cần nhân viên đối soát.
!TABLE Kịch bản chức năng Thanh toán online
| Tên usecase | Thanh toán online |
| Tác nhân | Người dùng; hệ thống ngoài cổng thanh toán (SePay / payOS) |
| Điều kiện | Lịch hẹn của người dùng chọn thanh toán online, chưa hủy và chưa thanh toán |
| Đảm bảo tối thiểu | Hệ thống ghi nhận yêu cầu thanh toán và hiển thị mã QR |
| Đảm bảo thành công | Hệ thống xác nhận thanh toán thành công, cập nhật lịch hẹn Đã thanh toán và gửi email cho khách |
| Chuỗi sự kiện chính | 1. Người dùng chọn phương thức Thanh toán online ở bước đặt lịch và bấm đặt lịch (hoặc bấm Thanh toán trên một lịch hẹn chưa thanh toán).<br>2. Hệ thống tạo giao dịch Chờ thanh toán và hiển thị mã QR kèm số tiền, ngân hàng và nội dung chuyển khoản.<br>3. Người dùng quét mã QR và chuyển khoản.<br>4. Cổng thanh toán báo kết quả giao dịch về hệ thống qua webhook.<br>5. Hệ thống kiểm tra khóa xác thực của webhook, đối chiếu mã lịch hẹn và số tiền.<br>6. Hệ thống cập nhật giao dịch và lịch hẹn sang Đã thanh toán, gửi email cho khách và báo lịch mới cho bác sĩ.<br>7. Giao diện tự kiểm tra trạng thái mỗi 4 giây và hiển thị thanh toán thành công. |
| Ngoại lệ | • Người dùng đóng mã QR khi chưa chuyển khoản.<br>Hệ thống bỏ lịch giữ chỗ và quay về form đặt lịch, giữ nguyên thông tin đã nhập.<br>• Quá 15 phút chưa nhận được tiền.<br>Hệ thống tự hủy lịch giữ chỗ để trả giờ trống cho bác sĩ.<br>• Chuyển khoản sai nội dung hoặc sai số tiền.<br>Hệ thống không tự khớp; lịch hẹn giữ Chưa thanh toán để y tá xác nhận thủ công. |
### Xem và theo dõi lịch hẹn
!DESC Trang Lịch hẹn của tôi hiển thị toàn bộ lịch hẹn mà người dùng đã đặt, chia theo các tab Sắp tới, Đã xong, Đã hủy, kèm trạng thái lịch hẹn và trạng thái thanh toán. Người dùng xem chi tiết từng lịch hẹn, theo dõi tiến độ từng dịch vụ, hủy lịch chưa tới giờ và đánh giá dịch vụ sau khi khám.
!TABLE Kịch bản chức năng Xem và theo dõi lịch hẹn
| Tên usecase | Xem và theo dõi lịch hẹn |
| Tác nhân | Người dùng |
| Điều kiện | Người dùng đã đăng nhập |
| Đảm bảo tối thiểu | Hệ thống hiển thị danh sách lịch hẹn của người dùng |
| Đảm bảo thành công | Hệ thống hiển thị đầy đủ chi tiết và trạng thái của lịch hẹn |
| Chuỗi sự kiện chính | 1. Người dùng bấm vào Avatar và chọn Lịch hẹn của tôi.<br>2. Hệ thống hiển thị lịch hẹn theo tab Sắp tới, Đã xong, Đã hủy kèm thú cưng, ngày hẹn, bác sĩ, trạng thái lịch hẹn và trạng thái thanh toán.<br>3. Người dùng bấm vào một lịch hẹn để xem chi tiết.<br>4. Hệ thống hiển thị thú cưng, bác sĩ, danh sách dịch vụ kèm trạng thái hoàn thành từng dịch vụ, ghi chú khám, thời gian và tổng tiền, cùng các nút Thanh toán, Hủy lịch, Đánh giá phù hợp với trạng thái. |
| Ngoại lệ | • Người dùng chưa có lịch hẹn nào.<br>Hệ thống hiển thị trạng thái rỗng và gợi ý đặt lịch.<br>• Người dùng hủy lịch đã check-in hoặc đã tới giờ hẹn.<br>Hệ thống đề nghị liên hệ phòng khám để hủy. |
!GROUP NHÓM CHỨC NĂNG BÁC SĨ
### Xem lịch làm việc của bản thân
!DESC Cho phép bác sĩ xem lịch làm việc của mình theo tuần (mặc định từ thứ Hai đến thứ Bảy, 08:00 – 17:00, Chủ nhật nghỉ, Admin có thể điều chỉnh), cùng các buổi nghỉ đã được Admin phê duyệt và các lịch hẹn trong tuần.
!TABLE Kịch bản chức năng Xem lịch làm việc của bản thân
| Tên usecase | Xem lịch làm việc của bản thân |
| Tác nhân | Bác sĩ |
| Điều kiện | Bác sĩ đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Hệ thống hiển thị lịch làm việc của tuần hiện tại |
| Đảm bảo thành công | Hệ thống hiển thị đầy đủ giờ làm, buổi nghỉ đã duyệt, lịch hẹn và trạng thái các yêu cầu nghỉ |
| Chuỗi sự kiện chính | 1. Bác sĩ truy cập trang Lịch làm việc.<br>2. Hệ thống hiển thị thời khóa biểu tuần kèm giờ làm, buổi nghỉ đã được phê duyệt và lịch hẹn.<br>3. Bác sĩ chuyển tuần để xem lịch làm việc của các tuần khác.<br>4. Hệ thống hiển thị lịch làm việc của tuần được chọn. |
| Ngoại lệ | • Tuần được chọn chưa có lịch hẹn.<br>Hệ thống hiển thị thông báo tuần này chưa có lịch hẹn. |
### Đăng ký lịch nghỉ
!DESC Cho phép bác sĩ đăng ký nghỉ theo buổi (sáng hoặc chiều) cho các tuần chưa bắt đầu. Quy định tối đa một buổi nghỉ mỗi tuần; muốn nghỉ thêm, bác sĩ phải xác nhận và Admin sẽ thấy cảnh báo khi duyệt. Yêu cầu nghỉ chỉ có hiệu lực sau khi được Admin phê duyệt.
!TABLE Kịch bản chức năng Đăng ký lịch nghỉ
| Tên usecase | Đăng ký lịch nghỉ |
| Tác nhân | Bác sĩ |
| Điều kiện | Bác sĩ đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Hệ thống hiển thị form đăng ký lịch nghỉ |
| Đảm bảo thành công | Hệ thống ghi nhận yêu cầu nghỉ với trạng thái Chờ duyệt |
| Chuỗi sự kiện chính | 1. Bác sĩ truy cập trang Lịch làm việc và chọn Đăng ký lịch nghỉ.<br>2. Hệ thống hiển thị form đăng ký nghỉ.<br>3. Bác sĩ chọn ngày nghỉ, buổi sáng hoặc buổi chiều, nhập lý do, ghi chú và bấm Gửi yêu cầu.<br>4. Hệ thống kiểm tra: lý do không trống, ngày thuộc tuần chưa bắt đầu, là ngày làm việc, buổi này chưa đăng ký, số buổi nghỉ trong tuần.<br>5. Hệ thống tạo yêu cầu Chờ duyệt, kèm cảnh báo nếu buổi đó đã có lịch hẹn.<br>6. Bác sĩ theo dõi trạng thái yêu cầu tại trang Lịch làm việc. |
| Ngoại lệ | • Bác sĩ đăng ký cho tuần đã bắt đầu.<br>Hệ thống thông báo không thể đăng ký cho tuần đã bắt đầu.<br>• Ngày chọn không phải ngày làm việc, hoặc buổi này đã đăng ký.<br>Hệ thống thông báo lỗi kèm lý do.<br>• Tuần đó đã có một buổi nghỉ.<br>Hệ thống báo vượt quy định và hỏi bác sĩ có muốn vẫn gửi; nếu đồng ý, yêu cầu được ghi nhận kèm cảnh báo cho Admin.<br>• Buổi nghỉ đã có lịch hẹn của khách.<br>Hệ thống vẫn ghi nhận yêu cầu và hiển thị cảnh báo cho Admin khi duyệt. |
### Xem lịch hẹn được phân công
!DESC Cho phép bác sĩ xem toàn bộ lịch hẹn của mình, bao gồm thông tin khách hàng, thú cưng và các dịch vụ trong từng lịch hẹn, phục vụ việc tiếp nhận và thực hiện dịch vụ.
!TABLE Kịch bản chức năng Xem lịch hẹn được phân công
| Tên usecase | Xem lịch hẹn được phân công |
| Tác nhân | Bác sĩ |
| Điều kiện | Bác sĩ đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Hệ thống hiển thị lịch hẹn trong ngày hiện tại |
| Đảm bảo thành công | Hệ thống hiển thị đầy đủ lịch hẹn của bác sĩ kèm thông tin chi tiết |
| Chuỗi sự kiện chính | 1. Bác sĩ truy cập trang Lịch hẹn.<br>2. Hệ thống hiển thị các lịch hẹn được phân công theo ngày kèm số lượng theo trạng thái (chờ khám, đã đến, đang khám, hoàn thành).<br>3. Bác sĩ chọn ngày hoặc lọc theo trạng thái lịch hẹn.<br>4. Hệ thống hiển thị danh sách lịch hẹn phù hợp với tiêu chí lọc.<br>5. Bác sĩ chọn một lịch hẹn để xem chi tiết.<br>6. Hệ thống hiển thị thông tin khách hàng, thú cưng, danh sách dịch vụ và các lần khám trước của thú cưng. |
| Ngoại lệ | • Ngày được chọn không có lịch hẹn nào.<br>Hệ thống hiển thị trạng thái rỗng.<br>• Bác sĩ truy cập lịch hẹn không thuộc phân công của mình.<br>Hệ thống từ chối truy cập và thông báo không có quyền xem. |
### Cập nhật hồ sơ bệnh án và hoàn thành dịch vụ
!DESC Cho phép bác sĩ ghi nhận nội dung khám chữa bệnh, tình trạng sức khỏe và cân nặng tại thời điểm khám, đồng thời đánh dấu từng dịch vụ trong lịch hẹn là đã làm xong. Khi mọi dịch vụ đã xong, bác sĩ bấm Hoàn thành; hệ thống chuyển lịch hẹn sang trạng thái COMPLETED, gửi email kết quả khám và mời khách đánh giá dịch vụ.
!TABLE Kịch bản chức năng Cập nhật hồ sơ bệnh án và hoàn thành dịch vụ
| Tên usecase | Cập nhật hồ sơ bệnh án và hoàn thành dịch vụ |
| Tác nhân | Bác sĩ |
| Điều kiện | Bác sĩ đã đăng nhập; lịch hẹn thuộc phân công của bác sĩ, chưa hoàn thành và chưa hủy |
| Đảm bảo tối thiểu | Hồ sơ cũ được giữ nguyên nếu lưu thất bại |
| Đảm bảo thành công | Hệ thống lưu nội dung khám chữa bệnh; nếu bấm Hoàn thành thì lịch hẹn chuyển sang COMPLETED và khách nhận email kết quả |
| Chuỗi sự kiện chính | 1. Bác sĩ chọn một lịch hẹn trong danh sách của mình.<br>2. Hệ thống hiển thị thông tin chủ, thú cưng, lịch sử khám trước đó và danh sách dịch vụ kèm trạng thái từng dịch vụ.<br>3. Bác sĩ nhập ghi chú khám chữa bệnh, tình trạng sức khỏe, cân nặng và tích các dịch vụ đã làm xong.<br>4. Bác sĩ bấm Lưu hoặc Hoàn thành.<br>5. Hệ thống kiểm tra dữ liệu, lưu hồ sơ bệnh án và đánh dấu các dịch vụ đã xong.<br>6. Bấm Lưu: lịch hẹn chuyển sang Đang khám. Bấm Hoàn thành: hệ thống chuyển lịch hẹn sang COMPLETED, gửi email kết quả khám và thông báo mời đánh giá. |
| Ngoại lệ | • Bác sĩ bỏ trống ghi chú khám hoặc nhập cân nặng không hợp lệ.<br>Hệ thống thông báo lỗi và yêu cầu nhập lại.<br>• Bác sĩ bấm Hoàn thành khi còn dịch vụ chưa xong.<br>Hệ thống yêu cầu hoàn thành mọi dịch vụ trước.<br>• Lịch hẹn đã hoàn thành hoặc đã hủy.<br>Hệ thống thông báo không thể cập nhật. |
!GROUP NHÓM CHỨC NĂNG Y TÁ
### Xem lịch hẹn và check-in khách hàng
!DESC Cho phép y tá xem toàn bộ lịch hẹn của tất cả khách hàng và tất cả bác sĩ. Khi khách hàng đến cơ sở, y tá tra cứu lịch hẹn, bấm Check-in để chuyển lịch hẹn sang trạng thái Đã đến và hướng dẫn khách tới bác sĩ phụ trách. Y tá không được tự thay đổi lịch làm việc của bác sĩ.
!TABLE Kịch bản chức năng Xem lịch hẹn và check-in khách hàng
| Tên usecase | Xem lịch hẹn và check-in khách hàng |
| Tác nhân | Y tá |
| Điều kiện | Y tá đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Hệ thống hiển thị danh sách lịch hẹn trong ngày hiện tại |
| Đảm bảo thành công | Hệ thống hiển thị lịch hẹn theo tiêu chí tra cứu; lịch hẹn của khách vừa đến chuyển sang Đã đến |
| Chuỗi sự kiện chính | 1. Y tá truy cập tab Lịch hẹn.<br>2. Hệ thống hiển thị lịch hẹn của tất cả bác sĩ trong ngày hiện tại, xếp theo giờ.<br>3. Y tá lọc theo ngày, bác sĩ, trạng thái hoặc tìm theo tên khách hàng, tên thú cưng, số điện thoại.<br>4. Hệ thống hiển thị danh sách lịch hẹn phù hợp.<br>5. Y tá chọn lịch hẹn của khách vừa đến.<br>6. Hệ thống hiển thị thông tin khách hàng, thú cưng, bác sĩ phụ trách, dịch vụ, thời gian, trạng thái thanh toán và nút Check-in.<br>7. Y tá bấm Check-in; hệ thống chuyển lịch hẹn sang Đã đến, bác sĩ thấy ngay trên danh sách của mình. |
| Ngoại lệ | • Không có lịch hẹn nào phù hợp tiêu chí tra cứu.<br>Hệ thống hiển thị trạng thái rỗng.<br>• Lịch hẹn không ở trạng thái Đã đặt.<br>Hệ thống thông báo không check-in được. |
### Xem lịch làm việc và lịch nghỉ của bác sĩ
!DESC Cho phép y tá xem lịch làm việc của tất cả bác sĩ và các lịch nghỉ đã được Admin phê duyệt, phục vụ việc điều phối và hướng dẫn khách hàng tại cơ sở.
!TABLE Kịch bản chức năng Xem lịch làm việc và lịch nghỉ của bác sĩ
| Tên usecase | Xem lịch làm việc và lịch nghỉ của bác sĩ |
| Tác nhân | Y tá |
| Điều kiện | Y tá đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Hệ thống hiển thị lịch làm việc của tất cả bác sĩ trong tuần hiện tại |
| Đảm bảo thành công | Hệ thống hiển thị đầy đủ lịch làm việc và lịch nghỉ đã được phê duyệt |
| Chuỗi sự kiện chính | 1. Y tá truy cập tab Lịch bác sĩ.<br>2. Hệ thống hiển thị bảng tổng hợp tuần: mỗi bác sĩ một hàng, ngày làm, buổi nghỉ đã duyệt, số lịch hẹn.<br>3. Y tá chọn một bác sĩ hoặc chuyển tuần.<br>4. Hệ thống hiển thị thời khóa biểu tuần của bác sĩ đó. |
| Ngoại lệ | • Chưa có bác sĩ nào đang hoạt động.<br>Hệ thống hiển thị trạng thái rỗng. |
### Xem hồ sơ bệnh án của thú cưng
!DESC Cho phép y tá tra cứu hồ sơ bệnh án của tất cả thú cưng, bao gồm thông tin chủ, thông tin thú cưng, dịch vụ đã sử dụng và trạng thái thanh toán, phục vụ công tác tiếp đón và thu tiền tại quầy.
!TABLE Kịch bản chức năng Xem hồ sơ bệnh án của thú cưng
| Tên usecase | Xem hồ sơ bệnh án của thú cưng |
| Tác nhân | Y tá |
| Điều kiện | Y tá đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Hệ thống hiển thị danh sách hồ sơ bệnh án |
| Đảm bảo thành công | Hệ thống hiển thị đầy đủ nội dung hồ sơ bệnh án được chọn |
| Chuỗi sự kiện chính | 1. Y tá truy cập trang Hồ sơ bệnh án.<br>2. Hệ thống hiển thị danh sách hồ sơ kèm bộ lọc theo ngày, bác sĩ và trạng thái thanh toán.<br>3. Y tá tìm kiếm theo tên chủ hoặc tên thú cưng.<br>4. Hệ thống hiển thị danh sách hồ sơ phù hợp với tiêu chí tìm kiếm.<br>5. Y tá mở một hồ sơ để xem chi tiết.<br>6. Hệ thống hiển thị thông tin chủ, thông tin thú cưng, dịch vụ đã sử dụng, ghi chú của bác sĩ và trạng thái thanh toán. |
| Ngoại lệ | • Không có hồ sơ nào phù hợp tiêu chí tìm kiếm.<br>Hệ thống hiển thị thông báo không có kết quả. |
### Tiếp nhận thanh toán tại quầy
!DESC Cho phép y tá tiếp nhận thanh toán tại quầy cho các lịch hẹn chưa thanh toán. Y tá tạo mã QR cho khách quét; khi tiền vào, hệ thống tự đối chiếu và cập nhật như thanh toán online. Khi khách trả tiền mặt hoặc chuyển khoản sai nội dung, y tá bấm Xác nhận đã nhận tiền và hệ thống ghi lại người xác nhận.
!TABLE Kịch bản chức năng Tiếp nhận thanh toán tại quầy
| Tên usecase | Tiếp nhận thanh toán tại quầy |
| Tác nhân | Y tá; hệ thống ngoài cổng thanh toán |
| Điều kiện | Y tá đã đăng nhập; lịch hẹn chưa thanh toán và chưa hủy |
| Đảm bảo tối thiểu | Hệ thống hiển thị số tiền phải thu và mã QR thanh toán |
| Đảm bảo thành công | Lịch hẹn chuyển sang Đã thanh toán, ghi nhận người xác nhận và gửi email cho khách |
| Chuỗi sự kiện chính | 1. Y tá mở tab Thanh toán và chọn lịch hẹn chưa thanh toán của khách.<br>2. Hệ thống hiển thị danh sách dịch vụ và tổng số tiền phải thu.<br>3. Y tá bấm Tạo mã QR chuyển khoản.<br>4. Hệ thống tạo giao dịch tại quầy và hiển thị mã QR.<br>5. Khách quét mã và chuyển khoản; cổng thanh toán báo kết quả về hệ thống.<br>6. Hệ thống đối chiếu mã lịch hẹn, số tiền và cập nhật Đã thanh toán.<br>7. Khách trả tiền mặt: y tá bấm Xác nhận đã nhận tiền, hệ thống cập nhật Đã thanh toán và ghi tên y tá xác nhận. |
| Ngoại lệ | • Lịch hẹn đã được thanh toán.<br>Hệ thống thông báo lỗi đã thanh toán.<br>• Khách chuyển khoản sai nội dung hoặc sai số tiền.<br>Hệ thống không tự khớp; y tá kiểm tra tài khoản và xác nhận thủ công. |
### Tư vấn khách qua chat
!DESC Khi trợ lý ảo chuyển cuộc trò chuyện sang nhân viên (câu hỏi về triệu chứng, thuốc, khiếu nại, dấu hiệu cấp cứu hoặc khách bấm Gặp nhân viên tư vấn), y tá nhận cuộc trò chuyện và nhắn trực tiếp với khách.
!TABLE Kịch bản chức năng Tư vấn khách qua chat
| Tên usecase | Tư vấn khách qua chat |
| Tác nhân | Y tá |
| Điều kiện | Y tá đã đăng nhập; có cuộc trò chuyện đang chờ nhân viên |
| Đảm bảo tối thiểu | Tin nhắn của khách được lưu, không bị mất khi chưa có nhân viên |
| Đảm bảo thành công | Y tá nhận cuộc trò chuyện, trao đổi với khách và đóng hoặc trả lại cho trợ lý ảo |
| Chuỗi sự kiện chính | 1. Y tá mở tab Tư vấn.<br>2. Hệ thống hiển thị các cuộc trò chuyện đang chờ kèm lý do chuyển.<br>3. Y tá chọn một cuộc trò chuyện và bấm Nhận.<br>4. Hệ thống chuyển cuộc trò chuyện sang trạng thái nhân viên đang tư vấn và hiển thị toàn bộ lịch sử.<br>5. Y tá và khách nhắn tin trao đổi.<br>6. Y tá bấm Kết thúc hoặc Trả lại trợ lý ảo. |
| Ngoại lệ | • Ngoài giờ làm việc.<br>Hệ thống báo khách rằng nhân viên sẽ phản hồi trong giờ làm việc; tin nhắn vẫn được lưu.<br>• Khách đã đăng nhập nhưng không mở khung chat khi y tá trả lời.<br>Hệ thống gửi email báo có tin nhắn mới. |
!GROUP NHÓM CHỨC NĂNG ADMIN
### Quản lý tài khoản người dùng
!DESC Cho phép Admin xem danh sách, tìm kiếm, xem chi tiết, sửa thông tin, khóa hoặc mở khóa tài khoản người dùng. Khi khóa, mọi phiên đăng nhập của tài khoản bị hủy ngay.
!TABLE Kịch bản chức năng Quản lý tài khoản người dùng
| Tên usecase | Quản lý tài khoản người dùng |
| Tác nhân | Admin |
| Điều kiện | Admin đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Hệ thống hiển thị danh sách tài khoản người dùng |
| Đảm bảo thành công | Hệ thống cập nhật thông tin hoặc trạng thái tài khoản theo thao tác của Admin |
| Chuỗi sự kiện chính | 1. Admin truy cập trang Quản lý khách hàng.<br>2. Hệ thống hiển thị danh sách tài khoản kèm email, họ tên, số điện thoại và trạng thái.<br>3. Admin tìm kiếm hoặc lọc tài khoản theo từ khóa, trạng thái.<br>4. Hệ thống hiển thị danh sách tài khoản phù hợp.<br>5. Admin bấm vào một tài khoản để xem thông tin, thú cưng, lịch hẹn gần đây và thực hiện sửa, khóa hoặc mở khóa.<br>6. Hệ thống yêu cầu xác nhận, cập nhật tài khoản; nếu khóa thì hủy mọi phiên đăng nhập của tài khoản đó. |
| Ngoại lệ | • Không có tài khoản nào phù hợp.<br>Hệ thống hiển thị thông báo không có kết quả.<br>• Họ tên trống hoặc số điện thoại sai định dạng khi sửa.<br>Hệ thống thông báo lỗi tại trường tương ứng. |
### Quản lý tài khoản nhân viên
!DESC Cho phép Admin thêm, chỉnh sửa, phân quyền và khóa tài khoản bác sĩ, y tá, Admin bằng email Google của nhân viên. Nhân viên đăng nhập bằng chính tài khoản Google đó, hệ thống không cấp mật khẩu. Hệ thống luôn giữ ít nhất một Admin và không cho bỏ vai trò hay khóa bác sĩ còn lịch hẹn sắp tới.
!TABLE Kịch bản chức năng Quản lý tài khoản nhân viên
| Tên usecase | Quản lý tài khoản nhân viên |
| Tác nhân | Admin |
| Điều kiện | Admin đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Hệ thống hiển thị danh sách tài khoản nhân viên |
| Đảm bảo thành công | Hệ thống lưu tài khoản nhân viên được tạo mới hoặc cập nhật |
| Chuỗi sự kiện chính | 1. Admin truy cập trang Quản lý nhân viên.<br>2. Hệ thống hiển thị danh sách bác sĩ, y tá, Admin kèm vai trò và trạng thái.<br>3. Admin bấm Thêm nhân viên và nhập email Google, hoặc chọn một nhân viên để sửa.<br>4. Hệ thống hiển thị form thông tin; nếu email đã có tài khoản thì điền sẵn thông tin.<br>5. Admin nhập họ tên, số điện thoại, vai trò; với bác sĩ nhập thêm số năm kinh nghiệm, thành tích, ảnh đại diện rồi bấm Lưu.<br>6. Hệ thống kiểm tra dữ liệu và ràng buộc, lưu tài khoản; nếu đổi vai trò hoặc khóa thì hủy phiên đăng nhập cũ của nhân viên. |
| Ngoại lệ | • Dữ liệu không hợp lệ.<br>Hệ thống thông báo lỗi tại trường tương ứng.<br>• Admin tự đổi vai trò hoặc tự khóa chính mình, hoặc khóa Admin cuối cùng.<br>Hệ thống từ chối và thông báo lý do.<br>• Bỏ vai trò hoặc khóa bác sĩ còn lịch hẹn sắp tới.<br>Hệ thống báo số lịch hẹn cần hủy hoặc chuyển trước. |
### Quản lý dịch vụ
!DESC Cho phép Admin quản lý danh mục dịch vụ gồm tên, loại, giá, mô tả, quy trình, lưu ý, thời lượng, hình ảnh và trạng thái. Giá và thời lượng dịch vụ được hệ thống lưu lại tại thời điểm đặt lịch nên việc Admin cập nhật về sau không làm thay đổi các lịch hẹn đã tạo.
!TABLE Kịch bản chức năng Quản lý dịch vụ
| Tên usecase | Quản lý dịch vụ |
| Tác nhân | Admin |
| Điều kiện | Admin đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Hệ thống hiển thị danh sách dịch vụ hiện có |
| Đảm bảo thành công | Hệ thống lưu dịch vụ được thêm mới, chỉnh sửa hoặc thay đổi trạng thái |
| Chuỗi sự kiện chính | 1. Admin truy cập trang Quản lý dịch vụ.<br>2. Hệ thống hiển thị danh sách dịch vụ kèm loại, giá, thời lượng và trạng thái.<br>3. Admin bấm Thêm dịch vụ hoặc chọn một dịch vụ để chỉnh sửa.<br>4. Hệ thống hiển thị form thông tin dịch vụ.<br>5. Admin nhập tên, loại, mô tả, quy trình, lưu ý, giá, thời lượng, hình ảnh, trạng thái và bấm Lưu.<br>6. Hệ thống kiểm tra dữ liệu, cập nhật cơ sở dữ liệu và thông báo thành công. |
| Ngoại lệ | • Admin bỏ trống trường bắt buộc, nhập giá âm hoặc thời lượng ngoài khoảng 1–480 phút.<br>Hệ thống thông báo lỗi và yêu cầu Admin nhập lại. |
### Quản lý lịch làm việc và duyệt lịch nghỉ của bác sĩ
!DESC Trang Quản lý lịch bác sĩ cho phép Admin thiết lập giờ làm của từng bác sĩ theo thứ trong tuần (mặc định thứ Hai đến thứ Bảy, 08:00 – 17:00) và phê duyệt hoặc từ chối các yêu cầu nghỉ. Danh sách yêu cầu kèm cảnh báo khi buổi nghỉ đã có lịch hẹn hoặc vượt quy định một buổi mỗi tuần. Giờ làm và các buổi nghỉ đã duyệt là căn cứ để hệ thống xác định bác sĩ có thể nhận lịch khi người dùng đặt lịch hẹn.
!TABLE Kịch bản chức năng Quản lý lịch làm việc và duyệt lịch nghỉ của bác sĩ
| Tên usecase | Quản lý lịch làm việc và duyệt lịch nghỉ của bác sĩ |
| Tác nhân | Admin |
| Điều kiện | Admin đã đăng nhập và hệ thống đã có tài khoản bác sĩ |
| Đảm bảo tối thiểu | Hệ thống hiển thị lịch làm việc hiện tại của bác sĩ và danh sách yêu cầu nghỉ |
| Đảm bảo thành công | Hệ thống lưu giờ làm, cập nhật trạng thái yêu cầu nghỉ, người duyệt, thời điểm duyệt và khả năng nhận lịch của bác sĩ |
| Chuỗi sự kiện chính | 1. Admin truy cập trang Quản lý lịch bác sĩ.<br>2. Hệ thống hiển thị thời khóa biểu tuần của bác sĩ và danh sách yêu cầu nghỉ kèm cảnh báo.<br>3. Admin sửa giờ làm (chọn các thứ làm việc, giờ bắt đầu, giờ kết thúc) và bấm Lưu.<br>4. Hệ thống kiểm tra giờ bắt đầu trước giờ kết thúc và không có lịch hẹn sắp tới nằm ngoài giờ làm mới, rồi lưu.<br>5. Admin chọn một yêu cầu nghỉ, bấm Duyệt hoặc Từ chối kèm lý do.<br>6. Hệ thống cập nhật trạng thái yêu cầu; buổi nghỉ đã duyệt bị loại khỏi các khung giờ khách đặt được. |
| Ngoại lệ | • Giờ làm mới làm một số lịch hẹn sắp tới nằm ngoài giờ làm.<br>Hệ thống liệt kê các lịch hẹn bị ảnh hưởng và yêu cầu hủy hoặc chuyển trước.<br>• Admin từ chối mà không nhập lý do.<br>Hệ thống yêu cầu nhập lý do từ chối.<br>• Yêu cầu nghỉ đã được xử lý trước đó.<br>Hệ thống thông báo lỗi đã xử lý. |
### Quản lý lịch hẹn
!DESC Cho phép Admin xem toàn bộ lịch hẹn của hệ thống, tra cứu theo nhiều tiêu chí, đổi ngày giờ hoặc bác sĩ của lịch hẹn chưa khám, cập nhật trạng thái hoặc hủy lịch hẹn kèm lý do.
!TABLE Kịch bản chức năng Quản lý lịch hẹn
| Tên usecase | Quản lý lịch hẹn |
| Tác nhân | Admin |
| Điều kiện | Admin đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Hệ thống hiển thị danh sách toàn bộ lịch hẹn |
| Đảm bảo thành công | Hệ thống hiển thị và cập nhật lịch hẹn theo thao tác của Admin |
| Chuỗi sự kiện chính | 1. Admin truy cập trang Quản lý lịch hẹn.<br>2. Hệ thống hiển thị toàn bộ lịch hẹn dạng bảng hoặc thời khóa biểu kèm khách hàng, thú cưng, bác sĩ, dịch vụ, thời gian và trạng thái.<br>3. Admin lọc theo khoảng ngày, bác sĩ, trạng thái hoặc từ khóa.<br>4. Hệ thống hiển thị danh sách lịch hẹn phù hợp.<br>5. Admin chọn một lịch hẹn để đổi lịch, cập nhật trạng thái hoặc hủy kèm lý do.<br>6. Đổi lịch: hệ thống kiểm tra bác sĩ làm việc, không nghỉ và không trùng lịch rồi lưu, thông báo cho khách và bác sĩ. Hủy: hệ thống giải phóng giờ của bác sĩ và thông báo cho khách. |
| Ngoại lệ | • Không có lịch hẹn nào phù hợp tiêu chí lọc.<br>Hệ thống hiển thị thông báo không có kết quả.<br>• Admin thay đổi lịch hẹn đã hoàn thành.<br>Hệ thống từ chối thao tác và thông báo không thể thay đổi.<br>• Giờ hoặc bác sĩ mới bị trùng lịch.<br>Hệ thống đề nghị chọn giờ hoặc bác sĩ khác. |
### Xem và quản lý thông tin thú cưng
!DESC Cho phép Admin tra cứu toàn bộ thú cưng trong hệ thống, xem thông tin thú cưng gắn với chủ sở hữu và lịch sử sử dụng dịch vụ, thêm, sửa hoặc xóa thú cưng chưa có lịch hẹn.
!TABLE Kịch bản chức năng Xem và quản lý thông tin thú cưng
| Tên usecase | Xem và quản lý thông tin thú cưng |
| Tác nhân | Admin |
| Điều kiện | Admin đã đăng nhập vào hệ thống |
| Đảm bảo tối thiểu | Hệ thống hiển thị danh sách thú cưng trong hệ thống |
| Đảm bảo thành công | Hệ thống hiển thị và cập nhật thông tin thú cưng theo thao tác của Admin |
| Chuỗi sự kiện chính | 1. Admin truy cập trang Quản lý thú cưng.<br>2. Hệ thống hiển thị danh sách thú cưng kèm tên, loài, giới tính và chủ sở hữu.<br>3. Admin tìm kiếm theo tên thú cưng, tên hoặc số điện thoại của chủ.<br>4. Hệ thống hiển thị danh sách thú cưng phù hợp.<br>5. Admin bấm vào một thú cưng để xem chi tiết, sửa hoặc xóa.<br>6. Hệ thống hiển thị thông tin thú cưng, chủ sở hữu cùng lịch sử khám, hoặc lưu thay đổi. |
| Ngoại lệ | • Không có thú cưng nào phù hợp.<br>Hệ thống hiển thị thông báo không có kết quả.<br>• Admin xóa thú cưng đã có lịch hẹn.<br>Hệ thống không cho xóa để giữ hồ sơ khám, gợi ý sửa thông tin thay vì xóa. |
## Biểu đồ hoạt động
Phần này trình bày biểu đồ hoạt động của năm module chính của hệ thống.
### Xác thực và phân quyền
!FIG ../../phan-tich-thiet-ke/activity/png/AD-01a-DangKyDangNhapGoogle.png | Biểu đồ hoạt động đăng nhập bằng tài khoản Google
Biểu đồ mô tả quy trình đăng nhập qua ba làn: người dùng, Google và hệ thống. Google trả mã xác thực, hệ thống kiểm tra mã rồi tìm hoặc tạo tài khoản. Tài khoản bị khóa thì dừng; ngược lại hệ thống hủy phiên cũ, tạo phiên mới và chuyển người dùng tới trang theo vai trò.
!FIG ../../phan-tich-thiet-ke/activity/png/AD-22-KiemTraPhienPhanQuyen.png | Biểu đồ hoạt động kiểm tra phiên đăng nhập và phân quyền
Mọi yêu cầu cần đăng nhập đều đi qua các bước này. Hệ thống kiểm tra token, tìm phiên trong bộ nhớ đệm hoặc cơ sở dữ liệu, kiểm tra tài khoản còn hoạt động, rồi so vai trò với danh sách vai trò được phép của đường dẫn. Sau đó service còn kiểm tra quyền sở hữu dữ liệu, ví dụ lịch hẹn có thuộc bác sĩ đang hỏi hay không.
### Đặt lịch theo khung giờ trống
!FIG ../../phan-tich-thiet-ke/activity/png/AD-2.14-DatLichHen.png | Biểu đồ hoạt động đặt lịch hẹn
Biểu đồ có hai vòng lặp. Vòng thứ nhất tìm ngày còn khung giờ trống theo dịch vụ đã chọn. Vòng thứ hai kiểm tra lại bác sĩ và thú cưng ngay trước khi lưu, vì giờ trống có thể vừa bị người khác đặt mất. Sau khi tạo lịch, luồng tách theo phương thức thanh toán tại quầy hoặc online.
### Thanh toán QR tự xác nhận
!FIG ../../phan-tich-thiet-ke/activity/png/AD-2.15a-ThanhToanOnline.png | Biểu đồ hoạt động thanh toán online qua mã QR
Hệ thống tạo mới hoặc dùng lại mã QR, cổng thanh toán báo kết quả về qua webhook. Hệ thống đối chiếu mã lịch hẹn và số tiền rồi cập nhật Đã thanh toán; song song đó, giao diện kiểm tra trạng thái mỗi vài giây đến khi thanh toán xong.
### Đặt lịch qua chatbot
!FIG ../../phan-tich-thiet-ke/activity/png/AD-23-DatLichQuaChatbot.png | Biểu đồ hoạt động đặt lịch qua chatbot
Gemini chỉ rút thông tin từ câu chữ của khách. Hệ thống lặp qua các bước còn thiếu, mỗi bước chỉ hiện lựa chọn còn hợp lệ. Bước xác nhận dùng đúng hàm đặt lịch của form web nên giờ vừa bị đặt mất vẫn bị phát hiện và khách được đưa về bước chọn giờ.
### Đăng ký và duyệt lịch nghỉ
!FIG ../../phan-tich-thiet-ke/activity/png/AD-2.18-DangKyLichNghi.png | Biểu đồ hoạt động đăng ký lịch nghỉ
Bác sĩ chọn ngày, buổi và lý do. Hệ thống kiểm tra ngày thuộc tuần chưa bắt đầu, là ngày làm việc và chưa đăng ký, sau đó tạo yêu cầu Chờ duyệt kèm cảnh báo nếu buổi đó đã có lịch hẹn.
!FIG ../../phan-tich-thiet-ke/activity/png/AD-2.28b-DuyetNghi.png | Biểu đồ hoạt động duyệt hoặc từ chối yêu cầu nghỉ
Hệ thống duyệt qua từng yêu cầu để gắn cảnh báo trước khi hiển thị. Admin chọn duyệt hoặc từ chối; từ chối phải có lý do, yêu cầu đã xử lý thì không xử lý lại. Buổi nghỉ đã duyệt bị loại khỏi các khung giờ khách đặt được.
## Cấu trúc cơ sở dữ liệu
### Entity Relation Diagram
!FIGREL rId12 5760000 3975100 | Entity Relation Diagram
Cơ sở dữ liệu MySQL gồm các bảng có ràng buộc khóa ngoại, dùng bộ mã utf8mb4 để lưu đúng tiếng Việt. Sơ đồ được vẽ theo tệp backend/database/schema.sql.
### Mối quan hệ giữa các bảng
Hệ thống sử dụng các mối quan hệ một – nhiều (1–N), một – một (1–1) và nhiều – nhiều (N–N):
- Một người dùng (users) sở hữu nhiều thú cưng (pets), đặt nhiều lịch hẹn (appointments), có nhiều phiên đăng nhập (session_tokens) và nhận nhiều thông báo (notifications). Nếu là bác sĩ, người dùng được phân công nhiều lịch hẹn qua cột appointments.doctor_id, có giờ làm theo thứ (doctor_schedules) và nhiều yêu cầu nghỉ (doctor_leaves).
- Người dùng và dịch vụ có quan hệ N–N qua bảng trung gian favorites (dịch vụ yêu thích).
- Một lịch hẹn gồm một hoặc nhiều dịch vụ (appointment_services); bảng này chụp lại tên, giá, thời lượng lúc đặt nên đổi giá dịch vụ sau này không ảnh hưởng lịch cũ.
- Một lịch hẹn có tối đa một hồ sơ bệnh án (medical_records), quan hệ 1–1 nhờ ràng buộc UNIQUE trên appointment_id; có nhiều giao dịch thanh toán (payments) vì mỗi lần tạo lại mã QR sinh một giao dịch mới; có nhiều đánh giá (service_reviews), mỗi dịch vụ một đánh giá.
- Một dịch vụ (services) thuộc một loại dịch vụ (service_categories).
- Một cuộc trò chuyện (conversations) có nhiều tin nhắn (messages); cuộc trò chuyện của khách vãng lai không gắn người dùng mà nhận diện bằng guest_key.
### Mô tả các bảng chính
!TABLE Mô tả bảng users
| Cột | Kiểu dữ liệu | Mô tả |
| id | INT, khóa chính | Mã người dùng |
| email | VARCHAR(255), duy nhất | Email Google dùng để đăng nhập |
| google_id | VARCHAR(64), duy nhất | Mã tài khoản Google |
| full_name, avatar_url | VARCHAR | Họ tên, ảnh đại diện |
| phone, address | VARCHAR | Số điện thoại, địa chỉ liên hệ |
| role | ENUM | Vai trò: CUSTOMER, DOCTOR, NURSE, ADMIN |
| status | ENUM | Trạng thái tài khoản: ACTIVE, LOCKED |
| experience_years, achievements | INT, TEXT | Số năm kinh nghiệm, thành tích (bác sĩ) |
!TABLE Mô tả bảng session_tokens
| Cột | Kiểu dữ liệu | Mô tả |
| id | BIGINT, khóa chính | Mã phiên |
| token_hash | CHAR(64), duy nhất | Mã băm SHA-256 của JWT, dùng để tra phiên |
| user_id | INT, khóa ngoại → users | Chủ phiên |
| ip_address, user_agent | VARCHAR | Thiết bị đăng nhập |
| expires_at | DATETIME | Thời điểm hết hạn (7 ngày) |
| is_deleted | TINYINT(1) | Phiên đã bị hủy (đăng xuất, khóa tài khoản, đổi vai trò) |
!TABLE Mô tả bảng appointments
| Cột | Kiểu dữ liệu | Mô tả |
| id | INT, khóa chính | Mã lịch hẹn |
| user_id, pet_id, doctor_id | INT, khóa ngoại | Khách đặt lịch, thú cưng, bác sĩ được phân công |
| start_at, end_at | DATETIME | Giờ bắt đầu, giờ kết thúc |
| total_duration, total_amount | INT | Tổng thời lượng (phút), tổng tiền (đồng) |
| status | ENUM | BOOKED, CHECKED_IN, IN_PROGRESS, COMPLETED, CANCELLED |
| payment_method | ENUM | ONLINE (QR), COUNTER (tại quầy) |
| payment_status | ENUM | UNPAID, PAID |
| source | ENUM | Nơi đặt: WEB (form) hoặc CHAT (chatbot) |
| cancel_reason, note | VARCHAR(500) | Lý do hủy, ghi chú của khách |
!TABLE Mô tả bảng appointment_services
| Cột | Kiểu dữ liệu | Mô tả |
| appointment_id | INT, khóa ngoại → appointments | Lịch hẹn |
| service_id | INT, khóa ngoại → services | Dịch vụ |
| service_name, price, duration_minutes | VARCHAR, INT | Tên, giá, thời lượng tại thời điểm đặt |
| is_done, done_at | TINYINT, DATETIME | Bác sĩ đã làm xong dịch vụ hay chưa, lúc nào |
!TABLE Mô tả bảng payments
| Cột | Kiểu dữ liệu | Mô tả |
| id | INT, khóa chính | Mã giao dịch |
| appointment_id | INT, khóa ngoại → appointments | Lịch hẹn được thanh toán |
| order_code | BIGINT, duy nhất | Mã đơn của giao dịch |
| amount | INT | Số tiền |
| method | ENUM | ONLINE (khách tự trả), COUNTER (tại quầy) |
| status | ENUM | PENDING, PAID, CANCELLED |
| qr_code, checkout_url | TEXT, VARCHAR | Mã QR, liên kết thanh toán |
| reference | VARCHAR(100) | Mã giao dịch ngân hàng |
| confirmed_by, paid_at | INT, DATETIME | Y tá xác nhận (khi thu tay), thời điểm nhận tiền |
!TABLE Mô tả bảng doctor_schedules và doctor_leaves
| Cột | Kiểu dữ liệu | Mô tả |
| doctor_schedules.doctor_id, weekday | INT, TINYINT, khóa chính ghép | Bác sĩ và thứ trong tuần (1 = thứ Hai) |
| doctor_schedules.start_time, end_time | TIME | Giờ bắt đầu, kết thúc làm việc |
| doctor_leaves.leave_date, session | DATE, ENUM | Ngày nghỉ, buổi MORNING / AFTERNOON |
| doctor_leaves.reason, note | VARCHAR(500) | Lý do nghỉ, ghi chú của bác sĩ |
| doctor_leaves.status | ENUM | PENDING, APPROVED, REJECTED |
| doctor_leaves.reject_reason, admin_note | VARCHAR(500) | Lý do từ chối, ghi chú của Admin |
| doctor_leaves.reviewed_by, reviewed_at | INT, DATETIME | Người duyệt, thời điểm duyệt |
!TABLE Mô tả bảng conversations và messages
| Cột | Kiểu dữ liệu | Mô tả |
| conversations.user_id, guest_key | INT, CHAR(36) | Khách đã đăng nhập, hoặc mã của khách vãng lai |
| conversations.status | ENUM | BOT, WAITING_STAFF, WITH_STAFF, CLOSED |
| conversations.assigned_staff_id | INT | Y tá đang tư vấn |
| conversations.booking_draft | JSON | Bản nháp lịch hẹn khách đang đặt dở trong khung chat |
| messages.sender_type | ENUM | USER, BOT, STAFF, SYSTEM |
| messages.content, meta | TEXT, JSON | Nội dung, dữ liệu kèm theo (thẻ đặt lịch, mã QR, liên kết dịch vụ) |
### Các bảng hỗ trợ
Ngoài các bảng chính, hệ thống còn sử dụng các bảng hỗ trợ:
- Dịch vụ: service_categories, service_images, favorites, service_reviews.
- Thú cưng và bệnh án: pets, medical_records.
- Nội dung: posts (bài viết Góc chăm sóc, thông báo), site_contents (nội dung tĩnh của trang).
- Thông báo: notifications (chuông thông báo cho khách và bác sĩ).
## Sequence Diagrams
Phần này trình bày biểu đồ tuần tự của năm module chính.
### Xác thực và phân quyền
!FIG ../../phan-tich-thiet-ke/sequence/png/SD-01a-DangKyDangNhapGoogle.png | Sequence Diagram đăng nhập bằng tài khoản Google
!FIG ../../phan-tich-thiet-ke/sequence/png/SD-22-KiemTraPhienPhanQuyen.png | Sequence Diagram kiểm tra phiên đăng nhập và phân quyền
### Đặt lịch theo khung giờ trống
!FIG ../../phan-tich-thiet-ke/sequence/png/SD-2.14-DatLichHen.png | Sequence Diagram đặt lịch hẹn
### Thanh toán QR tự xác nhận
!FIG ../../phan-tich-thiet-ke/sequence/png/SD-2.15-ThanhToanOnline.png | Sequence Diagram thanh toán online
### Đặt lịch qua chatbot
!FIG ../../phan-tich-thiet-ke/sequence/png/SD-23-DatLichQuaChatbot.png | Sequence Diagram đặt lịch qua chatbot
### Đăng ký và duyệt lịch nghỉ
!FIG ../../phan-tich-thiet-ke/sequence/png/SD-2.18-DangKyLichNghi.png | Sequence Diagram đăng ký lịch nghỉ
!FIG ../../phan-tich-thiet-ke/sequence/png/SD-2.28b-DuyetNghi.png | Sequence Diagram duyệt lịch nghỉ
