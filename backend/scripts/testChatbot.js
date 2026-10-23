// Hỏi thử chatbot Gemini: npm run chatbot:test "Giá tiêm phòng dại bao nhiêu?"
import { pool } from '../src/config/db.js';
import { ChatbotService } from '../src/services/chatbotService.js';
import { env } from '../src/config/env.js';

const question = process.argv.slice(2).join(' ') || 'Phòng khám có những dịch vụ tiêm phòng nào, giá bao nhiêu?';
if (!ChatbotService.isConfigured()) {
  console.error('Chưa điền GEMINI_API_KEY trong backend/.env');
  process.exit(1);
}
console.log(`Model: ${env.gemini.model}\nHỏi: ${question}\n`);
const started = Date.now();
try {
  const r = await ChatbotService.answer(question);
  console.log(`Trả lời (${Date.now() - started} ms):\n${r.answer}\n`);
  console.log(`found=${r.found} needHuman=${r.needHuman} intent=${r.intent} serviceIds=${JSON.stringify(r.serviceIds)}${r.reason ? ` reason=${r.reason}` : ''}`);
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
