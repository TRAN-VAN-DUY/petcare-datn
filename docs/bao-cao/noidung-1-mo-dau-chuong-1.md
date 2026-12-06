!TITLE LỜI CẢM ƠN
Với lòng kính trọng và biết ơn sâu sắc, lời đầu tiên chúng em xin gửi lời cảm ơn chân thành đến các thầy cô của Học viện Công nghệ Bưu chính Viễn thông, đặc biệt là các thầy cô Khoa Công nghệ Thông tin 1. Các thầy cô đã truyền đạt kiến thức, kinh nghiệm và hỗ trợ chúng em trong suốt quá trình học tập.
Tiếp theo, chúng em xin gửi lời cảm ơn sâu sắc đến [TODO: tên giảng viên hướng dẫn]. Thầy/cô đã dành thời gian hướng dẫn, góp ý và định hướng giải quyết khi chúng em gặp khó khăn trong quá trình thực hiện đồ án.
Chúng em cũng xin cảm ơn gia đình và bạn bè đã luôn động viên, giúp chúng em hoàn thành đồ án.
Dù đã cố gắng, đồ án không tránh khỏi những thiếu sót. Chúng em rất mong nhận được ý kiến đóng góp của quý thầy cô và các bạn để hệ thống PetCare Clinic ngày càng hoàn thiện.
*Chúng em xin chân thành cảm ơn!*
!RIGHT *Hà Nội, ngày … tháng … năm 2026*
!RIGHT **NHÓM SINH VIÊN THỰC HIỆN**
!TITLE MỤC LỤC
!TOC
!TITLE DANH MỤC HÌNH ẢNH
!LOF
!TITLE-NOBREAK DANH MỤC BẢNG
!LOT
!BODY
# PHẦN MỞ ĐẦU
## 1. Phát biểu bài toán
Nuôi chó mèo ngày càng phổ biến tại các đô thị như Hà Nội, kéo theo nhu cầu khám bệnh, tiêm phòng và chăm sóc định kỳ cho thú cưng. Chủ nuôi muốn biết trước phòng khám có dịch vụ gì, giá bao nhiêu, bác sĩ nào còn trống lịch, và muốn đặt hẹn mà không phải gọi điện hay đến xếp hàng.
Thực tế, nhiều phòng khám thú y vẫn nhận lịch qua điện thoại hoặc tin nhắn mạng xã hội. Cách làm này dễ trùng giờ, khó biết bác sĩ nào rảnh, và hồ sơ khám của từng bé cưng nằm rải rác trên giấy. Khách cũng khó xem lại lịch sử khám, đơn thuốc hay lịch tái khám của thú cưng mình.
Về phía phòng khám, việc xếp lịch làm việc bác sĩ, duyệt lịch nghỉ, thu tiền, trả lời câu hỏi của khách và quản lý bài viết nếu làm thủ công sẽ tốn công và dễ sai sót.
Từ những vấn đề trên, nhóm xây dựng **website đặt lịch khám và chăm sóc thú cưng PetCare Clinic** cho một phòng khám duy nhất tại 120 Nguyễn Trãi, Thanh Xuân, Hà Nội. Hệ thống cho phép khách đặt lịch theo bác sĩ còn rảnh, thanh toán bằng mã QR tự xác nhận, theo dõi hồ sơ khám và trò chuyện với trợ lý ảo. Đồng thời hệ thống hỗ trợ bác sĩ, y tá và quản trị viên vận hành phòng khám trên cùng một nền tảng.
## 2. Lý do chọn đề tài
### 2.1. Nhu cầu đặt lịch khám thú cưng trực tuyến ngày càng tăng
Ý nghĩa: Chủ nuôi quen đặt dịch vụ qua điện thoại thông minh. Đặt lịch trực tuyến giúp họ chủ động chọn giờ, chọn bác sĩ và không phải chờ đợi tại phòng khám.
Mục tiêu:
- Xây dựng website cho phép khách xem dịch vụ, đặt lịch theo khung giờ bác sĩ còn rảnh và thanh toán trực tuyến.
- Cho phép khách quản lý thông tin thú cưng và xem lại hồ sơ khám bất kỳ lúc nào.
Tác động:
- Khách tiết kiệm thời gian, giảm trùng lịch.
- Bé cưng được theo dõi sức khỏe liên tục qua hồ sơ bệnh án điện tử.
### 2.2. Tối ưu hóa công tác vận hành phòng khám
Ý nghĩa: Phòng khám cần quản lý đồng thời lịch bác sĩ, lịch hẹn, hồ sơ bệnh án, thanh toán và tư vấn khách hàng. Dùng nhiều công cụ rời rạc khiến dữ liệu không khớp nhau.
Mục tiêu:
- Xây dựng hệ thống quản lý tập trung cho tài khoản, dịch vụ, lịch làm việc, lịch nghỉ, lịch hẹn, thanh toán, bài viết và đánh giá.
- Tự động hóa xác nhận thanh toán và trả lời câu hỏi thường gặp bằng trợ lý ảo.
Tác động:
- Giảm sai sót khi xếp lịch và thu tiền.
- Giảm tải cho y tá trực tư vấn, chỉ cần vào cuộc khi trợ lý ảo không trả lời được.
## 3. Mục tiêu đề tài
- **Nghiên cứu và áp dụng quy trình phát triển ứng dụng web:** từ phân tích yêu cầu, thiết kế, lập trình, kiểm thử đến triển khai lên máy chủ thật.
- **Xây dựng giao diện thân thiện, dễ dùng trên cả máy tính và điện thoại:** hỗ trợ nền sáng và nền tối, thao tác được bằng bàn phím, tắt hiệu ứng khi người dùng bật giảm chuyển động.
- **Đảm bảo đầy đủ nghiệp vụ của phòng khám:** đặt lịch, tiếp nhận, khám, ghi hồ sơ bệnh án, thanh toán, đánh giá dịch vụ sau khi khám.
- **Tích hợp trợ lý ảo và thanh toán tự động:** chatbot Gemini trả lời theo dữ liệu thật của phòng khám; thanh toán QR được xác nhận qua webhook.
- **Đảm bảo khả năng mở rộng:** kiến trúc phân lớp rõ ràng ở cả frontend và backend, API có tài liệu Swagger để frontend khác dùng chung.
## 4. Phạm vi đồ án
### 4.1. Phạm vi nghiên cứu lý thuyết
- Nghiên cứu mô hình ứng dụng web tách frontend và backend giao tiếp qua REST API.
- Nghiên cứu nguyên tắc thiết kế giao diện (UI/UX) và khả năng truy cập cho website dịch vụ.
- Nghiên cứu thiết kế cơ sở dữ liệu quan hệ, bài toán xếp lịch theo khung giờ và tránh trùng lịch.
- Tìm hiểu xác thực qua Google, phân quyền theo vai trò, thanh toán trực tuyến qua webhook và ứng dụng mô hình ngôn ngữ lớn trong tư vấn khách hàng.
### 4.2. Phạm vi ứng dụng thực tế
Hệ thống phục vụ bốn nhóm người dùng với các chức năng chính sau:
- **Khách hàng:** đăng nhập bằng Google, quản lý thông tin cá nhân và thú cưng, xem và lưu dịch vụ yêu thích, đặt lịch theo bác sĩ còn rảnh, thanh toán QR hoặc tại quầy, theo dõi lịch hẹn và hồ sơ khám, đánh giá dịch vụ, nhận thông báo, đọc bài viết Góc chăm sóc, chat với trợ lý ảo.
- **Bác sĩ:** xem lịch làm việc, đăng ký lịch nghỉ, xem lịch hẹn của mình, cập nhật hồ sơ bệnh án.
- **Y tá:** xem lịch hẹn và lịch làm việc của tất cả bác sĩ, tiếp nhận khách, thu tiền tại quầy, nhận các cuộc chat do trợ lý ảo chuyển sang.
- **Quản trị viên:** quản lý tài khoản khách hàng và nhân viên, dịch vụ, lịch bác sĩ, lịch nghỉ, lịch hẹn, thanh toán, thú cưng, bài viết và đánh giá.
Hệ thống chỉ phục vụ một phòng khám, không quản lý chuỗi nhiều chi nhánh.
## 5. Cấu trúc đồ án
Nội dung của đồ án được xây dựng thành các chương như sau:
- Chương 1. Cơ sở lý thuyết
- Chương 2. Phân tích thiết kế hệ thống
- Chương 3. Phát triển ứng dụng
## 6. Phân công công việc
!TABLE Phân công công việc
| Thành viên | Công việc |
| Trần Văn Duy | [TODO] |
| [TODO: họ tên thành viên 2] | [TODO] |
| [TODO: họ tên thành viên 3] | [TODO] |
Các phân hệ cần chia: đăng nhập và phân quyền; thú cưng và hồ sơ khám; dịch vụ, đánh giá, yêu thích; đặt lịch và khung giờ trống; lịch làm việc và lịch nghỉ; thanh toán QR; chatbot và chat với y tá; bài viết, thông báo; trang quản trị; thiết kế cơ sở dữ liệu và viết báo cáo.
# CHƯƠNG 1: CƠ SỞ LÝ THUYẾT
## 1. Giới thiệu
### 1.1. Định nghĩa và tính chất cơ bản
#### 1.1.1. Định nghĩa website đặt lịch khám và chăm sóc thú cưng
Website đặt lịch khám và chăm sóc thú cưng là hệ thống thông tin hoạt động trên Internet, cho phép phòng khám thú y giới thiệu dịch vụ và nhận lịch hẹn trực tuyến. Chủ nuôi có thể tra cứu dịch vụ, chọn bác sĩ và khung giờ, thanh toán, theo dõi hồ sơ khám và được tư vấn trực tuyến. Phía phòng khám dùng cùng hệ thống để xếp lịch bác sĩ, tiếp nhận bệnh, ghi bệnh án và thu tiền.
Một website đặt lịch khám thú cưng thường gồm các thành phần:
- Danh mục dịch vụ và thông tin chi tiết (tên, loại, giá, thời lượng, hình ảnh, đánh giá).
- Hồ sơ thú cưng của từng khách và lịch sử khám bệnh.
- Lịch làm việc của bác sĩ và khung giờ còn trống.
- Quy trình đặt lịch, xác nhận, tiếp nhận, khám và hoàn thành.
- Thanh toán trực tuyến hoặc tại quầy.
- Kênh tư vấn, thông báo và bài viết hướng dẫn chăm sóc.
- Quản lý người dùng và phân quyền theo vai trò.
#### 1.1.2. Các tính chất cơ bản
Website đặt lịch khám thú cưng vừa là website cung cấp dịch vụ trực tuyến, vừa là hệ thống quản lý nội bộ của phòng khám. Vì vậy nó có các tính chất sau:
- Tính trực tuyến, khách đặt lịch được mọi lúc, không phụ thuộc giờ mở cửa.
- Tính chính xác về thời gian: mỗi khung giờ chỉ được giao cho một bác sĩ còn rảnh, không trùng lịch.
- Tính phân quyền theo vai trò: khách hàng, bác sĩ, y tá, quản trị viên thấy và làm những việc khác nhau.
- Tính liên tục của hồ sơ: bệnh án của bé cưng được lưu qua nhiều lần khám.
- Tính tương tác thời gian thực: thông báo và tin nhắn tư vấn đến ngay.
- Tính tích hợp thanh toán và giao dịch điện tử.
- Tính bảo mật thông tin cá nhân và hồ sơ bệnh án.
- Tính hỗ trợ thống kê và ra quyết định cho người quản lý.
- Tính mở rộng và khả năng phát triển lâu dài.
### 1.2. Ứng dụng và phát triển
#### 1.2.1. Ứng dụng của website đặt lịch khám thú cưng
- Ứng dụng trong tiếp nhận và điều phối lịch khám của phòng khám thú y.
- Ứng dụng trong quản lý hồ sơ sức khỏe và lịch tái khám của thú cưng.
- Ứng dụng trong quản lý nhân sự: lịch làm việc, lịch nghỉ của bác sĩ.
- Ứng dụng trong tư vấn và chăm sóc khách hàng.
- Ứng dụng trong chuyển đổi số các cơ sở dịch vụ nhỏ.
#### 1.2.2. Xu hướng phát triển
- Phát triển về chức năng và nghiệp vụ: bệnh án điện tử, nhắc lịch tái khám, tiêm phòng.
- Phát triển về công nghệ: trợ lý ảo dùng mô hình ngôn ngữ lớn, thanh toán QR tự động.
- Phát triển về trải nghiệm người dùng: ưu tiên điện thoại, đăng nhập một chạm.
- Phát triển theo hướng tích hợp: ngân hàng, email, bản đồ, mạng xã hội.
- Phát triển bền vững, bảo mật và dễ bảo trì.
#### 1.2.3. Lợi ích và định hướng tương lai
*a. Lợi ích*
- **Đối với chủ nuôi:** xem trước dịch vụ và giá, đặt lịch theo giờ phù hợp, thanh toán trước bằng QR, xem lại hồ sơ khám của bé cưng trên điện thoại. Khách có câu hỏi được trợ lý ảo trả lời ngay, kể cả ngoài giờ làm việc.
- **Đối với phòng khám:** lịch hẹn được phân bổ tự động theo lịch làm việc và lịch nghỉ đã duyệt, giảm trùng lịch và giảm cuộc gọi điện. Thanh toán QR được xác nhận tự động, y tá không phải đối soát tay.
- **Đối với công tác quản lý:** quản trị viên theo dõi lịch hẹn, doanh thu, đánh giá dịch vụ trên một trang tổng quan để điều chỉnh nhân sự và dịch vụ.
- **Đối với cộng đồng nuôi thú cưng:** bài viết Góc chăm sóc và trang Hỏi đáp giúp chủ nuôi có kiến thức đúng về dinh dưỡng, tiêm phòng và vệ sinh.
*b. Định hướng tương lai*
- **Mở rộng chức năng:** nhắc lịch tiêm phòng và tái khám tự động, sổ tiêm điện tử, báo cáo thống kê chi tiết hơn.
- **Ứng dụng công nghệ mới:** trợ lý ảo hiểu lịch sử khám của từng bé cưng, ứng dụng di động dùng chung backend.
- **Nâng cao trải nghiệm:** rút ngắn luồng đặt lịch, hỗ trợ tốt hơn cho người dùng khuyết tật.
- **Phát triển bền vững:** tăng cường bảo mật dữ liệu, sao lưu định kỳ, dễ chuyển sang hạ tầng trả phí khi lượng khách tăng.
## 2. Các công nghệ và công cụ sử dụng
Hệ thống dùng JavaScript/TypeScript cho cả hai phía: frontend ReactJS chạy trên TanStack Start, backend NodeJS với Express, cơ sở dữ liệu MySQL. Các dịch vụ bên ngoài đều dùng gói miễn phí.
### 2.1. ReactJS và TanStack Start
#### 2.1.1. Giới thiệu
ReactJS là thư viện JavaScript mã nguồn mở do Meta phát triển, dùng để xây dựng giao diện người dùng từ các thành phần (component) độc lập và tái sử dụng được. React mô tả giao diện theo trạng thái (state) của dữ liệu; khi dữ liệu đổi, React tự cập nhật phần giao diện tương ứng. Dự án dùng React 19 với function component và hooks.
TanStack Start là framework xây trên React, TanStack Router và Vite. Framework này hỗ trợ render phía server (SSR) và định tuyến theo tệp: mỗi tệp trong `src/routes/` là một trang, ví dụ `lich-hen.tsx` là đường dẫn `/lich-hen`, `thu-cung_.$petId.tsx` là `/thu-cung/:petId`. Cây định tuyến được sinh tự động vào `routeTree.gen.ts`, nên tham số URL có kiểu dữ liệu rõ ràng.
#### 2.1.2. Đặc điểm
- **Kiến trúc component:** mỗi component gồm giao diện, logic xử lý và trạng thái riêng. Ví dụ nút Hủy lịch hẹn, chuông thông báo, bảng thời khóa biểu bác sĩ đều là component dùng lại được.
- **Virtual DOM:** khi state hoặc props đổi, React dựng cây ảo mới, so sánh với cây cũ và chỉ cập nhật phần khác biệt lên DOM thật.
- **Luồng dữ liệu một chiều:** dữ liệu đi từ component cha xuống con qua props, giúp dễ kiểm soát và dễ gỡ lỗi.
- **JSX:** viết cấu trúc giao diện ngay trong mã TypeScript.
- **Render phía server:** trang đầu tiên được dựng sẵn trên server, tải nhanh hơn và tốt cho công cụ tìm kiếm.
- **Quản lý dữ liệu từ server bằng TanStack Query:** mỗi loại dữ liệu có khóa cache riêng; sau thao tác ghi, các khóa liên quan được làm mới. Trang thanh toán hỏi lại trạng thái mỗi 4 giây cho đến khi đơn chuyển sang đã thanh toán.
- **Hệ sinh thái phong phú:** dự án dùng các thư viện trong bảng dưới đây.
!TABLE Thư viện chính của frontend
| Thư viện | Phiên bản | Dùng để |
| react, react-dom | 19.2 | Xây dựng giao diện |
| @tanstack/react-start | 1.168 | Framework, render phía server |
| @tanstack/react-router | 1.170 | Định tuyến theo tệp |
| @tanstack/react-query | 5.101 | Gọi API, cache dữ liệu |
| vite | 8.1 | Máy chủ phát triển và đóng gói |
| tailwindcss | 4.2 | Viết giao diện |
| @radix-ui/* | 1.x – 2.x | Thành phần giao diện có sẵn khả năng truy cập (hộp thoại, menu, tab…) |
| react-hook-form, zod | 7.71, 3.25 | Biểu mẫu và kiểm tra dữ liệu nhập |
| react-day-picker, date-fns | 9.14, 4.1 | Chọn ngày, xử lý ngày giờ |
| recharts | 2.15 | Biểu đồ trang quản trị |
| lucide-react | 0.575 | Bộ biểu tượng |
| sonner | 2.0 | Thông báo nhanh (toast) |
#### 2.1.3. Lý do lựa chọn
- Tái sử dụng component giúp xây nhanh bốn cổng giao diện: khách hàng, bác sĩ, y tá, quản trị.
- SSR và định tuyến có kiểu giúp trang công khai tải nhanh và ít lỗi đường dẫn.
- Cộng đồng lớn, tài liệu phong phú.
- Phù hợp giao diện nhiều tương tác như chọn khung giờ, lọc lịch hẹn, chat.
### 2.2. Tailwind CSS và TypeScript
#### 2.2.1. Giới thiệu
Tailwind CSS là framework CSS theo hướng utility-first: giao diện được ghép từ các class nhỏ, mỗi class ứng với một thuộc tính CSS (khoảng cách, màu, cỡ chữ, bố cục flex/grid, hiệu ứng). Dự án dùng Tailwind CSS 4 qua plugin `@tailwindcss/vite`.
TypeScript là siêu tập của JavaScript do Microsoft phát triển, bổ sung kiểu dữ liệu tĩnh và biên dịch ra JavaScript thuần. Toàn bộ frontend viết bằng TypeScript 5.8.
#### 2.2.2. Đặc điểm
*Tailwind CSS:*
- **Token thiết kế tập trung:** màu nền, màu chữ, màu nhấn, màu cảnh báo được khai báo một lần và dùng qua tên, không viết mã màu rời rạc. Mỗi token có hai giá trị cho nền tối và nền sáng, chuyển qua class `dark`.
- **Không xung đột CSS:** không phải đặt tên class phức tạp; mỗi component mang giao diện riêng.
- **Đáp ứng nhiều màn hình:** điểm ngắt 1280 / 1024 / 768 / 480 px, kiểm tra kỹ ở 390 px.
- **Chuyển động bằng CSS thuần:** transition, keyframes và IntersectionObserver, không dùng thư viện animation. Hiệu ứng tắt hẳn khi người dùng bật giảm chuyển động (`prefers-reduced-motion`).
- **Tối ưu dung lượng:** khi đóng gói, chỉ class thực sự dùng mới được giữ lại.
*TypeScript:*
- **Kiểu tĩnh:** phát hiện lỗi khi viết mã, giảm lỗi lúc chạy.
- **Interface và type:** định nghĩa rõ dữ liệu nhận từ API trong `src/FE/types`, props và state của component.
- **Hỗ trợ IDE:** gợi ý mã, tự kiểm tra lỗi, đổi tên an toàn.
#### 2.2.3. Lý do lựa chọn
- Viết giao diện nhanh, sửa trực tiếp trong component.
- Hỗ trợ sẵn nền sáng và nền tối, phù hợp yêu cầu của đề tài.
- TypeScript giúp frontend khớp với cấu trúc dữ liệu API, giảm lỗi khi backend thay đổi.
### 2.3. Backend – NodeJS và Express
#### 2.3.1. Giới thiệu
NodeJS là môi trường chạy JavaScript phía server, xây trên V8 của Google Chrome. NodeJS xử lý theo mô hình hướng sự kiện và vào/ra không chặn (non-blocking I/O), nên một tiến trình phục vụ được nhiều yêu cầu đồng thời. Dự án yêu cầu NodeJS 22 trở lên.
Express là framework web tối giản cho NodeJS, cung cấp định tuyến và cơ chế middleware để xây dựng REST API. Dự án dùng Express 5, viết bằng ES Module.
#### 2.3.2. Đặc điểm
- **Mô hình hướng sự kiện, không chặn:** phù hợp ứng dụng nhiều truy vấn cơ sở dữ liệu, gọi API bên ngoài (Gemini, cổng thanh toán) và kết nối thời gian thực.
- **Middleware:** mỗi request đi qua chuỗi hàm xử lý. Dự án dùng middleware để đọc cookie, kiểm tra phiên đăng nhập, phân quyền theo vai trò, xử lý CORS và xử lý lỗi tập trung.
- **Kiến trúc phân lớp MVC mở rộng:** Routes → Controllers → Services → Models. Lệnh `npm run check:layers` báo lỗi nếu một lớp gọi sai lớp.
- **RESTful API có tài liệu:** đặc tả OpenAPI hiển thị qua Swagger UI tại `/api-docs`.
- **Quản lý cấu hình tập trung:** mọi biến môi trường đọc ở `config/env.js`; dịch vụ nào để trống cấu hình thì phần tương ứng tự tắt.
- **Một tiến trình phục vụ cả hai phía:** khi triển khai, backend trả luôn frontend đã đóng gói.
!TABLE Thư viện chính của backend
| Thư viện | Phiên bản | Dùng để |
| express | 5.2 | Máy chủ web, định tuyến REST API |
| mysql2 | 3.24 | Kết nối và truy vấn MySQL |
| socket.io | 4.8 | Chat và thông báo thời gian thực |
| jsonwebtoken | 9.0 | Tạo và kiểm tra JWT |
| google-auth-library | 11.1 | Xác minh Google ID token |
| cookie-parser, cookie | 1.4, 2.0 | Đọc cookie phiên |
| cors | 2.8 | Cho phép frontend khác tên miền gọi API |
| @google/genai | 2.25 | Gọi mô hình Gemini |
| @payos/node | 2.0 | Tạo liên kết thanh toán payOS |
| cloudinary | 2.11 | Lưu ảnh trên đám mây |
| multer | 2.4 | Nhận tệp ảnh tải lên |
| nodemailer | 10.0 | Gửi email qua SMTP |
| swagger-ui-express | 5.0 | Trang tài liệu API |
#### 2.3.3. Lý do lựa chọn
- Cùng ngôn ngữ JavaScript với frontend, nhóm không phải chuyển đổi giữa hai ngôn ngữ.
- Khởi động nhẹ, chạy tốt trên gói miễn phí của Render.
- Socket.IO, SDK Gemini, payOS và Cloudinary đều có thư viện chính thức cho NodeJS.
- Kiến trúc phân lớp giúp mã rõ ràng; service không nhận `req`/`res` nên gọi lại được từ socket và script kiểm thử.
### 2.4. Cơ sở dữ liệu MySQL
#### 2.4.1. Giới thiệu
MySQL là hệ quản trị cơ sở dữ liệu quan hệ mã nguồn mở, dùng ngôn ngữ SQL. Dữ liệu lưu trong các bảng gồm hàng và cột, liên kết nhau qua khóa chính và khóa ngoại. Khi triển khai, cơ sở dữ liệu đặt trên máy chủ Aiven MySQL.
#### 2.4.2. Đặc điểm
- **Mô hình quan hệ:** phù hợp nghiệp vụ phòng khám có cấu trúc rõ: người dùng sở hữu thú cưng, lịch hẹn gắn thú cưng, bác sĩ và nhiều dịch vụ, mỗi lịch hẹn có hồ sơ bệnh án và thanh toán.
- **Hỗ trợ giao dịch ACID (InnoDB):** thao tác đặt lịch hẹn và lưu lịch làm việc bác sĩ chạy trong giao dịch (hàm withTransaction), tránh hai khách cùng giữ một khung giờ.
- **Kiểu liệt kê (ENUM) cho trạng thái:** ví dụ vai trò `CUSTOMER`, `DOCTOR`, `NURSE`, `ADMIN`; trạng thái lịch hẹn `BOOKED`, `CHECKED_IN`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`.
- **Bảo mật:** kết nối đến Aiven qua SSL; truy vấn dùng tham số hóa của mysql2 để chống SQL injection.
- **Sao lưu và khôi phục:** `schema.sql` và `seed.sql` tạo lại toàn bộ cơ sở dữ liệu bằng lệnh `npm run db:init`.
!TABLE Các bảng dữ liệu chính trong MySQL
| Nhóm | Bảng |
| Tài khoản, phiên | users, session_tokens |
| Dịch vụ | service_categories, services, service_images, service_reviews, favorites |
| Thú cưng, bệnh án | pets, medical_records |
| Lịch | doctor_schedules, doctor_leaves, appointments, appointment_services |
| Thanh toán | payments |
| Tư vấn | conversations, messages |
| Nội dung, thông báo | posts, site_contents, notifications |
#### 2.4.3. Lý do lựa chọn
- Dữ liệu lịch hẹn và thanh toán cần tính toàn vẹn cao.
- Miễn phí, phổ biến, có gói lưu trữ đám mây miễn phí (Aiven).
- Tích hợp tốt với NodeJS qua mysql2, hỗ trợ Promise và connection pool.
### 2.5. Giao tiếp thời gian thực Socket.IO
Socket.IO là thư viện giao tiếp hai chiều giữa trình duyệt và server, dùng WebSocket và tự chuyển sang long-polling khi WebSocket bị chặn. Server chủ động đẩy dữ liệu xuống mà không chờ client hỏi.
Trong hệ thống, Socket.IO dùng cho chat tư vấn và chuông thông báo. Client kết nối kèm token: `io('<địa chỉ backend>', { auth: { token } })`; khách vãng lai dùng mã `guestKey`. Server kiểm tra quyền truy cập từng cuộc trò chuyện trước khi cho tham gia. Frontend trong repo hiện hỏi lại API định kỳ thay cho Socket.IO, còn Socket.IO phục vụ frontend khác dùng chung backend.
### 2.6. Đăng nhập Google và JSON Web Token
**Google Identity Services** cho phép đăng nhập bằng tài khoản Google, hệ thống không lưu mật khẩu riêng. Người dùng không phải nhớ thêm mật khẩu, phòng khám không phải xử lý quên mật khẩu.
**JSON Web Token (JWT)** là chuỗi chứa thông tin người dùng, được ký bằng khóa bí mật của server nên không sửa được. Khóa bí mật phải dài từ 32 ký tự, nếu không server từ chối khởi động.
Luồng đăng nhập:
1. Frontend gửi Google ID token lên `POST /api/auth/google`.
2. Server xác minh token với Google, tìm tài khoản theo `google_id`, không có thì theo email; chưa có thì tạo tài khoản khách hàng mới.
3. Server hủy các phiên cũ, tạo JWT hạn 7 ngày, lưu vào bảng `session_tokens`, trả về trong cookie HttpOnly và trong trường `data.token`.
4. Các lần gọi sau gửi kèm header `Authorization: Bearer <token>`.
Tài khoản quản trị đầu tiên được tạo từ biến `ADMIN_EMAIL`. Quản trị viên tạo tài khoản bác sĩ, y tá bằng email Google của họ.
### 2.7. Trí tuệ nhân tạo Google Gemini
Gemini là họ mô hình ngôn ngữ lớn của Google, gọi qua thư viện `@google/genai`. Hệ thống dùng mô hình dòng Flash (mặc định `gemini-3.5-flash-lite`) làm trợ lý ảo, kèm một danh sách mô hình dự phòng.
Các kỹ thuật áp dụng:
- **Gọi hàm (function calling):** server khai báo cho Gemini danh sách công cụ tra dữ liệu như tìm dịch vụ, xem giờ trống bác sĩ, xem lịch hẹn của tôi. Gemini đọc câu hỏi và tự chọn công cụ; server chạy công cụ trên cơ sở dữ liệu rồi trả kết quả để Gemini viết câu trả lời. Dữ liệu luôn lấy tại thời điểm hỏi, không cần huấn luyện mô hình.
- **Công cụ theo vai trò:** khách vãng lai, khách hàng, bác sĩ, y tá, quản trị viên được khai báo các bộ công cụ khác nhau. Mỗi công cụ tự kiểm tra lại quyền, nên câu lừa kiểu "xem lịch hẹn của người khác" vẫn bị chặn.
- **Chỉ dẫn hệ thống (system instruction):** quy định vai trò, giọng văn, ngày hôm nay và quy tắc "không bịa, mọi số liệu phải lấy bằng công cụ".
- **Mô hình dự phòng và giới hạn thời gian:** mỗi lần gọi tối đa 20 giây; mô hình quá tải (503), hết lượt (429) hoặc không dùng được (404) thì chuyển sang mô hình kế tiếp.
- **Chuyển sang người thật:** câu có dấu hiệu cấp cứu, câu hỏi về triệu chứng, thuốc, khiếu nại, hoặc khách bấm "Gặp nhân viên tư vấn" thì cuộc trò chuyện chuyển sang chờ y tá (`WAITING_STAFF`).
### 2.8. Thanh toán QR: SePay và payOS
Thanh toán QR theo chuẩn VietQR cho phép khách quét mã bằng ứng dụng ngân hàng bất kỳ. Hệ thống hỗ trợ hai nhà cung cấp, chọn qua biến cấu hình:
- **SePay** (đang dùng, kết nối tài khoản MB Bank): SePay theo dõi biến động số dư và gọi webhook về server khi có tiền vào. Server kiểm tra khóa API của webhook, đối chiếu nội dung chuyển khoản và số tiền, rồi đánh dấu lịch hẹn đã thanh toán.
- **payOS** (giữ lại để dùng khi cần): server tạo liên kết thanh toán qua `@payos/node`; payOS gọi `POST /api/payments/webhook` khi giao dịch xong, server xác minh chữ ký trước khi cập nhật.
Webhook cần địa chỉ HTTPS công khai; khi chạy trên máy cá nhân dùng ngrok hoặc Cloudflare Tunnel. Khách cũng có thể chọn trả tại quầy, khi đó y tá xác nhận thu tiền trên cổng y tá.
### 2.9. Lưu trữ ảnh Cloudinary
Cloudinary là nền tảng lưu trữ và phân phối hình ảnh trên đám mây, có CDN và tự tối ưu ảnh. Hệ thống lưu ảnh thú cưng, ảnh đại diện, ảnh dịch vụ và ảnh bìa bài viết. Server nhận tệp qua `multer`, rồi đẩy lên Cloudinary khi triển khai trên Render, hoặc lưu vào thư mục `backend/uploads` khi chạy trên máy. Lý do dùng Cloudinary: máy chủ Render miễn phí xóa tệp cục bộ mỗi lần khởi động lại.
### 2.10. Các dịch vụ triển khai và công cụ hỗ trợ
!TABLE Dịch vụ bên ngoài hệ thống sử dụng
| Việc | Dịch vụ | Ghi chú |
| Đăng nhập | Google Identity Services | Không có mật khẩu riêng |
| Chatbot | Google Gemini | Gọi công cụ tra dữ liệu thật; có mô hình dự phòng khi quá tải |
| Thanh toán QR | SePay + tài khoản MB; payOS dự phòng | Xác nhận qua webhook |
| Gửi email | Gmail SMTP (trên máy), Brevo (trên Render) | Render bản miễn phí chặn cổng SMTP |
| Lưu ảnh | Cloudinary | Trên máy dùng thư mục backend/uploads |
| Chạy web | Render (Web Service) | Backend phục vụ luôn frontend đã build |
| Cơ sở dữ liệu | Aiven MySQL | Kết nối SSL |
| Giữ server hoạt động | UptimeRobot | Gọi /health/db mỗi 5 phút |
Công cụ phát triển: Git và GitHub quản lý mã nguồn; ESLint và Prettier giữ mã thống nhất; Swagger UI kiểm thử API; script `npm run test:e2e` chạy hơn 120 phép kiểm tra trên các luồng chính với MySQL thật; PlantUML vẽ biểu đồ hoạt động, biểu đồ tuần tự và sơ đồ ERD; Figma lưu wireframe giao diện.
## 3. Kiến trúc ứng dụng
### 3.1. Kiến trúc tổng thể
Hệ thống theo mô hình client – server, frontend và backend tách rời, giao tiếp qua REST API trả JSON. Khi triển khai trên Render, backend phục vụ luôn frontend đã đóng gói trên cùng một tên miền.
!FIG anh/kien-truc-tong-the.png | Kiến trúc tổng thể hệ thống PetCare Clinic
Mỗi phía chia bốn lớp, lớp trên chỉ gọi lớp ngay dưới. Chỉ backend được truy cập cơ sở dữ liệu và gọi dịch vụ bên ngoài; cổng thanh toán báo kết quả ngược về backend qua webhook. Chat và thông báo có thêm kênh Socket.IO song song với REST API.
### 3.2. Frontend (Web Application)
- Framework: ReactJS 19 + TanStack Start (render phía server), TypeScript.
- Giao diện: Tailwind CSS 4, Radix UI, lucide-react.
- Quản lý trạng thái: TanStack Query cho dữ liệu từ server, React hooks cho trạng thái giao diện.
- Luật ESLint chặn import sai lớp.
!TABLE Các lớp của frontend
| Lớp | Thư mục | Nhiệm vụ |
| Trang | src/routes/ | Khai báo route, đọc tham số URL, kiểm tra quyền truy cập, ghép component; không gọi API |
| Giao diện | src/FE/components/ | Hiển thị và nhận thao tác; chia theo ui, layout, customer, doctor, nurse, admin; chứa trạng thái tải, rỗng, lỗi |
| Logic | src/FE/hooks/ | Hook TanStack Query theo vai trò (use-public, use-customer, use-doctor, use-staff, use-admin), useAuth, khóa cache |
| Dữ liệu | src/FE/services/ | Gọi REST API qua http-client.ts, gắn header Authorization: Bearer |
| Dùng chung | src/FE/types, src/FE/lib | Kiểu dữ liệu, hàm tiện ích |
Ví dụ luồng khách hủy lịch hẹn: trang `lich-hen.tsx` → component `cancel-appointment.tsx` → hook `useCancelAppointment()` → service `cancelAppointment(id, reason)` → `POST /api/me/appointments/:id/cancel`.
Các cổng giao diện chính:
- **Trang công khai:** trang chủ, Giới thiệu, Dịch vụ, Góc chăm sóc, Hỏi đáp, Đăng nhập.
- **Khách hàng:** Đặt lịch, Lịch hẹn, Thú cưng, Hồ sơ khám, Yêu thích, Tài khoản.
- **Bác sĩ** (`/bac-si`) và **y tá** (`/y-ta`).
- **Quản trị** (`/admin`): tổng quan, khách hàng, nhân viên, dịch vụ, lịch bác sĩ, lịch nghỉ, lịch hẹn, thanh toán, thú cưng, tin tức, đánh giá.
### 3.3. Backend (NodeJS – Express)
- Xây dựng RESTful API, tài liệu Swagger tại `/api-docs`.
- Xử lý nghiệp vụ phòng khám: khung giờ trống theo bước 30 phút, đặt lịch, lịch làm việc và lịch nghỉ, bệnh án, thanh toán.
- Kết nối MySQL qua mysql2, Socket.IO cho chat.
- Tích hợp Gemini, SePay/payOS, Cloudinary, Google, email.
!TABLE Các lớp của backend
| Lớp | Thư mục | Nhiệm vụ |
| Routes | src/routes/index.js | Khai báo đường dẫn, gắn middleware đăng nhập và phân quyền, trỏ tới controller |
| Controllers | src/controllers/ | Đọc req, gọi service, trả kết quả bằng ok() / created() |
| Services | src/services/ | Toàn bộ nghiệp vụ, kiểm tra dữ liệu và quyền sở hữu; báo lỗi bằng badRequest, notFound, forbidden, conflict |
| Models | src/models/ | Chỉ chứa câu SQL |
| Hỗ trợ | config/, middlewares/, sockets/, utils/, docs/ | Cấu hình, kết nối MySQL, kiểm tra phiên, xử lý lỗi, Socket.IO, đặc tả OpenAPI |
Service chia theo miền nghiệp vụ: authService, userService, petService, catalogService, appointmentService, availabilityService, scheduleService, leaveService, paymentService, reviewService, favoriteService, contentService, homeService, notificationService, chatService, chatbotService, chatTools, chatBookingService, mailService, uploadService. Service không nhận `req`/`res` nên được gọi lại từ socket và script.
