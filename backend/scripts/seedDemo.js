// Tạo dữ liệu demo sinh động: npm run db:seed-demo
// Quy mô: 10 bác sĩ, 5 y tá, 600 khách, ~950 thú cưng, ~11.000 lịch hẹn trong 12 tháng, hơn 10.000 đánh giá. Ghi theo lô nên chạy nhanh cả với Aiven.
// CẢNH BÁO: xóa toàn bộ dữ liệu hiện có rồi tạo lại. Chỉ giữ các tài khoản thật (không phải @example.com). Chỉ dùng cho môi trường chạy thử.
// Email dùng tên miền example.com (dành riêng cho ví dụ) nên email hệ thống gửi đi không tới người thật.
process.env.TZ = process.env.CLINIC_TIMEZONE || 'Asia/Ho_Chi_Minh';
import mysql from 'mysql2/promise';
import { dbSslOption } from '../src/config/dbSsl.js';
import {
  IMG, AVATAR, PORTRAIT, CATEGORIES as BASE_CATEGORIES, SERVICES as BASE_SERVICES, DOCTORS as BASE_DOCTORS, NURSES, CUSTOMERS, PETS,
  NOTES as BASE_NOTES, LEAVES, POSTS, HO, DEM_NAM, DEM_NU, TEN_NAM, TEN_NU, STREETS, DISTRICTS, BUILDINGS, PET_NAMES, BREEDS, PET_NOTES,
  REVIEW_PARTS as BASE_REVIEW_PARTS,
} from './demoData.js';
import {
  MORE_CATEGORIES, MORE_SERVICES, MORE_NOTES, MORE_REVIEW_DETAIL, MORE_DOCTOR_SERVICES, FEMALE_ADULT_SERVICES, MALE_CAT_SERVICES,
} from './demoServicesMore.js';
import { AFTERCARE_BY_CATEGORY, AFTERCARE_BY_SERVICE, REPLIES } from './demoServiceDetails.js';
import { composeDescription } from './serviceContent/index.js';
import { REWRITTEN_POSTS } from './posts/rewritten.js';
import { NEW_POSTS } from './posts/newPosts.js';
import { galleryFor } from './demoGallery.js';

// Gộp dịch vụ cơ bản và dịch vụ mở rộng.
const CATEGORIES = [...BASE_CATEGORIES, ...MORE_CATEGORIES];
const SERVICES = [...BASE_SERVICES, ...MORE_SERVICES];
const NOTES = { ...BASE_NOTES, ...MORE_NOTES };
const REVIEW_PARTS = { ...BASE_REVIEW_PARTS, detail: { ...BASE_REVIEW_PARTS.detail, ...MORE_REVIEW_DETAIL } };
const DOCTORS = BASE_DOCTORS.map((d) => {
  const copy = [...d];
  copy[6] = [...new Set([...d[6], ...(MORE_DOCTOR_SERVICES[d[1]] || [])])];
  return copy;
});

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'sangbx',
  password: process.env.DB_PASSWORD || '',
  ssl: dbSslOption(),
  database: process.env.DB_NAME || 'thu_cung',
  dateStrings: true,
});
const q = async (sql, params) => (await conn.query(sql, params))[0];
await conn.query(`SET time_zone = '${process.env.DB_TIMEZONE || '+07:00'}'`);

