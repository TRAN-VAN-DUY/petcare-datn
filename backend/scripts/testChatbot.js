// Hỏi thử chatbot Gemini (function calling): npm run chatbot:test "Giá tiêm phòng dại bao nhiêu?"
// Hỏi với quyền một tài khoản: npm run chatbot:test -- --user=email@gmail.com "Lịch hẹn sắp tới của tôi"
import { pool } from '../src/config/db.js';
import { ChatbotService } from '../src/services/chatbotService.js';
import { UserModel } from '../src/models/userModel.js';
import { env } from '../src/config/env.js';

const args = process.argv.slice(2);
const email = args.find((a) => a.startsWith('--user='))?.slice(7);
const question = args.filter((a) => !a.startsWith('--')).join(' ') || 'Phòng khám có những dịch vụ tiêm phòng nào, giá bao nhiêu?';
if (!ChatbotService.isConfigured()) {
  console.error('Chưa điền GEMINI_API_KEY trong backend/.env');
  process.exit(1);
}
const user = email ? await UserModel.findByEmail(email) : null;
if (email && !user) {
  console.error(`Không có tài khoản ${email}`);
  process.exit(1);
}
console.log(`Model: ${env.gemini.model}\nVai trò: ${user ? `${user.role} (${user.email})` : 'khách vãng lai'}\nHỏi: ${question}\n`);
const started = Date.now();
try {
  const r = await ChatbotService.answer(question, [], {
    user,
    onToolCall: (name, a, res) => console.log(`→ gọi ${name}(${JSON.stringify(a)}) ${res.error ? `LỖI: ${res.error}` : 'OK'}`),
  });
  console.log(`\nKết quả (${Date.now() - started} ms), loại: ${r.type}`);
  if (r.type === 'answer') console.log(r.text, r.serviceIds.length ? `\nserviceIds=${JSON.stringify(r.serviceIds)}` : '');
  else console.log(JSON.stringify(r, null, 2));
} catch (err) {
  console.error('Lỗi:', err.message);
  if (/API key not valid|API_KEY_INVALID/i.test(err.message)) console.error('→ Key sai, kiểm tra lại GEMINI_API_KEY.');
  if (/429|RESOURCE_EXHAUSTED/.test(err.message)) console.error('→ Hết hạn mức miễn phí, chờ một lúc rồi thử lại.');
  if (/not found|404/i.test(err.message)) console.error('→ Tên model không đúng, xem tên model Google gợi ý trong thông báo lỗi và sửa GEMINI_MODEL.');
  if (err.message === 'GEMINI_TIMEOUT') console.error(`→ Gemini trả lời quá ${env.gemini.timeoutMs} ms.`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
