// Gửi một email thử để kiểm tra cấu hình gửi mail (SMTP hoặc Brevo): npm run mail:test [địa-chỉ-nhận]
// Không truyền địa chỉ thì gửi về chính email người gửi.
import { env } from '../src/config/env.js';
import { MailService } from '../src/services/mailService.js';

const provider = MailService.provider();
if (!provider) {
  console.error('Chưa cấu hình gửi mail: điền SMTP_USER + SMTP_PASSWORD, hoặc BREVO_API_KEY + MAIL_FROM_EMAIL trong backend/.env');
  process.exit(1);
}
const to = process.argv[2] || env.mail.fromEmail || env.smtp.user;
try {
  await MailService.sendNow(to, 'Thử gửi email từ hệ thống Thú Cưng', `<p>Nếu bạn nhận được email này, cấu hình gửi mail (${provider}) đã đúng.</p>`);
  console.log(`Đã gửi tới ${to} qua ${provider}. Kiểm tra hộp thư, kể cả thư mục Spam.`);
} catch (err) {
  console.error('Gửi thất bại:', err.message);
  if (err.code === 'EAUTH') console.error('→ Sai SMTP_USER hoặc mật khẩu ứng dụng (mã 16 ký tự ở myaccount.google.com/apppasswords).');
  if (/Brevo 401/.test(err.message)) console.error('→ Sai BREVO_API_KEY.');
  if (/Brevo 400/.test(err.message)) console.error('→ Kiểm tra MAIL_FROM_EMAIL đã được xác minh trong Brevo > Senders chưa.');
  process.exitCode = 1;
}