// ---------- Tiện ích ----------
let seed = 20261001;
const rand = () => {
  // mulberry32: cùng seed thì cùng dữ liệu mỗi lần chạy
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const chance = (p) => rand() < p;
const between = (a, b) => a + Math.floor(rand() * (b - a + 1));

const pad = (n) => String(n).padStart(2, '0');
const dateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dt = (date, min) => `${date} ${pad(Math.floor(min / 60))}:${pad(min % 60)}:00`;
const addDays = (date, n) => {
  const [y, m, d] = date.split('-').map(Number);
  return dateStr(new Date(y, m - 1, d + n));
};
const weekday = (date) => {
  const [y, m, d] = date.split('-').map(Number);
  const js = new Date(y, m - 1, d).getDay();
  return js === 0 ? 7 : js;
};
const mondayOf = (date) => addDays(date, -(weekday(date) - 1));
const nowDt = () => {
  const n = new Date();
  return dt(dateStr(n), n.getHours() * 60 + n.getMinutes());
};
const minusMinutes = (min) => {
  const n = new Date(Date.now() - min * 60000);
  return dt(dateStr(n), n.getHours() * 60 + n.getMinutes());
};

const TODAY = dateStr(new Date());
const NOW_MIN = new Date().getHours() * 60 + new Date().getMinutes();
const HISTORY_DAYS = 365; // lịch hẹn trong 12 tháng qua
const FUTURE_DAYS = 21; // và 3 tuần tới
const EXTRA_CUSTOMERS = 580; // khách sinh thêm (cùng 20 khách viết tay = 600)

const HEALTH = ['Tốt', 'Khỏe, ăn uống bình thường', 'Hơi mệt, cần theo dõi', 'Ổn định', 'Đang hồi phục', 'Tốt, lông da đẹp'];
const CANCEL_REASONS = ['Khách bận việc đột xuất, xin hẹn lại', 'Thú cưng đã khỏe, khách hủy lịch', 'Khách gọi điện đổi sang ngày khác', 'Bác sĩ có ca phẫu thuật khẩn cấp', 'Trời mưa to, khách xin dời lịch'];
const CUSTOMER_NOTES = ['Bé hơi sợ người lạ, mong bác sĩ nhẹ nhàng', 'Mình sẽ đến sớm 10 phút', 'Nhờ bác sĩ xem giúp vết đỏ ở tai', 'Bé đã nhịn ăn từ tối hôm trước',
  'Bé say xe, có thể đến muộn vài phút', 'Bé hay cắn khi cắt móng', 'Nhờ bác sĩ kiểm tra thêm răng'];
const LEAVE_REASONS = ['Việc gia đình', 'Đi khám sức khỏe định kỳ', 'Tham dự hội thảo thú y', 'Đưa con đi tiêm chủng', 'Tập huấn chuyên môn', 'Về quê có việc', 'Ốm, nghỉ theo chỉ định bác sĩ', 'Làm thủ tục hành chính'];
const LEAVE_NOTES = [null, null, 'Có thể nghe điện thoại khi cần gấp', 'Đã nhờ bác sĩ khác xem giúp ca tái khám', 'Liên hệ qua Zalo nếu có ca khẩn', 'Ca tiêm phòng chuyển sang buổi chiều'];
const REJECT_REASONS = ['Buổi này đã kín lịch hẹn, vui lòng chọn ngày khác', 'Trùng lịch nghỉ của bác sĩ khác cùng chuyên khoa', 'Cuối tuần đông khách, chưa sắp xếp được người thay'];
const SPAM = ['Shop bán phụ kiện thú cưng giá rẻ, inbox zalo 09xx để được giảm giá!!!', 'Click link nhận voucher 500k: bit.ly/xxxx', 'Bán chó cảnh thuần chủng giá tốt, liên hệ 09xx'];
// Dịch vụ chỉ hợp với một giới tính và thú cưng chưa triệt sản
const NEUTER = { 26: ['Mèo', 'FEMALE'], 27: ['Mèo', 'MALE'], 28: ['Chó', 'FEMALE'], 29: ['Chó', 'MALE'] };
const FEMALE_ADULT = new Set([25, ...FEMALE_ADULT_SERVICES]);
const MALE_CAT = new Set(MALE_CAT_SERVICES);

// Ghi theo lô (1.000 dòng mỗi câu lệnh) để chạy nhanh với database ở xa (Aiven).
async function bulk(table, cols, rows, size = 1000) {
  for (let i = 0; i < rows.length; i += size) {
    await conn.query(`INSERT INTO ${table} (${cols.join(', ')}) VALUES ?`, [rows.slice(i, i + size)]);
  }
}
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z]+/g, '');
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// ---------- Bắt đầu ----------
// Giữ lại các tài khoản thật (không phải @example.com) và vai trò của họ; xóa toàn bộ dữ liệu còn lại.
await conn.query('SET FOREIGN_KEY_CHECKS = 0');
for (const t of [
  'notifications', 'service_reviews', 'posts',
  'messages', 'conversations', 'payments', 'medical_records', 'appointment_services', 'appointments', 'doctor_leaves',
  'doctor_schedules', 'favorites', 'pets', 'session_tokens', 'service_images', 'services', 'service_categories',
]) {
  await conn.query(`TRUNCATE TABLE ${t}`);
}
await conn.query("DELETE FROM users WHERE email LIKE '%@example.com'");
await conn.query('SET FOREIGN_KEY_CHECKS = 1');
const keptUsers = (await q('SELECT COUNT(*) AS n FROM users'))[0].n;
await conn.beginTransaction();

const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
if (adminEmail) await q("INSERT IGNORE INTO users (email, full_name, role) VALUES (?, 'Quản trị viên', 'ADMIN')", [adminEmail]);
const admin = adminEmail ? (await q('SELECT id FROM users WHERE email = ?', [adminEmail]))[0] : null;

await bulk('service_categories', ['id', 'name'], CATEGORIES.map((name, i) => [i + 1, name]));
const serviceById = new Map();
await bulk('services', ['id', 'category_id', 'name', 'description', 'process_steps', 'preparation_notes', 'aftercare_notes', 'target_species', 'price',
  'duration_minutes', 'image_url', 'is_featured'],
  SERVICES.map(([id, cat, name, desc, steps, prep, price, duration, img, featured, species]) => {
    serviceById.set(id, { id, cat, name, price, duration, species });
    const aftercare = AFTERCARE_BY_SERVICE[id] || AFTERCARE_BY_CATEGORY[cat] || null;
    const description = composeDescription({ id, intro: desc, steps, prep, aftercare, minutes: duration, species });
    return [id, cat + 1, name, description, steps, prep, aftercare, species, price, duration, img ? IMG(img) : null, featured];
  }));
// Ảnh phụ: mỗi dịch vụ 2–3 ảnh, cùng ảnh chính là 3–4 ảnh ở trang chi tiết.
await bulk('service_images', ['service_id', 'image_url', 'sort_order'],
  SERVICES.flatMap(([id, cat, , , , , , , img, , species]) => galleryFor(id, cat, species, img).map((photo, i) => [id, IMG(photo), i])));

// ---------- Nhân sự ----------
const idsByEmail = async (emails) => new Map((await q('SELECT id, email FROM users WHERE email IN (?)', [emails])).map((r) => [r.email, r.id]));
await bulk('users', ['email', 'full_name', 'phone', 'role', 'experience_years', 'achievements', 'avatar_url', 'created_at'],
  DOCTORS.map(([name, email, phone, exp, ach, photo]) => [email, name, phone, 'DOCTOR', exp, ach, PORTRAIT(photo), dt(addDays(TODAY, -between(420, 900)), 540)]));
