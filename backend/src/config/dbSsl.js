import fs from 'node:fs';

// Cấu hình SSL cho MySQL (Aiven và các dịch vụ đám mây bắt buộc kết nối mã hóa).
// DB_SSL=true bật SSL. Chứng chỉ CA lấy từ:
//   - DB_SSL_CA_FILE: đường dẫn file ca.pem (trên Render dùng Secret File: /etc/secrets/ca.pem), hoặc
//   - DB_SSL_CA: nội dung file ca.pem (có thể thay xuống dòng bằng \n).
// Dùng chung cho server và các script nên không phụ thuộc env.js.
export function dbSslOption() {
  if (process.env.DB_SSL !== 'true') return undefined;
  let ca = (process.env.DB_SSL_CA || '').replace(/\\n/g, '\n').trim();
  if (!ca && process.env.DB_SSL_CA_FILE) ca = fs.readFileSync(process.env.DB_SSL_CA_FILE, 'utf8');
  return ca ? { ca, rejectUnauthorized: true } : { rejectUnauthorized: true };
}
