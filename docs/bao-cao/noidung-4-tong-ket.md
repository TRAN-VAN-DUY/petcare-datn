# TỔNG KẾT
## 1. Kết luận
### 1.1. Kết quả đạt được
Sau quá trình phân tích, thiết kế và triển khai, đề tài đã xây dựng thành công hệ thống PetCare Clinic, đáp ứng các nghiệp vụ chính của một phòng khám thú y và đang chạy trên Internet. Các kết quả đạt được bao gồm:
- Website có giao diện thân thiện, dùng tốt trên máy tính và điện thoại, hỗ trợ nền sáng và nền tối. Khách tìm dịch vụ, xem giá, đọc đánh giá và bài viết Góc chăm sóc mà không cần đăng nhập.
- Bốn cổng giao diện cho bốn vai trò: khách hàng, bác sĩ, y tá, quản trị viên. Người dùng đăng nhập bằng tài khoản Google; phiên đăng nhập bị hủy ngay khi tài khoản bị khóa hoặc đổi vai trò.
- Đặt lịch theo khung giờ trống: hệ thống tự tính các giờ mà ít nhất một bác sĩ rảnh suốt thời lượng dịch vụ, dựa trên giờ làm, lịch nghỉ đã duyệt và lịch hẹn hiện có. Việc kiểm tra lại trong một giao dịch MySQL ngăn hai khách đặt trùng giờ.
- Thanh toán QR tự xác nhận qua webhook SePay: tiền vào tài khoản là lịch hẹn chuyển sang Đã thanh toán, khách nhận email, y tá không phải đối soát tay. Hệ thống vẫn hỗ trợ thanh toán tại quầy.
- Quy trình khám khép kín: y tá check-in, bác sĩ ghi hồ sơ bệnh án và đánh dấu từng dịch vụ đã làm, khách nhận email kết quả và đánh giá dịch vụ. Chỉ người đã khám mới đánh giá được, nên điểm đánh giá đáng tin cậy.
- Quản trị viên quản lý tài khoản, dịch vụ, lịch làm việc, lịch nghỉ, lịch hẹn, thanh toán, thú cưng, bài viết, đánh giá và theo dõi doanh thu trên bảng điều khiển.
- Trợ lý ảo Gemini tra dữ liệu thật của phòng khám bằng cơ chế gọi công cụ (function calling), phân quyền công cụ theo vai trò, đặt và hủy lịch được ngay trong khung chat, chuyển sang y tá khi cần.
- Backend tổ chức theo kiến trúc phân lớp với hơn 100 đường dẫn API, có tài liệu Swagger. Cơ sở dữ liệu gồm 19 bảng có ràng buộc khóa ngoại. Kịch bản kiểm thử tự động chạy hơn 120 phép kiểm tra trên các luồng chính với cơ sở dữ liệu thật.
### 1.2. Những điểm hạn chế
Bên cạnh những kết quả đạt được, hệ thống vẫn còn một số hạn chế:
- Hệ thống chạy trên các gói miễn phí (Render, Aiven, Gemini). Máy chủ có thể chậm ở lần truy cập đầu sau thời gian nghỉ, và trợ lý ảo có thể tạm bận khi hết lượt gọi Gemini trong ngày.
- Giao diện web trong đồ án hỏi lại API định kỳ để nhận tin nhắn và thông báo, chưa dùng kết nối Socket.IO mà backend đã hỗ trợ, nên tin nhắn đến chậm vài giây.
- Hoàn tiền chưa tự động: khi khách hủy lịch đã thanh toán, hệ thống chỉ ghi chú "chờ hoàn tiền", phòng khám phải chuyển trả thủ công.
- Đăng nhập chỉ hỗ trợ tài khoản Google; khách không có tài khoản Google phải đặt lịch qua nhân viên.
- Trợ lý ảo không chẩn đoán bệnh. Câu hỏi về triệu chứng và thuốc luôn được chuyển cho nhân viên, nên ngoài giờ làm việc khách phải chờ đến giờ làm.
- Hệ thống phục vụ một phòng khám, chưa hỗ trợ nhiều chi nhánh.
- Kiểm thử chủ yếu là kiểm thử luồng chính từ đầu đến cuối; chưa có kiểm thử đơn vị cho từng hàm và chưa kiểm thử tải với nhiều người dùng đồng thời.
## 2. Hướng phát triển trong tương lai
Trong thời gian tới, hệ thống PetCare Clinic có thể được phát triển theo các hướng sau:
- **Nhắc lịch tự động:** gửi email hoặc thông báo nhắc lịch hẹn trước một ngày, nhắc tiêm phòng và tái khám theo hồ sơ bệnh án của từng bé.
- **Sổ tiêm điện tử:** lưu mũi tiêm, loại vắc xin, ngày tiêm kế tiếp cho từng thú cưng.
- **Kết nối thời gian thực cho giao diện:** chuyển phần chat và chuông thông báo sang Socket.IO để tin nhắn đến ngay.
- **Hoàn tiền tự động:** tích hợp API hoàn tiền của cổng thanh toán khi khách hủy lịch đã thanh toán.
- **Mở rộng đăng nhập:** thêm đăng nhập bằng số điện thoại (mã OTP) cho khách không dùng Google.
- **Nâng cấp trợ lý ảo:** cho trợ lý đọc lịch sử khám để nhắc chủ nuôi các việc cần làm, giữ nguyên quy tắc không chẩn đoán.
- **Ứng dụng di động:** xây dựng ứng dụng điện thoại dùng chung backend và API hiện có.
- **Báo cáo thống kê:** doanh thu theo dịch vụ, theo bác sĩ, tỉ lệ khách không đến, tỉ lệ đặt lịch qua chatbot.
- **Hạ tầng ổn định hơn:** chuyển sang gói trả phí khi lượng khách tăng, bổ sung sao lưu cơ sở dữ liệu định kỳ và kiểm thử tải.
# TÀI LIỆU THAM KHẢO
!PLAIN [1] Trần Đình Quế. *Phân tích và thiết kế hệ thống thông tin*. Học viện Công nghệ Bưu chính Viễn thông, 2018.
!PLAIN [2] "React – The library for web and native user interfaces". [Online]. Available: https://react.dev/
!PLAIN [3] "TanStack Start Documentation". [Online]. Available: https://tanstack.com/start/latest
!PLAIN [4] "TanStack Query Documentation". [Online]. Available: https://tanstack.com/query/latest
!PLAIN [5] "Tailwind CSS Documentation". [Online]. Available: https://tailwindcss.com/docs
!PLAIN [6] "TypeScript Documentation". [Online]. Available: https://www.typescriptlang.org/docs/
!PLAIN [7] "Node.js Documentation". [Online]. Available: https://nodejs.org/docs/latest/api/
!PLAIN [8] "Express – Node.js web application framework". [Online]. Available: https://expressjs.com/
!PLAIN [9] "MySQL 8.0 Reference Manual". [Online]. Available: https://dev.mysql.com/doc/refman/8.0/en/
!PLAIN [10] "Socket.IO Documentation". [Online]. Available: https://socket.io/docs/v4/
!PLAIN [11] "Sign In With Google for Web". Google for Developers. [Online]. Available: https://developers.google.com/identity/gsi/web
!PLAIN [12] M. Jones, J. Bradley, N. Sakimura. "JSON Web Token (JWT)", RFC 7519, 2015. [Online]. Available: https://www.rfc-editor.org/rfc/rfc7519
!PLAIN [13] "Function calling with the Gemini API". Google AI for Developers. [Online]. Available: https://ai.google.dev/gemini-api/docs/function-calling
!PLAIN [14] "Tài liệu SePay". [Online]. Available: https://docs.sepay.vn/
!PLAIN [15] "Tài liệu payOS". [Online]. Available: https://payos.vn/docs/
!PLAIN [16] "Cloudinary Documentation". [Online]. Available: https://cloudinary.com/documentation
!PLAIN [17] "Render Documentation". [Online]. Available: https://render.com/docs
!PLAIN [18] "PlantUML". [Online]. Available: https://plantuml.com/