await bulk('users', ['email', 'full_name', 'phone', 'role', 'avatar_url', 'created_at'],
  NURSES.map(([name, email, phone, photo]) => [email, name, phone, 'NURSE', PORTRAIT(photo), dt(addDays(TODAY, -between(380, 800)), 540)]));
const staffIds = await idsByEmail([...DOCTORS.map((d) => d[1]), ...NURSES.map((n) => n[1])]);
const doctors = DOCTORS.map(([name, email, , , , , services, work, quality]) => ({
  id: staffIds.get(email), name, services, quality, work: work.map(([w, s, e]) => ({ w, s, e })),
}));
const nurses = NURSES.map(([name, email]) => ({ id: staffIds.get(email), name }));
await bulk('doctor_schedules', ['doctor_id', 'weekday', 'start_time', 'end_time'],
  doctors.flatMap((d) => d.work.map((x) => [d.id, x.w, `${pad(x.s / 60)}:00`, `${pad(x.e / 60)}:00`])));

// ---------- Khách hàng ----------
const usedEmails = new Set(CUSTOMERS.map((c) => c[1]));
const usedPhones = new Set(CUSTOMERS.map((c) => c[2]));
const customerRows = CUSTOMERS.map(([name, email, phone, address, av]) => ({
  name, email, phone, address, avatar: AVATAR(av), created: dt(addDays(TODAY, -between(380, 520)), between(300, 359)),
}));
for (let i = 0; i < EXTRA_CUSTOMERS; i++) {
  const female = chance(0.55);
  const ten = pick(female ? TEN_NU : TEN_NAM);
  const name = `${pick(HO)} ${pick(female ? DEM_NU : DEM_NAM)} ${ten}`;
  let email = `${slug(ten)}.${slug(name.split(' ')[0])}${between(1, 999)}@example.com`;
  while (usedEmails.has(email)) email = email.replace('@', `${between(0, 9)}@`);
  usedEmails.add(email);
  let phone;
  do phone = `0${pick(['9', '8', '3', '7'])}${between(10000000, 99999999)}`; while (usedPhones.has(phone));
  usedPhones.add(phone);
  const address = chance(0.35)
    ? `${pick(BUILDINGS)}, tòa ${pick(['A', 'B', 'C', 'R', 'S'])}${between(1, 12)}, ${pick(DISTRICTS)}, Hà Nội`
    : `${between(1, 300)} ${pick(STREETS)}, ${pick(DISTRICTS)}, Hà Nội`;
  // Khách cũ (đã dùng dịch vụ từ trước 12 tháng) và khách mới đăng ký dần trong năm
  // Giờ tạo 05:00–05:59 để trong cùng một ngày luôn trước hồ sơ thú cưng và lịch hẹn
  const created = dt(addDays(TODAY, chance(0.6) ? -between(370, 730) : -between(10, 365)), between(300, 359));
  const avatar = chance(0.75) ? `https://randomuser.me/api/portraits/${female ? 'women' : 'men'}/${between(0, 99)}.jpg` : null;
  customerRows.push({ name, email, phone, address, avatar, created });
}
await bulk('users', ['email', 'full_name', 'phone', 'address', 'role', 'avatar_url', 'created_at'],
  customerRows.map((c) => [c.email, c.name, c.phone, c.address, 'CUSTOMER', c.avatar, c.created]));
const custIds = await idsByEmail(customerRows.map((c) => c.email));
const customers = customerRows.map((c) => ({ ...c, id: custIds.get(c.email) }));

// ---------- Thú cưng ----------
const pets = [];
const addPet = (owner, name, species, gender, breed, birth, weight, marks, neutered, img, note) => {
  // Hồ sơ tạo sau khi chủ có tài khoản và sau khi bé đủ 8 tuần tuổi
  const from = [owner.created.slice(0, 10), addDays(birth, 56)].sort()[1];
  pets.push({ id: pets.length + 1, owner, name, species, gender, breed, birth, weight, marks, neutered, img, note, from, visits: 0 });
};
for (const [owner, name, species, gender, breed, birth, weight, marks, neutered, img, note] of PETS) {
  addPet(customers[owner], name, species, gender, breed, birth, weight, marks, neutered, img, note);
}
for (const owner of customers.slice(CUSTOMERS.length)) {
  const n = chance(0.55) ? 1 : chance(0.78) ? 2 : 3;
  const names = new Set();
  for (let k = 0; k < n; k++) {
    const [species, breed, imgs, wLo, wHi, marksList] = pick(chance(0.6) ? BREEDS.filter((b) => b[0] === 'Chó') : BREEDS.filter((b) => b[0] === 'Mèo'));
    let name = pick(PET_NAMES);
    while (names.has(name)) name = pick(PET_NAMES);
    names.add(name);
    const ageDays = chance(0.12) ? between(90, 360) : between(365, 365 * 12);
    const birth = addDays(TODAY, -ageDays);
    const grown = Math.round((wLo + rand() * (wHi - wLo)) * 10) / 10;
    const weight = ageDays < 365 ? Math.round(grown * (0.4 + 0.5 * (ageDays / 365)) * 10) / 10 : grown;
    addPet(owner, name, species, chance(0.5) ? 'MALE' : 'FEMALE', breed, birth, weight, pick(marksList), ageDays > 365 && chance(0.6) ? 1 : 0, pick(imgs), pick(PET_NOTES));
  }
}
await bulk('pets', ['id', 'owner_id', 'name', 'species', 'gender', 'breed', 'birth_date', 'weight_kg', 'identifying_marks', 'is_neutered', 'avatar_url', 'note', 'created_at'],
  pets.map((p) => [p.id, p.owner.id, p.name, p.species, p.gender, p.breed, p.birth, p.weight, p.marks, p.neutered, p.img ? IMG(p.img, 600) : null, p.note,
    dt(p.from, between(360, 450))])); // 06:00–07:30, trước giờ mở cửa: lịch khám trong ngày luôn sau giờ tạo hồ sơ

