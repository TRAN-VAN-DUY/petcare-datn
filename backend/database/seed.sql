-- Dữ liệu mẫu để chạy thử. Chạy sau schema.sql.
USE thu_cung;

INSERT IGNORE INTO service_categories (id, name) VALUES
  (1, 'Khám bệnh'), (2, 'Tiêm phòng'), (3, 'Spa & làm đẹp'), (4, 'Xét nghiệm');

INSERT IGNORE INTO services (id, category_id, name, description, price, duration_minutes, is_featured) VALUES
  (1, 1, 'Khám tổng quát', 'Kiểm tra sức khỏe toàn diện: tim, phổi, da, lông, răng miệng.', 150000, 30, 1),
  (2, 1, 'Khám da liễu', 'Khám và điều trị các bệnh về da, nấm, ve rận.', 200000, 30, 0),
  (3, 2, 'Tiêm phòng dại', 'Vắc xin phòng dại cho chó, mèo từ 3 tháng tuổi.', 120000, 15, 1),
  (4, 2, 'Tiêm vắc xin 7 bệnh (chó)', 'Phòng Care, Parvo, viêm gan và các bệnh phổ biến ở chó.', 250000, 15, 0),
  (5, 3, 'Tắm và sấy', 'Tắm bằng sữa tắm chuyên dụng, sấy khô, chải lông.', 180000, 60, 1),
  (6, 3, 'Cắt tỉa lông', 'Cắt tỉa tạo kiểu theo yêu cầu.', 250000, 60, 0),
  (7, 4, 'Xét nghiệm máu', 'Công thức máu và sinh hóa cơ bản.', 350000, 30, 0),
  (8, 4, 'Siêu âm ổ bụng', 'Siêu âm kiểm tra gan, thận, bàng quang.', 300000, 30, 0);

INSERT IGNORE INTO site_contents (content_key, title, body) VALUES
  ('intro', 'Phòng khám thú y Thú Cưng', 'Chăm sóc toàn diện cho thú cưng của bạn với đội ngũ bác sĩ giàu kinh nghiệm.'),
  ('hotline', 'Hotline', '1900 0000');

-- Tài khoản Admin đầu tiên được tạo tự động từ ADMIN_EMAIL trong file .env khi chạy server.
-- Bác sĩ, y tá do Admin tạo trên trang quản trị bằng email Google của họ.
