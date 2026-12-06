-- Cơ sở dữ liệu hệ thống chăm sóc và đặt lịch khám thú cưng
-- Chạy: mysql -u <user> -p < database/schema.sql

CREATE DATABASE IF NOT EXISTS thu_cung CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE thu_cung;

-- Tài khoản: khách, bác sĩ, y tá, admin. Đăng nhập bằng Google.
CREATE TABLE IF NOT EXISTS users (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  email            VARCHAR(255) NOT NULL UNIQUE,
  google_id        VARCHAR(64) NULL UNIQUE,
  full_name        VARCHAR(150) NOT NULL DEFAULT '',
  avatar_url       VARCHAR(500) NULL,
  phone            VARCHAR(20) NULL,
  address          VARCHAR(255) NULL,
  role             ENUM('CUSTOMER','DOCTOR','NURSE','ADMIN') NOT NULL DEFAULT 'CUSTOMER',
  status           ENUM('ACTIVE','LOCKED') NOT NULL DEFAULT 'ACTIVE',
  experience_years INT NULL,
  achievements     TEXT NULL,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Phiên đăng nhập (JWT). Mỗi tài khoản chỉ có một phiên hoạt động.
CREATE TABLE IF NOT EXISTS session_tokens (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  token      VARCHAR(1024) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  user_id    INT NOT NULL,
  ip_address VARCHAR(64) NULL,
  user_agent VARCHAR(500) NULL,
  expires_at DATETIME NOT NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_session_user (user_id, is_deleted),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS service_categories (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS services (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  category_id      INT NOT NULL,
  name             VARCHAR(200) NOT NULL,
  description      TEXT NULL,
  process_steps    TEXT NULL,        -- quy trình thực hiện, mỗi bước một dòng
  preparation_notes TEXT NULL,       -- lưu ý trước khi đến (nhịn ăn, mang sổ tiêm, sẽ cân, lấy máu...), mỗi ý một dòng
  aftercare_notes  TEXT NULL,        -- chăm sóc tại nhà sau khi làm dịch vụ, mỗi ý một dòng
  target_species   VARCHAR(20) NOT NULL DEFAULT 'ALL', -- loài áp dụng: ALL, Chó, Mèo
  price            INT NOT NULL,
  duration_minutes INT NOT NULL,
  image_url        VARCHAR(500) NULL,
  is_featured      TINYINT(1) NOT NULL DEFAULT 0,
  status           ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES service_categories(id)
);

-- Ảnh phụ của dịch vụ (bộ sưu tập hiển thị ở trang chi tiết). Ảnh chính vẫn là services.image_url.
CREATE TABLE IF NOT EXISTS service_images (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  service_id  INT NOT NULL,
  image_url   VARCHAR(500) NOT NULL,
  sort_order  INT NOT NULL DEFAULT 0,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_service_image (service_id, sort_order),
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
);

-- Dịch vụ đã chọn (yêu thích) của khách.
CREATE TABLE IF NOT EXISTS favorites (
  user_id    INT NOT NULL,
  service_id INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, service_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (service_id) REFERENCES services(id)
);

CREATE TABLE IF NOT EXISTS pets (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  owner_id          INT NOT NULL,
  name              VARCHAR(100) NOT NULL,
  species           VARCHAR(50) NOT NULL,
  gender            ENUM('MALE','FEMALE') NOT NULL,
  breed             VARCHAR(100) NULL,
  birth_date        DATE NULL,
  weight_kg         DECIMAL(5,2) NULL,
  identifying_marks VARCHAR(255) NULL,
  is_neutered       TINYINT(1) NOT NULL DEFAULT 0,
  avatar_url        VARCHAR(500) NULL,
  note              TEXT NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id)
);

-- Lịch làm việc theo thứ trong tuần (1 = thứ Hai ... 7 = Chủ nhật).
CREATE TABLE IF NOT EXISTS doctor_schedules (
  doctor_id  INT NOT NULL,
  weekday    TINYINT NOT NULL,
  start_time TIME NOT NULL,
  end_time   TIME NOT NULL,
  PRIMARY KEY (doctor_id, weekday),
  FOREIGN KEY (doctor_id) REFERENCES users(id)
);

-- Đăng ký nghỉ, cần Admin duyệt. Quy định một buổi mỗi tuần: đăng ký thêm thì bác sĩ phải xác nhận và Admin thấy cảnh báo.
CREATE TABLE IF NOT EXISTS doctor_leaves (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  doctor_id     INT NOT NULL,
  leave_date    DATE NOT NULL,
  session       ENUM('MORNING','AFTERNOON') NOT NULL,
  reason        VARCHAR(500) NOT NULL,
  note          VARCHAR(500) NULL,  -- ghi chú thêm của bác sĩ (người trực thay, cách liên hệ...)
  status        ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
  reject_reason VARCHAR(500) NULL,
  admin_note    VARCHAR(500) NULL,  -- ghi chú của Admin khi duyệt hoặc từ chối
  reviewed_by   INT NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at   DATETIME NULL,
  INDEX idx_leave_doctor_date (doctor_id, leave_date),
  FOREIGN KEY (doctor_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS appointments (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  user_id        INT NOT NULL,
  pet_id         INT NOT NULL,
  doctor_id      INT NOT NULL,
  start_at       DATETIME NOT NULL,
  end_at         DATETIME NOT NULL,
  total_duration INT NOT NULL,
  total_amount   INT NOT NULL,
  status         ENUM('BOOKED','CHECKED_IN','IN_PROGRESS','COMPLETED','CANCELLED') NOT NULL DEFAULT 'BOOKED',
  payment_method ENUM('ONLINE','COUNTER') NOT NULL,
  payment_status ENUM('UNPAID','PAID') NOT NULL DEFAULT 'UNPAID',
  source         ENUM('WEB','CHAT') NOT NULL DEFAULT 'WEB',
  cancel_reason  VARCHAR(500) NULL,
  note           VARCHAR(500) NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_appt_doctor_time (doctor_id, start_at),
  INDEX idx_appt_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (pet_id) REFERENCES pets(id),
  FOREIGN KEY (doctor_id) REFERENCES users(id)
);

-- Dịch vụ trong lịch hẹn. Giá và thời lượng chốt tại lúc đặt.
CREATE TABLE IF NOT EXISTS appointment_services (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  appointment_id   INT NOT NULL,
  service_id       INT NOT NULL,
  service_name     VARCHAR(200) NOT NULL,
  price            INT NOT NULL,
  duration_minutes INT NOT NULL,
  is_done          TINYINT(1) NOT NULL DEFAULT 0,
  done_at          DATETIME NULL,
  FOREIGN KEY (appointment_id) REFERENCES appointments(id),
  FOREIGN KEY (service_id) REFERENCES services(id)
);

CREATE TABLE IF NOT EXISTS medical_records (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  appointment_id INT NOT NULL UNIQUE,
  pet_id         INT NOT NULL,
  doctor_id      INT NOT NULL,
  notes          TEXT NOT NULL,
  health_status  VARCHAR(500) NULL,
  weight_kg      DECIMAL(5,2) NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (appointment_id) REFERENCES appointments(id),
  FOREIGN KEY (pet_id) REFERENCES pets(id),
  FOREIGN KEY (doctor_id) REFERENCES users(id)
);

-- Giao dịch thanh toán qua payOS.
CREATE TABLE IF NOT EXISTS payments (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  appointment_id INT NOT NULL,
  order_code     BIGINT NOT NULL UNIQUE,
  amount         INT NOT NULL,
  method         ENUM('ONLINE','COUNTER') NOT NULL,
  status         ENUM('PENDING','PAID','CANCELLED') NOT NULL DEFAULT 'PENDING',
  checkout_url   VARCHAR(500) NULL,
  qr_code        TEXT NULL,
  reference      VARCHAR(100) NULL,
  confirmed_by   INT NULL,
  paid_at        DATETIME NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_payment_appt (appointment_id),
  FOREIGN KEY (appointment_id) REFERENCES appointments(id)
);

-- Chat: khách trò chuyện với trợ lý ảo (chatbot). Trạng thái WAITING_STAFF, WITH_STAFF và các cột assigned_staff_id, handover_reason, waiting_since, guest_name, guest_phone, bot_fail_count còn lại từ bản cũ (chuyển y tá), hiện không dùng.
CREATE TABLE IF NOT EXISTS conversations (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  user_id           INT NULL,
  guest_key         CHAR(36) NULL,
  guest_name        VARCHAR(150) NULL,
  guest_phone       VARCHAR(20) NULL,
  status            ENUM('BOT','WAITING_STAFF','WITH_STAFF','CLOSED') NOT NULL DEFAULT 'BOT',
  assigned_staff_id INT NULL,
  handover_reason   VARCHAR(255) NULL,
  bot_fail_count    INT NOT NULL DEFAULT 0,
  booking_draft     JSON NULL,
  waiting_since     DATETIME NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  closed_at         DATETIME NULL,
  INDEX idx_conv_user (user_id, status),
  INDEX idx_conv_guest (guest_key, status),
  INDEX idx_conv_status (status)
);

CREATE TABLE IF NOT EXISTS messages (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  conversation_id INT NOT NULL,
  sender_type     ENUM('USER','BOT','STAFF','SYSTEM') NOT NULL,
  sender_id       INT NULL,
  content         TEXT NOT NULL,
  meta            JSON NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_msg_conv (conversation_id, id),
  FOREIGN KEY (conversation_id) REFERENCES conversations(id)
);

-- Nội dung trang chủ do Admin quản lý (giới thiệu, banner...).
CREATE TABLE IF NOT EXISTS site_contents (
  content_key VARCHAR(50) PRIMARY KEY,
  title       VARCHAR(200) NULL,
  body        TEXT NULL,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Đánh giá dịch vụ: khách đánh giá từng dịch vụ trong lịch hẹn đã hoàn thành (1–5 sao, kèm nhận xét).
-- Admin ẩn được nhận xét không phù hợp (HIDDEN): không hiện công khai, không tính vào điểm trung bình.
CREATE TABLE IF NOT EXISTS service_reviews (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  appointment_id INT NOT NULL,
  service_id     INT NOT NULL,
  user_id        INT NOT NULL,
  rating         TINYINT NOT NULL,
  comment        VARCHAR(1000) NULL,
  status         ENUM('VISIBLE','HIDDEN') NOT NULL DEFAULT 'VISIBLE',
  reply          VARCHAR(1000) NULL,   -- phản hồi công khai của phòng khám
  replied_by     INT NULL,
  replied_at     DATETIME NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_review_appt_service (appointment_id, service_id),
  INDEX idx_review_service (service_id, status),
  FOREIGN KEY (appointment_id) REFERENCES appointments(id),
  FOREIGN KEY (service_id) REFERENCES services(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Bài viết do Admin đăng: tin tức, kiến thức chăm sóc, thông báo (nghỉ lễ, đóng cửa...).
-- Hiện từ publish_at đến expire_at (NULL = không hết hạn). is_pinned = 1: hiện thêm thanh thông báo ở đầu mọi trang.
CREATE TABLE IF NOT EXISTS posts (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  title      VARCHAR(200) NOT NULL,
  summary    VARCHAR(300) NULL,
  content    TEXT NOT NULL,
  image_url  VARCHAR(500) NULL,
  is_pinned  TINYINT(1) NOT NULL DEFAULT 0,
  status     ENUM('DRAFT','PUBLISHED') NOT NULL DEFAULT 'PUBLISHED',
  publish_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expire_at  DATETIME NULL,
  created_by INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_post_publish (status, publish_at),
  FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Thông báo riêng cho từng tài khoản (chuông trên thanh menu). Khác với posts là bài viết chung cho mọi người.
-- type REVIEW_REQUEST: lịch hẹn đã hoàn thành, mời khách đánh giá dịch vụ.
CREATE TABLE IF NOT EXISTS notifications (
  id             BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id        INT NOT NULL,
  type           VARCHAR(30) NOT NULL,
  title          VARCHAR(200) NOT NULL,
  body           VARCHAR(500) NULL,
  link           VARCHAR(300) NULL,
  appointment_id INT NULL,
  is_read        TINYINT(1) NOT NULL DEFAULT 0,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notification_user (user_id, is_read, id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (appointment_id) REFERENCES appointments(id)
);