// ---------- Lịch nghỉ ----------
// Các tuần gần đây theo LEAVES (viết tay); các tuần còn lại sinh ngẫu nhiên khoảng một buổi mỗi 4–5 tuần cho mỗi bác sĩ.
const thisMonday = mondayOf(TODAY);
const leaveRows = [];
const approvedLeaves = new Set(); // bác sĩ|ngày|buổi
const addLeave = (doctor, date, session, reason, note, status, rejectReason, adminNote) => {
  const created = dt(addDays(date, -between(8, 20)), between(480, 1000));
  const reviewed = status === 'PENDING' ? null : dt(addDays(created.slice(0, 10), between(0, 2)), between(480, 1000));
  leaveRows.push([doctor.id, date, session, reason, note, status, rejectReason, adminNote, status === 'PENDING' ? null : admin?.id || null, created, reviewed]);
  if (status === 'APPROVED') approvedLeaves.add(`${doctor.id}|${date}|${session}`);
};
for (const [di, week, wd, session, reason, note, status, rejectReason, adminNote] of LEAVES) {
  addLeave(doctors[di], addDays(thisMonday, week * 7 + wd - 1), session, reason, note, status, rejectReason, adminNote);
}
for (const d of doctors) {
  for (let week = -52; week <= 3; week++) {
    if (week >= -3 && week <= 2) continue; // đã có LEAVES
    const extra = chance(0.07); // thỉnh thoảng nghỉ 2 buổi trong tuần (Admin thấy cảnh báo)
    const n = chance(0.22) ? (extra ? 2 : 1) : 0;
    const days = d.work.slice().sort(() => rand() - 0.5).slice(0, n);
    for (const work of days) {
      const date = addDays(thisMonday, week * 7 + work.w - 1);
      const session = work.e <= 720 ? 'MORNING' : work.s >= 720 ? 'AFTERNOON' : pick(['MORNING', 'AFTERNOON']);
      const status = week >= 1 ? (chance(0.6) ? 'PENDING' : 'APPROVED') : n === 2 ? pick(['APPROVED', 'REJECTED']) : chance(0.87) ? 'APPROVED' : 'REJECTED';
      addLeave(d, date, session, pick(LEAVE_REASONS), pick(LEAVE_NOTES), status, status === 'REJECTED' ? pick(REJECT_REASONS) : null,
        status !== 'PENDING' && chance(0.3) ? pick(['Đã báo y tá sắp xếp lại lịch', 'Đã nhờ bác sĩ khác nhận ca', 'Lần sau báo sớm hơn giúp nhé']) : null);
    }
  }
}
await bulk('doctor_leaves', ['doctor_id', 'leave_date', 'session', 'reason', 'note', 'status', 'reject_reason', 'admin_note', 'reviewed_by', 'created_at', 'reviewed_at'], leaveRows);
const onLeave = (doctorId, date, s, e) =>
  (s < 720 && approvedLeaves.has(`${doctorId}|${date}|MORNING`)) || (e > 720 && approvedLeaves.has(`${doctorId}|${date}|AFTERNOON`));

// ---------- Lịch hẹn ----------
const fitsPet = (svc, pet) => {
  if (svc.species !== 'ALL' && svc.species !== pet.species) return false;
  const n = NEUTER[svc.id];
  if (n) return !pet.neutered && n[0] === pet.species && n[1] === pet.gender;
  if (MALE_CAT.has(svc.id)) return pet.species === 'Mèo' && pet.gender === 'MALE';
  if (FEMALE_ADULT.has(svc.id)) return !pet.neutered && pet.gender === 'FEMALE' && daysBetween(pet.birth, TODAY) > 365;
  return true;
};
function chooseServices(doctor, pet, maxMinutes) {
  const ok = doctor.services.map((id) => serviceById.get(id)).filter((s) => fitsPet(s, pet) && s.duration <= maxMinutes);
  if (!ok.length) return null;
  const first = pick(ok);
  const chosen = [first];
  if (first.duration <= 30 && chance(0.4)) {
    const extra = pick(ok.filter((s) => s.id !== first.id && s.duration <= 30));
    if (extra) chosen.push(extra);
  }
  return chosen;
}
// Thú cưng ít được khám nhất trong vài ứng viên đã có hồ sơ vào ngày đó: dữ liệu đều giữa các khách.
const pickPet = (date) => {
  const c = [];
  for (let i = 0; i < 6; i++) {
    const p = pick(pets);
    if (p.from <= date) c.push(p);
  }
  return c.sort((a, b) => a.visits - b.visits)[0];
};

