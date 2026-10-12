# 06 — Trợ lý ảo

> Khung hội thoại mẫu, chữ gõ dần.

---

Dựng component ChatbotPreview — khung hội thoại mẫu tĩnh giới thiệu chatbot.

Nội dung chính xác:
- H2: "Hỏi gì cũng được, trả lời bằng dữ liệu thật"
- Mô tả: "Trợ lý ảo đọc trực tiếp bảng giá, lịch bác sĩ và danh mục dịch vụ của
  phòng khám, nên không bịa ra dịch vụ không có."
- Ba chip câu hỏi gợi ý bấm được:
  "Tắm cho chó Poodle hết bao nhiêu?"
  "Mèo 3 tháng tiêm mũi gì?"
  "Chủ nhật có mở cửa không?"
- Câu trả lời mẫu hiển thị cho chip đầu tiên:
  "Tắm gội và cắt tỉa cho Poodle dưới 10kg là 200.000đ, khoảng 60 phút. Đã gồm
  vệ sinh tai và cắt móng."

Bố cục: khung chat bo góc 16px, bong bóng câu hỏi canh phải màu surface2,
bong bóng trả lời canh trái màu accentSoft, bo góc 11px 11px 11px 3px.

Chuyển động: câu trả lời gõ dần 22ms mỗi ký tự, có con trỏ nhấp nháy trong lúc
gõ rồi tắt khi xong. Chạy một lần khi khối vào khung nhìn. Bấm chip khác thì
gõ lại câu trả lời tương ứng.
Dưới prefers-reduced-motion: hiện ngay toàn bộ câu trả lời, không gõ.
