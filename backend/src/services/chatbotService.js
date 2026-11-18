import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/env.js';
import { ServiceModel } from '../models/serviceModel.js';
import { PostModel } from '../models/postModel.js';

const ai = env.gemini.apiKey ? new GoogleGenAI({ apiKey: env.gemini.apiKey }) : null;

// Dấu hiệu cấp cứu: hiện hotline và chuyển nhân viên ngay, không chờ Gemini.
const EMERGENCY = /(khó thở|co giật|ngộ độc|chảy máu|bất tỉnh|ngất|nôn ra máu|sốc|tai nạn)/i;
export const isEmergency = (text) => EMERGENCY.test(text);

const normalize = (s) =>
  (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd');

// Bước truy xuất (R trong RAG): chọn các dịch vụ liên quan nhất tới câu hỏi từ MySQL.
async function retrieveServices(question) {
  const all = await ServiceModel.search({});
  const words = normalize(question).split(/\W+/).filter((w) => w.length >= 2);
  const scored = all.map((s) => {
    const text = normalize(`${s.name} ${s.category_name} ${s.description}`);
    return { s, score: words.reduce((n, w) => n + (text.includes(w) ? 1 : 0), 0) };
  });
  scored.sort((a, b) => b.score - a.score);
  // Danh mục nhỏ: luôn gửi kèm đủ dịch vụ để bot trả lời câu hỏi chung (ví dụ "có những dịch vụ gì").
  return scored.slice(0, 30).map((x) => x.s);
}

const SYSTEM_PROMPT = `Bạn là trợ lý tư vấn của phòng khám thú y. Trả lời bằng tiếng Việt, ngắn gọn, thân thiện.
Quy tắc bắt buộc:
- Chỉ dùng thông tin trong phần DỮ LIỆU HỆ THỐNG. Không bịa dịch vụ, giá hoặc thời lượng không có trong dữ liệu.
- Nếu dữ liệu không có thông tin để trả lời: found = false và nói không có thông tin, gợi ý gặp nhân viên tư vấn.
- needHuman = true khi câu hỏi cần tư vấn chuyên sâu: triệu chứng, bệnh, chẩn đoán, thuốc, liều dùng, chăm sóc sau điều trị,
  khiếu nại, hoàn tiền, đổi hoặc hủy lịch hẹn. Khi đó vẫn trả lời một câu ngắn rằng sẽ chuyển nhân viên.
- intent = "PERSONAL" khi người dùng hỏi về lịch hẹn, thú cưng, hồ sơ hoặc thanh toán của chính họ; ngược lại "GENERAL".
  Nếu chỉ hỏi để XEM thông tin của chính họ (ví dụ lịch hẹn sắp tới, đã thanh toán chưa) thì needHuman = false:
  hệ thống sẽ tự tra cứu, bạn không cần dữ liệu đó. Chỉ needHuman = true khi họ muốn đổi, hủy lịch hoặc khiếu nại.
- Khi khách hỏi phòng khám có mở cửa không, giờ làm việc, lịch nghỉ: xem phần Thông báo trước, có thông báo nghỉ hoặc
  đóng cửa trùng ngày khách hỏi thì trả lời theo thông báo đó.
- serviceIds: id các dịch vụ được nhắc tới trong câu trả lời (để hiện liên kết).`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    answer: { type: Type.STRING },
    found: { type: Type.BOOLEAN },
    needHuman: { type: Type.BOOLEAN },
    reason: { type: Type.STRING },
    intent: { type: Type.STRING, enum: ['GENERAL', 'PERSONAL'] },
    serviceIds: { type: Type.ARRAY, items: { type: Type.INTEGER } },
  },
  required: ['answer', 'found', 'needHuman', 'intent', 'serviceIds'],
};

const withTimeout = (promise, ms) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('GEMINI_TIMEOUT')), ms))]);

export const ChatbotService = {
  isConfigured: () => Boolean(ai),

  // history: [{ sender_type, content }] gần nhất. Ném lỗi khi Gemini lỗi hoặc quá thời gian chờ.
  async answer(question, history = []) {
    if (!ai) throw new Error('GEMINI_NOT_CONFIGURED');
    const [services, posts] = await Promise.all([retrieveServices(question), PostModel.listVisible({ limit: 5 })]);
    const data = services
      .map((s) => `- id ${s.id} | ${s.name} | ${s.category_name} | ${s.price}đ | ${s.duration_minutes} phút | ${s.description || ''}`)
      .join('\n');
    // Bài viết đang hiện (thông báo nghỉ lễ, đóng cửa...) được ưu tiên hơn giờ làm việc thường lệ.
    const notices = posts
      .map((a) => `- ${a.title} (đăng ${a.publish_at.slice(0, 16)}${a.expire_at ? `, hiệu lực đến ${a.expire_at.slice(0, 16)}` : ''}): ${a.content.slice(0, 400)}`)
      .join('\n');
    const clinic = `Hôm nay: ${new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}.
Giờ làm việc: thứ Hai đến thứ Bảy, 08:00–17:00, Chủ nhật nghỉ. Hotline: ${env.clinicHotline}.
Thông báo của phòng khám (ưu tiên hơn giờ làm việc thường lệ nếu có nghỉ, đóng cửa):
${notices || '- Không có'}`;
    const transcript = history
      .slice(-6)
      .map((m) => `${m.sender_type === 'USER' ? 'Khách' : 'Trợ lý'}: ${m.content}`)
      .join('\n');

    const request = () =>
      ai.models.generateContent({
        model: env.gemini.model,
        contents: `DỮ LIỆU HỆ THỐNG\n${clinic}\nDịch vụ:\n${data}\n\nHỘI THOẠI TRƯỚC\n${transcript}\n\nCÂU HỎI\n${question}`,
        config: { systemInstruction: SYSTEM_PROMPT, responseMimeType: 'application/json', responseSchema: RESPONSE_SCHEMA },
      });
    // Gemini quá tải (503) thường chỉ thoáng qua: thử lại một lần, tổng thời gian vẫn trong giới hạn chờ.
    const deadline = Date.now() + env.gemini.timeoutMs;
    const res = await withTimeout(request(), env.gemini.timeoutMs).catch(async (err) => {
      const overloaded = /\b503\b|UNAVAILABLE|overloaded|high demand/i.test(err.message);
      const remaining = deadline - Date.now();
      if (!overloaded || remaining < 2000) throw err;
      await new Promise((r) => setTimeout(r, 800));
      return withTimeout(request(), remaining - 800);
    });
    const out = JSON.parse(res.text);
    const validIds = new Set(services.map((s) => s.id));
    return { ...out, serviceIds: (out.serviceIds || []).filter((id) => validIds.has(id)) };
  },
};