// Điểm đánh giá theo chất lượng bác sĩ (0–1): bác sĩ giỏi nhiều 5 sao hơn.
const sampleRating = (quality) => {
  const p5 = 0.45 + 0.3 * quality;
  const x = rand();
  if (x < p5) return 5;
  const rest = (x - p5) / (1 - p5);
  return rest < 0.72 ? 4 : rest < 0.9 ? 3 : rest < 0.97 ? 2 : 1;
};
// Nhận xét ghép từ nhiều phần để 10.000+ đánh giá không trùng nhau.
function makeComment(rating, svc, petName) {
  const R = REVIEW_PARTS;
  if ((rating === 5 && chance(0.28)) || (rating === 4 && chance(0.2))) return null;
  const detail = pick(R.detail[svc.cat] || R.detail[0]);
  const intro = chance(0.3) ? `Đưa bé ${petName} đi ${svc.name.toLowerCase()}, ` : '';
  if (rating >= 5) {
    return [`${pick(R.open5)}! ${cap(intro + detail)}.`, chance(0.55) ? `${cap(pick(R.extra))}.` : '', pick(R.close)].filter(Boolean).join(' ');
  }
  if (rating === 4) return [`${pick(R.open4)}, ${intro}${detail}, ${pick(R.minus)}.`, chance(0.4) ? pick(R.close) : ''].filter(Boolean).join(' ');
  if (rating === 3) return `${pick(R.open3)}. ${cap(detail)} nhưng ${pick(R.minus)}.`;
  return [pick(R.low), chance(0.5) ? pick(R.low) : ''].filter((v, i, a) => v && a.indexOf(v) === i).join(' ');
}

const busy = new Map(); // khóa (bác sĩ hoặc thú cưng)|ngày -> [[s,e]]
const isBusy = (key, date, s, e) => (busy.get(`${key}|${date}`) || []).some(([a, b]) => s < b && a < e);
const markBusy = (key, date, s, e) => {
  const k = `${key}|${date}`;
  busy.set(k, [...(busy.get(k) || []), [s, e]]);
};

const apptRows = [];
const apptServiceRows = [];
const recordRows = [];
const paymentRows = [];
const reviewRows = [];
const reviewMeta = []; // cùng vị trí với reviewRows: tên khách, thú cưng, bác sĩ để viết phản hồi
const notificationRows = [];
let orderSeq = 100000000;
const stats = { COMPLETED: 0, CANCELLED: 0, BOOKED: 0, CHECKED_IN: 0, IN_PROGRESS: 0 };

for (let offset = -HISTORY_DAYS; offset <= FUTURE_DAYS; offset++) {
  const date = addDays(TODAY, offset);
  const wd = weekday(date);
  if (wd === 7) continue;
  for (const doctor of doctors) {
    const work = doctor.work.find((s) => s.w === wd);
    if (!work) continue;
    const hours = (work.e - work.s) / 60;
    // Ngày làm đủ 8 tiếng: 3–5 ca trong quá khứ, tương lai càng xa càng ít lịch
    const base = offset < 0 ? between(3, 5) : offset === 0 ? between(2, 4) : offset <= 7 ? between(1, 4) : between(0, 2);
    const count = Math.round((base * hours) / 8 + rand() * 0.6);
    for (let n = 0; n < count; n++) {
      const pet = pickPet(date);
      if (!pet) continue;
      const services = chooseServices(doctor, pet, work.e - work.s);
      if (!services) continue;
      const duration = services.reduce((t, s) => t + s.duration, 0);
      let start = null;
      for (let tries = 0; tries < 15 && start === null; tries++) {
        const s = work.s + 30 * between(0, Math.floor((work.e - work.s - duration) / 30));
        // Không trùng lịch bác sĩ, không trùng lịch của chính thú cưng, không rơi vào buổi nghỉ
        if (s + duration <= work.e && !isBusy(`d${doctor.id}`, date, s, s + duration) && !isBusy(`p${pet.id}`, date, s, s + duration)
          && !onLeave(doctor.id, date, s, s + duration)) start = s;
      }
      if (start === null) continue;
      const end = start + duration;
      markBusy(`d${doctor.id}`, date, start, end);
      markBusy(`p${pet.id}`, date, start, end);

      let status;
      if (offset < 0) status = chance(0.06) ? 'CANCELLED' : 'COMPLETED';
      else if (offset === 0) status = end <= NOW_MIN ? 'COMPLETED' : start <= NOW_MIN ? 'IN_PROGRESS' : start - NOW_MIN <= 30 ? 'CHECKED_IN' : 'BOOKED';
      else status = chance(0.05) ? 'CANCELLED' : 'BOOKED';
      if (status !== 'CANCELLED') pet.visits++;

      const id = apptRows.length + 1;
      const method = chance(0.55) ? 'ONLINE' : 'COUNTER';
      const paid = status === 'COMPLETED' || (method === 'ONLINE' && status !== 'CANCELLED' && chance(0.8)) || (method === 'COUNTER' && status === 'IN_PROGRESS' && chance(0.3));
      const total = services.reduce((t, s) => t + s.price, 0);
      let created = dt(addDays(date, -between(1, 10)), between(420, 1290));
      if (created > nowDt()) created = minusMinutes(between(60, 600));
      if (created < `${pet.from} 07:45:00`) created = `${pet.from} 07:45:00`; // sau khi tạo hồ sơ thú cưng, trước giờ khám
      apptRows.push([id, pet.owner.id, pet.id, doctor.id, dt(date, start), dt(date, end), duration, total, status, method, paid ? 'PAID' : 'UNPAID',
        status === 'CANCELLED' ? pick(CANCEL_REASONS) : null, chance(0.15) ? pick(CUSTOMER_NOTES) : null, created]);
      stats[status]++;

      const doneCount = status === 'COMPLETED' ? services.length : status === 'IN_PROGRESS' ? Math.max(0, services.length - 1) : 0;
      services.forEach((s, i) => apptServiceRows.push([id, s.id, s.name, s.price, s.duration, i < doneCount ? 1 : 0, i < doneCount ? dt(date, Math.min(end, start + 15 * (i + 1))) : null]));

      if (status === 'COMPLETED' || status === 'IN_PROGRESS') {
        const notes = services.map((s) => pick(NOTES[s.id] || ['Đã thực hiện dịch vụ, thú cưng hợp tác tốt.'])).join(' ');
        const weight = Math.round((pet.weight + (rand() - 0.5) * pet.weight * 0.06) * 10) / 10;
        recordRows.push([id, pet.id, doctor.id, notes, pick(HEALTH), weight, dt(date, end)]);
      }
      if (paid) {
        const paidAt = method === 'ONLINE' ? dt(created.slice(0, 10), Math.min(1380, Number(created.slice(11, 13)) * 60 + Number(created.slice(14, 16)) + 3)) : dt(date, end);
        paymentRows.push([id, orderSeq++, total, method, 'PAID', method === 'ONLINE' ? `FT${date.replaceAll('-', '').slice(2)}${between(100000, 999999)}` : null,
          method === 'COUNTER' ? pick(nurses).id : null, paidAt, paidAt]);
      }
      if (status === 'COMPLETED') {
        // Khoảng 85% lịch hẹn đã khám được chính chủ đánh giá từng dịch vụ, trong vòng 3 ngày.
        const reviewed = chance(0.85);
        if (reviewed) {
          let at = dt(addDays(date, between(0, 3)), Math.min(1380, end + between(30, 600)));
          if (at > nowDt()) at = nowDt();
          for (const s of services) {
            const rating = sampleRating(doctor.quality);
            reviewRows.push([id, s.id, pet.owner.id, rating, makeComment(rating, s, pet.name), 'VISIBLE', at, at]);
            reviewMeta.push({ customer: pet.owner.name, pet: pet.name, doctor: doctor.name });
          }
        }
        // Chuông: lịch hẹn hoàn thành trong 14 ngày gần đây có thông báo mời đánh giá (đã đánh giá thì đã đọc).
        if (offset >= -14) {
          notificationRows.push([pet.owner.id, 'REVIEW_REQUEST', `Lịch hẹn #${id} đã hoàn tất. Mời bạn đánh giá dịch vụ`,
            `${services.map((s) => s.name).join(', ')} cho bé ${pet.name}. Bạn thấy dịch vụ thế nào?`, `/lich-hen/${id}#danh-gia`, id, reviewed ? 1 : 0, dt(date, end)]);
        }
      }
    }
  }
}
// Vài nhận xét quảng cáo, spam đã bị Admin ẩn
for (let i = 0; i < 12; i++) {
  const r = pick(reviewRows);
  r[4] = pick(SPAM);
  r[5] = 'HIDDEN';
}

