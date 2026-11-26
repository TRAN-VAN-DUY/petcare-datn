// Đọc cấu hình từ biến môi trường (.env được nạp bằng node --env-file).

// Giờ của phòng khám: mọi tính toán ngày giờ (giờ trống, giờ làm việc, tuần nghỉ) theo giờ Việt Nam,
// kể cả khi server đặt ở nước ngoài và chạy theo UTC (ví dụ Render). Đổi bằng CLINIC_TIMEZONE nếu cần.
process.env.TZ = process.env.CLINIC_TIMEZONE || 'Asia/Ho_Chi_Minh';
const num = (v, d) => (v === undefined || v === '' ? d : Number(v));

export const env = {
  port: num(process.env.PORT, 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  // Các frontend khác được gọi API (CORS), cách nhau bằng dấu phẩy. Ví dụ: http://localhost:3000,https://fe-khac.vercel.app
  corsOrigins: [process.env.FRONTEND_URL || 'http://localhost:5173', ...(process.env.CORS_ORIGINS || '').split(',')]
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean),

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: num(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'sangbx',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'thu_cung',
    // Múi giờ cho NOW()/CURRENT_TIMESTAMP trong MySQL (Aiven mặc định UTC)
    timeZone: process.env.DB_TIMEZONE || '+07:00',
  },

  googleClientId: process.env.GOOGLE_CLIENT_ID || '',

  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpirationDays: num(process.env.JWT_EXPIRATION_DAYS, 7),
  cookieSameSite: process.env.COOKIE_SAMESITE || 'Lax',
  cookieSecure: process.env.COOKIE_SECURE === 'true',

  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),

  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: num(process.env.SMTP_PORT, 465),
    user: process.env.SMTP_USER || '',
    password: process.env.SMTP_PASSWORD || '',
    fromName: process.env.MAIL_FROM_NAME || 'Phòng khám Thú Cưng',
  },

  mail: {
    provider: (process.env.MAIL_PROVIDER || '').trim().toLowerCase() || null,
    brevoApiKey: process.env.BREVO_API_KEY || '',
    // Email người gửi. Với Brevo phải là địa chỉ đã xác minh trong Brevo (Senders). Để trống thì dùng SMTP_USER.
    fromEmail: (process.env.MAIL_FROM_EMAIL || '').trim(),
  },

  upload: {
    // cloudinary | local. Để trống: có CLOUDINARY_URL thì dùng cloudinary.
    provider: (process.env.UPLOAD_PROVIDER || '').trim().toLowerCase() || null,
    // Dạng cloudinary://<api_key>:<api_secret>@<cloud_name> (thư viện cloudinary tự đọc biến này)
    cloudinaryUrl: process.env.CLOUDINARY_URL || '',
  },

  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
    // Bản lite: nhanh, ít bị quá tải, gọi công cụ ổn định (đo ngày 26/11/2026: 1,5–4 giây; các bản flash thường liên tục báo 503).
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    // Model dự phòng, thử lần lượt khi model chính quá tải (503), hết lượt (429) hoặc không dùng được (404).
    fallbackModels: (process.env.GEMINI_FALLBACK_MODELS ?? 'gemini-flash-lite-latest,gemini-3.6-flash,gemini-3.5-flash,gemini-3.8-flash')
      .split(',').map((s) => s.trim()).filter(Boolean),
    timeoutMs: num(process.env.GEMINI_TIMEOUT_MS, 20000),
  },

  // payos | sepay. Để trống: dùng nhà cung cấp nào đã có cấu hình.
  paymentProvider: (process.env.PAYMENT_PROVIDER || '').trim().toLowerCase() || null,

  sepay: {
    accountNumber: (process.env.SEPAY_ACCOUNT_NUMBER || '').trim(),
    bank: (process.env.SEPAY_BANK || 'MBBank').trim(),
    accountName: (process.env.SEPAY_ACCOUNT_NAME || '').trim(),
    webhookApiKey: process.env.SEPAY_WEBHOOK_API_KEY || '',
    apiToken: process.env.SEPAY_API_TOKEN || '',
    codePrefix: (process.env.PAYMENT_CODE_PREFIX || 'TC').trim(),
  },

  payos: {
    clientId: process.env.PAYOS_CLIENT_ID || '',
    apiKey: process.env.PAYOS_API_KEY || '',
    checksumKey: process.env.PAYOS_CHECKSUM_KEY || '',
  },

  chatStaffWaitMs: num(process.env.CHAT_STAFF_WAIT_MS, 180000),
  // Số phút sau giờ hẹn mà khách chưa check-in thì lịch hẹn tự hủy.
  autoCancelMinutes: num(process.env.AUTO_CANCEL_MINUTES, 15),
  clinicHotline: process.env.CLINIC_HOTLINE || '1900 0000',
  // Đặt lịch nhanh qua chat: khách không nói dịch vụ thì đặt dịch vụ này.
  chatDefaultService: process.env.CHAT_DEFAULT_SERVICE || 'Khám tổng quát',
};

if (!env.jwtSecret || env.jwtSecret.length < 32) {
  throw new Error('JWT_SECRET chưa được cấu hình hoặc ngắn hơn 32 ký tự (xem .env.example)');
}
