# Dự án PetCare Clinic — quy tắc giao diện

## Bối cảnh
Website đặt lịch khám và chăm sóc thú cưng cho một phòng khám DUY NHẤT tại
120 Nguyễn Trãi, Thanh Xuân, Hà Nội. Không phải chuỗi, không phải hệ thống
nhiều chi nhánh. Người dùng chính là chủ chó mèo ở Hà Nội.

## Stack
- ReactJS (function component + hooks), TypeScript nếu dự án đang dùng
- Tailwind CSS cho toàn bộ style
- Không cài thêm thư viện animation. CẤM framer-motion, gsap, aos,
  react-spring, lottie. Chuyển động viết bằng CSS transition, CSS keyframes
  và IntersectionObserver.
- Icon: lucide-react (đã có sẵn trong dự án)
- Ảnh: file tĩnh trong /public/images, đặt tên theo quy ước dv-xx, bacsi-xx,
  gt-xx, csvc-xx, camket-xx, rong-xx

## Token thiết kế — khai trong tailwind.config và dùng qua tên, không hardcode hex
Nền tối (mặc định):
  bg #07100E · surface #0F1C19 · surface2 #152521 · line #1E332D
  ink #E9F2EE · muted #8EA49D · accent #2DD4A7 · accentInk #04231B
  accentSoft #102E26 · danger #FF6B81 · warn #F0B45C
Nền sáng:
  bg #F4F7F5 · surface #FFFFFF · surface2 #EDF3F0 · line #DCE6E1
  ink #0D1A17 · muted #5C6F69 · accent #0C8E6C · accentInk #FFFFFF
  accentSoft #DFF2EB · danger #D83F55 · warn #9A6316
Hỗ trợ cả hai chế độ qua class dark của Tailwind.

## Lưới và khoảng cách
- Rộng tối đa 1180px, lề hai bên 32/24/16px theo desktop/tablet/mobile
- Mọi khoảng cách là bội số của 8px
- Giữa hai khối lớn: 96/72/56px
- Điểm ngắt: 1280 / 1024 / 768 / 480. Kiểm tra kỹ ở 390px.

## Chữ
- Tiêu đề: font display, weight 700-800, letter-spacing -0.02em, text-wrap balance
- Chữ thường 16px desktop / 15px mobile, line-height 1.65, tối đa 65 ký tự một dòng
- Nhãn in hoa 11.5px, letter-spacing 0.12em, weight 600
- Font phải hiển thị đúng dấu tiếng Việt. Kiểm tra bằng chuỗi:
  "Quyển sổ tiêm của bé Mũm Mĩm"

## Token chuyển động — dùng đúng bốn mức này
  instant 120ms cubic-bezier(.2,0,.4,1)    phản hồi khi bấm
  quick   200ms cubic-bezier(.2,0,.2,1)    rê vào, mở menu, thông báo
  base    300ms cubic-bezier(.3,0,.1,1)    đổi bước, sắp xếp lại, đếm số
  story   600ms cubic-bezier(.16,1,.3,1)   vẽ nét, màn hình thành công

## Quy tắc bắt buộc
1. Trạng thái nghỉ của mọi khối là ĐÃ HIỆN ĐẦY ĐỦ. Ngoại lệ: toàn site dùng hiệu
   ứng "cuộn tới mới hiện" (fade-up) qua hook useScrollReveal (src/FE/hooks/
   use-scroll-reveal.ts, gắn ở __root). Hook tự gắn data-reveal cho mọi section,
   khối con trực tiếp của trang và footer; muốn hiệu ứng lần lượt cho phần tử con
   thì tự gắn data-reveal kèm --reveal-delay. Điều kiện: chỉ ẩn sau khi JS đã chạy
   (class reveal-ready trên html), hiện ngay khi bật giảm chuyển động, khối đã nằm
   trong màn hình lúc xuất hiện thì hiện luôn (trừ trang gắn data-reveal-replay, ví dụ
   /gioi-thieu: khối trong màn hình vẫn chạy hiệu ứng trồi lên khi mở trang).
   Hiệu ứng chạy hai chiều: khối ra khỏi màn hình thì ẩn lại, cuộn ngược lên thì
   khối trượt xuống từ phía trên.
2. Mọi hiệu ứng tắt sạch dưới @media (prefers-reduced-motion: reduce).
3. Vùng bấm tối thiểu 44x44px kể cả khi icon nhỏ hơn.
4. Mọi phần tử bấm được phải có focus ring nhìn thấy khi dùng bàn phím.
5. Mọi ảnh có alt mô tả nội dung thật, có width và height, loading="lazy"
   trừ ảnh hero.
6. Mọi danh sách phải có trạng thái rỗng, không để màn hình trắng.
7. Không bịa dịch vụ, giá, tên bác sĩ hay số liệu. Chỉ dùng dữ liệu được đưa
   trong prompt. Thiếu dữ liệu thì để biến rỗng và ghi chú TODO.
8. Không dùng emoji trong giao diện.

## Giọng văn
Xưng "chúng tôi" với khách, gọi khách là "bạn", gọi thú cưng là "bé cưng".
Câu ngắn, cụ thể. Không dùng từ hệ thống như "thực thể", "bản ghi".