// Phòng khám phản hồi: gần như mọi đánh giá 1–3 sao, một phần đánh giá 4–5 sao có nhận xét. Phản hồi trong vòng 1–20 giờ.
// Chạy sau vòng lặp lịch hẹn nên không làm đổi các dữ liệu ngẫu nhiên phía trên.
const firstName = (name) => name.trim().split(/\s+/).at(-1);
const doctorTitle = (name) => `BS. ${name.replace(/^(BS\.|Bác sĩ)\s*/i, '')}`;
let replyCount = 0;
reviewRows.forEach((r, i) => {
  const [, , , rating, comment, status, at] = r;
  const p = rating <= 3 ? 0.92 : comment ? (rating === 4 ? 0.45 : 0.3) : 0;
  if (status !== 'VISIBLE' || !chance(p)) {
    r.push(null, null, null);
    return;
  }
  const m = reviewMeta[i];
  const text = pick(REPLIES[rating <= 2 ? 'low' : rating])
    .replaceAll('{name}', firstName(m.customer)).replaceAll('{pet}', m.pet).replaceAll('{doctor}', doctorTitle(m.doctor));
  const [d, time] = at.split(' ');
  const [hh, mm] = time.split(':').map(Number);
  const total = hh * 60 + mm + between(60, 1200);
  let repliedAt = dt(addDays(d, Math.floor(total / 1440)), total % 1440);
  if (repliedAt > nowDt()) repliedAt = nowDt();
  if (repliedAt < at) repliedAt = at;
  r.push(text, admin?.id || null, repliedAt);
  replyCount++;
});

await bulk('appointments', ['id', 'user_id', 'pet_id', 'doctor_id', 'start_at', 'end_at', 'total_duration', 'total_amount', 'status', 'payment_method',
  'payment_status', 'cancel_reason', 'note', 'created_at'], apptRows);
await bulk('appointment_services', ['appointment_id', 'service_id', 'service_name', 'price', 'duration_minutes', 'is_done', 'done_at'], apptServiceRows);
await bulk('medical_records', ['appointment_id', 'pet_id', 'doctor_id', 'notes', 'health_status', 'weight_kg', 'created_at'], recordRows);
await bulk('payments', ['appointment_id', 'order_code', 'amount', 'method', 'status', 'reference', 'confirmed_by', 'paid_at', 'created_at'], paymentRows);
await bulk('service_reviews', ['appointment_id', 'service_id', 'user_id', 'rating', 'comment', 'status', 'created_at', 'updated_at', 'reply', 'replied_by',
  'replied_at'], reviewRows);
