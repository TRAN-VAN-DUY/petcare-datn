// Ghép mô tả đầy đủ của dịch vụ cho dữ liệu demo. Frontend chỉ hiển thị cột description (giữ xuống dòng),
// nên mô tả gồm đủ: giới thiệu, chi tiết, phù hợp khi, quy trình, lợi ích, chuẩn bị trước khi đến, chăm sóc sau dịch vụ.
import { SERVICE_CONTENT_PART1 } from './part1.js';
import { SERVICE_CONTENT_PART2 } from './part2.js';
import { SERVICE_CONTENT_PART3 } from './part3.js';

export const SERVICE_CONTENT = { ...SERVICE_CONTENT_PART1, ...SERVICE_CONTENT_PART2, ...SERVICE_CONTENT_PART3 };

const SPECIES_TEXT = { ALL: 'chó và mèo', Chó: 'chó', Mèo: 'mèo' };
const lines = (text) => (text || '').split('\n').map((l) => l.trim()).filter(Boolean);
const bullets = (items) => items.map((t) => `- ${t}`).join('\n');
const numbered = (items) => items.map((t, i) => `${i + 1}. ${t}`).join('\n');

// Mô tả hiển thị cho khách. Các phần không có dữ liệu thì bỏ qua.
export function composeDescription({ id, intro, steps, prep, aftercare, minutes, species }) {
  const c = SERVICE_CONTENT[id];
  if (!c) throw new Error(`Thiếu nội dung chi tiết cho dịch vụ #${id}`);
  const parts = [
    intro,
    c.detail,
    c.suitable?.length && `Phù hợp khi:\n${bullets(c.suitable)}`,
    lines(steps).length && `Quy trình thực hiện (khoảng ${minutes} phút):\n${numbered(lines(steps))}`,
    c.benefits?.length && `Lợi ích:\n${bullets(c.benefits)}`,
    lines(prep).length && `Chuẩn bị trước khi đến:\n${bullets(lines(prep))}`,
    lines(aftercare).length && `Chăm sóc sau dịch vụ:\n${bullets(lines(aftercare))}`,
    `Áp dụng cho ${SPECIES_TEXT[species] || SPECIES_TEXT.ALL}. Đặt lịch online để chọn bác sĩ và khung giờ phù hợp; kết quả và dặn dò được lưu trong hồ sơ khám của bé.`,
  ];
  return parts.filter(Boolean).join('\n\n');
}
