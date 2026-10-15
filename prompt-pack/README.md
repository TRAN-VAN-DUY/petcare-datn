# Bộ prompt dựng giao diện PetCare Clinic

## Cách dùng
1. Copy `CLAUDE.md` vào thư mục gốc dự án (dùng Claude Code), hoặc
   `.cursorrules` nếu dùng Cursor. Chỉ làm một lần.
2. Mỗi lần dựng một khối, mở đúng một file trong `prompts/` và dán toàn bộ
   nội dung sau dòng `---` vào AI.
3. Dựng xong khối nào thì chạy thử khối đó trước khi sang khối tiếp theo.
   Đừng dán nhiều prompt một lúc.

## Thứ tự nên dựng
1. `prompts/09-the-dich-vu-component-dung-lai.md` — Thẻ dịch vụ — component dùng lại
2. `prompts/10-luoi-dich-vu-va-bo-loc.md` — Lưới dịch vụ và bộ lọc
3. `prompts/11-trang-chi-tiet-dich-vu.md` — Trang chi tiết dịch vụ
4. `prompts/12-luong-chan-dang-nhap-va-quay-lai.md` — Luồng chặn đăng nhập và quay lại
5. `prompts/13-trang-dat-lich-bon-buoc.md` — Trang đặt lịch bốn bước
6. `prompts/14-trang-yeu-thich.md` — Trang yêu thích
7. `prompts/15-bo-trang-thai-rong-va-khung-cho.md` — Bộ trạng thái rỗng và khung chờ
8. `prompts/01-hero-trang-chu.md` — Hero trang chủ
9. `prompts/02-bon-cam-ket.md` — Bốn cam kết
10. `prompts/03-quy-trinh-bon-buoc.md` — Quy trình bốn bước
11. `prompts/04-dai-bac-si-troi-ngang.md` — Dải bác sĩ trôi ngang
12. `prompts/05-ho-so-benh-an-so.md` — Hồ sơ bệnh án số
13. `prompts/06-tro-ly-ao.md` — Trợ lý ảo
14. `prompts/07-bang-gia-nhanh-va-cam-nhan-khach-hang.md` — Bảng giá nhanh và cảm nhận khách hàng
15. `prompts/08-hoi-dap-va-loi-moi-cuoi.md` — Hỏi đáp và lời mời cuối
16. `prompts/16-cau-chuyen-va-cot-moc.md` — Câu chuyện và cột mốc
17. `prompts/17-thanh-dieu-huong-va-chan-trang.md` — Thanh điều hướng và chân trang

Lý do thứ tự này: thẻ dịch vụ (09) là thành phần được dùng lại ở nhiều trang
nhất, làm chuẩn nó trước thì các trang sau nhanh hơn hẳn. Hero (01) nặng nhất
và dễ phải sửa lại nhất nên để sau.

## Toàn bộ prompt
- `prompts/01-hero-trang-chu.md` — 01 Hero trang chủ
- `prompts/02-bon-cam-ket.md` — 02 Bốn cam kết
- `prompts/03-quy-trinh-bon-buoc.md` — 03 Quy trình bốn bước
- `prompts/04-dai-bac-si-troi-ngang.md` — 04 Dải bác sĩ trôi ngang
- `prompts/05-ho-so-benh-an-so.md` — 05 Hồ sơ bệnh án số
- `prompts/06-tro-ly-ao.md` — 06 Trợ lý ảo
- `prompts/07-bang-gia-nhanh-va-cam-nhan-khach-hang.md` — 07 Bảng giá nhanh và cảm nhận khách hàng
- `prompts/08-hoi-dap-va-loi-moi-cuoi.md` — 08 Hỏi đáp và lời mời cuối
- `prompts/09-the-dich-vu-component-dung-lai.md` — 09 Thẻ dịch vụ — component dùng lại
- `prompts/10-luoi-dich-vu-va-bo-loc.md` — 10 Lưới dịch vụ và bộ lọc
- `prompts/11-trang-chi-tiet-dich-vu.md` — 11 Trang chi tiết dịch vụ
- `prompts/12-luong-chan-dang-nhap-va-quay-lai.md` — 12 Luồng chặn đăng nhập và quay lại
- `prompts/13-trang-dat-lich-bon-buoc.md` — 13 Trang đặt lịch bốn bước
- `prompts/14-trang-yeu-thich.md` — 14 Trang yêu thích
- `prompts/15-bo-trang-thai-rong-va-khung-cho.md` — 15 Bộ trạng thái rỗng và khung chờ
- `prompts/16-cau-chuyen-va-cot-moc.md` — 16 Câu chuyện và cột mốc
- `prompts/17-thanh-dieu-huong-va-chan-trang.md` — 17 Thanh điều hướng và chân trang

## Hai điều AI hay làm sai
- Tự cài `framer-motion`, `gsap`, `aos`. CLAUDE.md đã cấm rõ — nếu AI vẫn
  làm, nhắc lại đúng câu đó thay vì sửa tay.
- Bịa thêm dịch vụ, giá hoặc tên bác sĩ không có thật. CLAUDE.md yêu cầu chỉ
  dùng dữ liệu được đưa trong prompt.

## Ảnh
Các prompt tham chiếu ảnh trong `/public/images`. Lấy từ gói PetCare-BoAnh.zip,
giải nén thư mục `png` vào đó.