await bulk('notifications', ['user_id', 'type', 'title', 'body', 'link', 'appointment_id', 'is_read', 'created_at'], notificationRows);

// ---------- Dịch vụ đã chọn ----------
const favRows = new Set();
for (const c of customers.slice(0, 300)) {
  for (const id of [pick([1, 34, 14, 10]), pick([3, 11, 13, 35, 36, 17]), ...(chance(0.5) ? [pick([23, 32, 38])] : [])]) favRows.add(`${c.id}|${id}`);
}
await bulk('favorites', ['user_id', 'service_id'], [...favRows].map((k) => k.split('|').map(Number)));

// ---------- Hội thoại chat ----------
async function conversation({ userId = null, guest = null, status, staff = null, reason = null, minutesAgo, messages }) {
  const start = minusMinutes(minutesAgo);
  const r = await q(
    `INSERT INTO conversations (user_id, guest_key, guest_name, guest_phone, status, assigned_staff_id, handover_reason, waiting_since, created_at, closed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [userId, guest ? guest.key : null, guest?.name || null, guest?.phone || null, status, staff?.id || null, reason,
      reason ? minusMinutes(minutesAgo - 3) : null, start, status === 'CLOSED' ? minusMinutes(Math.max(0, minutesAgo - 40)) : null],
  );
  let t = minutesAgo;
  for (const [type, content, meta] of messages) {
    t -= 1;
    await q('INSERT INTO messages (conversation_id, sender_type, sender_id, content, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
      r.insertId, type, type === 'STAFF' ? staff.id : type === 'USER' ? userId : null, content, meta ? JSON.stringify(meta) : null, minusMinutes(Math.max(0, t)),
    ]);
  }
  await q('UPDATE conversations SET updated_at = ? WHERE id = ?', [minusMinutes(Math.max(0, t)), r.insertId]);
}

await conversation({
  userId: customers[0].id, status: 'CLOSED', minutesAgo: 60 * 24 * 3,
  messages: [
    ['USER', 'Cho mình hỏi triệt sản mèo cái giá bao nhiêu ạ?'],
    ['BOT', 'Dịch vụ Triệt sản mèo cái có giá 900.000đ, thời gian khoảng 90 phút, đã bao gồm thuốc và tái khám cắt chỉ. Bạn có thể đặt lịch trực tiếp ở trang dịch vụ nhé.', { serviceIds: [26] }],
    ['USER', 'Có cần cho bé nhịn ăn trước không?'],
    ['BOT', 'Phòng khám khuyên cho bé nhịn ăn khoảng 8 tiếng và nhịn uống 2 tiếng trước khi phẫu thuật. Nếu bé có bệnh nền, bạn nên báo trước để bác sĩ tư vấn thêm.'],
    ['USER', 'Ok cảm ơn shop'],
    ['SYSTEM', 'Hội thoại đã kết thúc.'],
  ],
});
await conversation({
  userId: customers[1].id, status: 'WITH_STAFF', staff: nurses[0], reason: 'Cần tư vấn chuyên sâu', minutesAgo: 25,
  messages: [
    ['USER', 'Chó nhà mình bỏ ăn 2 ngày nay, sáng nay còn nôn ra dịch vàng'],
    ['BOT', 'Bé có dấu hiệu cần bác sĩ thăm khám. Mình đang chuyển bạn sang nhân viên tư vấn để hỗ trợ kỹ hơn nhé.'],
    ['SYSTEM', 'Đang kết nối nhân viên tư vấn, bạn vui lòng chờ trong giây lát.'],
    ['SYSTEM', `Nhân viên ${nurses[0].name} đã tham gia hội thoại.`],
    ['STAFF', 'Chào anh Tuấn, em là Mai. Bé Ngáo có bị tiêu chảy hay sốt không ạ? Bé có ăn phải gì lạ như xương, đồ chơi không anh?'],
    ['USER', 'Không tiêu chảy, nhưng người hơi nóng. Hôm kia bé có gặm xương gà'],
    ['STAFF', 'Anh nên đưa bé qua sớm để bác sĩ khám và chụp X-quang kiểm tra dị vật nhé. Chiều nay BS Khoa còn trống lúc 14:00, em giữ lịch cho anh được không ạ?'],
  ],
});
await conversation({
  guest: { key: '6f1c2a9e-4b7d-4c1e-9a55-1d2f3e4a5b6c', name: 'Chị Hạnh', phone: '0983123789' }, status: 'WAITING_STAFF',
  reason: 'Chatbot không tìm thấy thông tin hai lần liên tiếp', minutesAgo: 9,
  messages: [
    ['USER', 'Phòng khám có nhận trông giữ mèo dịp nghỉ lễ không?'],
    ['BOT', 'Hiện mình chưa có thông tin về dịch vụ trông giữ thú cưng. Bạn có muốn gặp nhân viên tư vấn không?'],
    ['USER', 'Thế có dịch vụ đón mèo tận nhà không?'],
    ['BOT', 'Xin lỗi, mình chưa có thông tin về dịch vụ đưa đón. Mình sẽ chuyển bạn sang nhân viên tư vấn nhé.'],
    ['SYSTEM', 'Đang kết nối nhân viên tư vấn, bạn vui lòng chờ trong giây lát.'],
  ],
});
await conversation({
  userId: customers[3].id, status: 'BOT', minutesAgo: 4,
  messages: [
    ['USER', 'Phòng khám làm việc đến mấy giờ vậy?'],
    ['BOT', 'Phòng khám làm việc từ thứ Hai đến thứ Bảy, 08:00–17:00, Chủ nhật nghỉ. Bạn có thể đặt lịch online bất cứ lúc nào nhé.'],
  ],
});
await conversation({
  userId: customers[6].id, status: 'CLOSED', staff: nurses[1], reason: 'Khách yêu cầu gặp nhân viên', minutesAgo: 60 * 26,
  messages: [
    ['USER', 'Mình muốn đổi lịch hẹn của bé Bông sang thứ Bảy được không?'],
    ['SYSTEM', 'Đang kết nối nhân viên tư vấn, bạn vui lòng chờ trong giây lát.'],
    ['SYSTEM', `Nhân viên ${nurses[1].name} đã tham gia hội thoại.`],
    ['STAFF', 'Chào chị Linh, em đã kiểm tra: sáng thứ Bảy BS Hà còn trống lúc 9:30. Chị đặt lại lịch mới trên web giúp em, lịch cũ em sẽ hủy cho chị nhé.'],
    ['USER', 'Ok em, cảm ơn em nhiều'],
    ['SYSTEM', 'Nhân viên đã kết thúc hội thoại. Cảm ơn bạn!'],
  ],
});

// ---------- Nội dung trang chủ ----------
await q(
  'INSERT INTO site_contents (content_key, title, body) VALUES (?, ?, ?), (?, ?, ?) ON DUPLICATE KEY UPDATE title = VALUES(title), body = VALUES(body)',
  ['intro', 'Phòng khám thú y Thú Cưng', 'Hơn 10 năm đồng hành cùng chó mèo Hà Nội: khám chữa bệnh, tiêm phòng, phẫu thuật và spa. Đặt lịch online, chọn bác sĩ bạn tin tưởng và theo dõi hồ sơ khám của bé ngay trên web.',
    'hotline', 'Hotline', process.env.CLINIC_HOTLINE || '1900 0000'],
);

// ---------- Bài viết ----------
// Bài ghim: nghỉ thứ Bảy đầu tiên sau 15 ngày tới (ngoài khoảng có lịch hẹn demo).
let closedDay = addDays(TODAY, 15);
while (weekday(closedDay) !== 6) closedDay = addDays(closedDay, 1);
const vnDate = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const hotline = process.env.CLINIC_HOTLINE || '1900 0000';
const posts = [
  [`Phòng khám nghỉ thứ Bảy ${vnDate(closedDay)} để bảo trì hệ thống điện`,
    `Phòng khám tạm nghỉ cả ngày thứ Bảy ${vnDate(closedDay)}. Trường hợp cấp cứu vui lòng gọi hotline.`,
    `Phòng khám tạm nghỉ cả ngày thứ Bảy ${vnDate(closedDay)} để bảo trì hệ thống điện và máy xét nghiệm.\n\nTrường hợp thú cưng cần cấp cứu, vui lòng gọi hotline ${hotline} để được hướng dẫn.\n\nPhòng khám làm việc lại bình thường từ thứ Hai. Xin lỗi quý khách vì sự bất tiện này.`,
    'photo-1581578731548-c64695cc6952', 1, 'PUBLISHED', 5, `${closedDay} 23:59:00`],
  // Bài viết Góc chăm sóc: 11 bài viết lại đầy đủ + 12 bài mới + bản nháp nghỉ Tết (bài cuối của POSTS)
  ...[...REWRITTEN_POSTS, ...NEW_POSTS, POSTS.at(-1)].map(([title, summary, content, img, pinned, status, hoursAgo, expireDays]) => [
    title, summary, content, img, pinned, status, hoursAgo, expireDays ? `${addDays(TODAY, expireDays)} 23:59:00` : null,
  ]),
];
for (const [title, summary, content, img, pinned, status, hoursAgo, expireAt] of posts) {
  await q(
    'INSERT INTO posts (title, summary, content, image_url, is_pinned, status, publish_at, expire_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [title, summary || null, content, img ? IMG(img, 1000) : null, pinned, status, minusMinutes(hoursAgo * 60), expireAt, admin?.id || null],
  );
}

await conn.commit();

const count = async (sql) => (await q(sql))[0].n;
console.log('Đã tạo dữ liệu demo:');
console.log(`  ${DOCTORS.length} bác sĩ, ${NURSES.length} y tá, ${customers.length} khách hàng, ${pets.length} thú cưng (có ảnh), ${SERVICES.length} dịch vụ`);
console.log(`  ${apptRows.length} lịch hẹn (${Object.entries(stats).map(([k, v]) => `${k}: ${v}`).join(', ')}), ${recordRows.length} hồ sơ bệnh án, ${paymentRows.length} thanh toán`);
console.log(`  ${reviewRows.length} đánh giá (${replyCount} có phản hồi của phòng khám), ${leaveRows.length} yêu cầu nghỉ, ${posts.length} bài viết, 5 hội thoại chat`);
console.log(`  ${await count('SELECT COUNT(*) AS n FROM notifications WHERE is_read = 0')} thông báo mời đánh giá chưa đọc`);
console.log(`  Giữ nguyên ${keptUsers} tài khoản thật (không phải @example.com).`);
if (!adminEmail) console.log('  Lưu ý: chưa có ADMIN_EMAIL trong .env nên chưa tạo tài khoản Admin.');
await conn.end();
