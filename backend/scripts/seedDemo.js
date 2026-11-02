// Tạo dữ liệu demo sinh động: npm run db:seed-demo
// CẢNH BÁO: xóa toàn bộ dữ liệu hiện có rồi tạo lại. Chỉ giữ các tài khoản thật (không phải @example.com). Chỉ dùng cho môi trường chạy thử.
// Email dùng tên miền example.com (dành riêng cho ví dụ) nên email hệ thống gửi đi không tới người thật.
process.env.TZ = process.env.CLINIC_TIMEZONE || 'Asia/Ho_Chi_Minh';
import mysql from 'mysql2/promise';
import { dbSslOption } from '../src/config/dbSsl.js';
import { AVATAR, CATEGORIES, CUSTOMERS, DOCTORS, IMG, doctorPortrait, LEAVES, NOTES, NURSES, PETS, POSTS, REVIEW_COMMENTS, SERVICES } from './demoData.js';

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'thu_cung_user',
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
const HEALTH = ['Tốt', 'Khỏe, ăn uống bình thường', 'Hơi mệt, cần theo dõi', 'Ổn định', 'Đang hồi phục'];
const CANCEL_REASONS = ['Khách bận việc đột xuất, xin hẹn lại', 'Thú cưng đã khỏe, khách hủy lịch', 'Khách gọi điện đổi sang ngày khác', 'Bác sĩ có ca phẫu thuật khẩn cấp'];
const CUSTOMER_NOTES = ['Bé hơi sợ người lạ, mong bác sĩ nhẹ nhàng', 'Mình sẽ đến sớm 10 phút', 'Nhờ bác sĩ xem giúp vết đỏ ở tai', 'Bé đã nhịn ăn từ tối hôm trước', 'Bé say xe, có thể đến muộn vài phút'];
const reviewRating = () => {
  const x = rand();
  return x < 0.55 ? 5 : x < 0.85 ? 4 : x < 0.95 ? 3 : x < 0.99 ? 2 : 1;
};
// Dịch vụ chỉ hợp với một giới tính và thú cưng chưa triệt sản
const NEUTER = { 26: ['Mèo', 'FEMALE'], 27: ['Mèo', 'MALE'], 28: ['Chó', 'FEMALE'], 29: ['Chó', 'MALE'] };
const PREGNANCY = 25;

// ---------- Bắt đầu ----------
// Giữ lại các tài khoản thật (không phải @example.com) và vai trò của họ; xóa toàn bộ dữ liệu còn lại.
await conn.query('SET FOREIGN_KEY_CHECKS = 0');
for (const t of [
  'notifications', 'service_reviews', 'posts',
  'messages', 'conversations', 'payments', 'medical_records', 'appointment_services', 'appointments', 'doctor_leaves',
  'doctor_schedules', 'favorites', 'pets', 'session_tokens', 'services', 'service_categories',
]) {
  await conn.query(`TRUNCATE TABLE ${t}`);
}
await conn.query("DELETE FROM users WHERE email LIKE '%@example.com'");
await conn.query('SET FOREIGN_KEY_CHECKS = 1');
const keptUsers = (await q('SELECT COUNT(*) AS n FROM users'))[0].n;
await conn.beginTransaction();

const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
if (adminEmail) await q("INSERT IGNORE INTO users (email, full_name, role) VALUES (?, 'Quản trị viên', 'ADMIN')", [adminEmail]);

for (const [i, name] of CATEGORIES.entries()) await q('INSERT INTO service_categories (id, name) VALUES (?, ?)', [i + 1, name]);
const serviceById = new Map();
for (const [id, cat, name, desc, steps, prep, price, duration, img, featured, species] of SERVICES) {
  await q(
    `INSERT INTO services (id, category_id, name, description, process_steps, preparation_notes, price, duration_minutes, image_url, is_featured)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, cat + 1, name, desc, steps, prep, price, duration, img ? IMG(img) : null, featured],
  );
  serviceById.set(id, { id, name, price, duration, species });
}

const doctors = [];
for (const [i, [name, email, phone, exp, ach, , services]] of DOCTORS.entries()) {
  const r = await q(
    "INSERT INTO users (email, full_name, phone, role, experience_years, achievements, avatar_url, created_at) VALUES (?, ?, ?, 'DOCTOR', ?, ?, ?, ?)",
    [email, name, phone, exp, ach, doctorPortrait(i), dt(addDays(TODAY, -between(250, 400)), 540)],
  );
  doctors.push({ id: r.insertId, name, services });
}
const nurses = [];
for (const [name, email, phone, av] of NURSES) {
  const r = await q("INSERT INTO users (email, full_name, phone, role, avatar_url, created_at) VALUES (?, ?, ?, 'NURSE', ?, ?)", [
    email, name, phone, AVATAR(av), dt(addDays(TODAY, -between(200, 380)), 540),
  ]);
  nurses.push({ id: r.insertId, name });
}
const customers = [];
for (const [name, email, phone, address, av] of CUSTOMERS) {
  const r = await q(
    "INSERT INTO users (email, full_name, phone, address, role, avatar_url, created_at) VALUES (?, ?, ?, ?, 'CUSTOMER', ?, ?)",
    [email, name, phone, address, AVATAR(av), dt(addDays(TODAY, -between(70, 200)), between(480, 1200))],
  );
  customers.push({ id: r.insertId, name, email, visits: 0 });
}
const pets = [];
for (const [owner, name, species, gender, breed, birth, weight, marks, neutered, img, note] of PETS) {
  const created = dt(addDays(TODAY, -between(65, 70)), between(480, 1200));
  const r = await q(
    `INSERT INTO pets (owner_id, name, species, gender, breed, birth_date, weight_kg, identifying_marks, is_neutered, avatar_url, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [customers[owner].id, name, species, gender, breed, birth, weight, marks, neutered, img ? IMG(img, 600) : null, note, created],
  );
  pets.push({ id: r.insertId, owner: customers[owner], name, species, weight, neutered, gender, visits: 0 });
}

// Lịch làm việc riêng: BS Huy nghỉ thứ Bảy, BS Ánh thứ Bảy chỉ làm buổi sáng. Còn lại theo mặc định.
const schedules = new Map(doctors.map((d) => [d.id, [1, 2, 3, 4, 5, 6].map((w) => ({ w, s: 480, e: 960 }))]));
schedules.set(doctors[4].id, [1, 2, 3, 4, 5].map((w) => ({ w, s: 480, e: 960 })));
schedules.set(doctors[3].id, [1, 2, 3, 4, 5].map((w) => ({ w, s: 480, e: 960 })).concat([{ w: 6, s: 480, e: 720 }]));
for (const idx of [3, 4]) {
  for (const s of schedules.get(doctors[idx].id)) {
    await q('INSERT INTO doctor_schedules (doctor_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?)', [
      doctors[idx].id, s.w, `${pad(s.s / 60)}:00`, `${pad(s.e / 60)}:00`,
    ]);
  }
}

// ---------- Lịch nghỉ ----------
const thisMonday = mondayOf(TODAY);
const admin = adminEmail ? (await q('SELECT id FROM users WHERE email = ?', [adminEmail]))[0] : null;
const approvedLeaves = [];
for (const [di, week, wd, session, reason, note, status, rejectReason, adminNote] of LEAVES) {
  const date = addDays(thisMonday, week * 7 + wd - 1);
  const created = dt(addDays(thisMonday, week * 7 - between(3, 6)), between(480, 1000));
  await q(
    `INSERT INTO doctor_leaves (doctor_id, leave_date, session, reason, note, status, reject_reason, admin_note, reviewed_by, created_at, reviewed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [doctors[di].id, date, session, reason, note, status, rejectReason, adminNote, status === 'PENDING' ? null : admin?.id || null, created,
      status === 'PENDING' ? null : created],
  );
  if (status === 'APPROVED') approvedLeaves.push({ doctorId: doctors[di].id, date, session });
}
const onLeave = (doctorId, date, s, e) =>
  approvedLeaves.some((l) => l.doctorId === doctorId && l.date === date && (l.session === 'MORNING' ? s < 720 : e > 720));

// ---------- Lịch hẹn ----------
const fitsPet = (svc, pet) => {
  if (svc.species !== 'ALL' && svc.species !== pet.species) return false;
  const n = NEUTER[svc.id];
  if (n) return !pet.neutered && n[0] === pet.species && n[1] === pet.gender;
  if (svc.id === PREGNANCY) return !pet.neutered && pet.gender === 'FEMALE';
  return true;
};
function chooseServices(doctor, pet) {
  const ok = doctor.services.map((id) => serviceById.get(id)).filter((s) => fitsPet(s, pet));
  if (!ok.length) return null;
  const first = pick(ok);
  const chosen = [first];
  if (first.duration <= 30 && chance(0.45)) {
    const extra = pick(ok.filter((s) => s.id !== first.id && s.duration <= 30));
    if (extra) chosen.push(extra);
  }
  return chosen;
}
// Thú cưng ít được khám nhất trong vài ứng viên ngẫu nhiên: dữ liệu đều giữa các khách.
const pickPet = () => [pick(pets), pick(pets), pick(pets)].sort((a, b) => a.owner.visits - b.owner.visits || a.visits - b.visits)[0];

const busy = new Map(); // khóa (bác sĩ hoặc thú cưng)|ngày -> [[s,e]]
const isBusy = (key, date, s, e) => (busy.get(`${key}|${date}`) || []).some(([a, b]) => s < b && a < e);
const markBusy = (key, date, s, e) => {
  const k = `${key}|${date}`;
  busy.set(k, [...(busy.get(k) || []), [s, e]]);
};

let orderSeq = 100000000;
const stats = { COMPLETED: 0, CANCELLED: 0, BOOKED: 0, CHECKED_IN: 0, IN_PROGRESS: 0 };
const completedByCustomer = new Map(); // customerId -> [{ apptId, services, date, end, petName }]

for (let offset = -60; offset <= 14; offset++) {
  const date = addDays(TODAY, offset);
  const wd = weekday(date);
  if (wd === 7) continue;
  for (const doctor of doctors) {
    const work = schedules.get(doctor.id).find((s) => s.w === wd);
    if (!work) continue;
    // Quá khứ đông khách hơn; càng xa trong tương lai càng ít lịch
    const count = offset < 0 ? between(0, 2) : offset === 0 ? between(1, 2) : offset <= 3 ? between(0, 2) : (chance(0.4) ? 1 : 0);
    for (let n = 0; n < count; n++) {
      const pet = pickPet();
      const services = chooseServices(doctor, pet);
      if (!services) continue;
      const duration = services.reduce((t, s) => t + s.duration, 0);
      let start = null;
      for (let tries = 0; tries < 12 && start === null; tries++) {
        const s = work.s + 30 * between(0, Math.floor((work.e - work.s - duration) / 30));
        // Không trùng lịch bác sĩ, không trùng lịch của chính thú cưng, không rơi vào buổi nghỉ
        if (s + duration <= work.e && !isBusy(`d${doctor.id}`, date, s, s + duration) && !isBusy(`p${pet.id}`, date, s, s + duration)
          && !onLeave(doctor.id, date, s, s + duration)) start = s;
      }
      if (start === null) continue;
      const end = start + duration;
      markBusy(`d${doctor.id}`, date, start, end);
      markBusy(`p${pet.id}`, date, start, end);

      // Trạng thái theo thời gian thực tế
      let status;
      if (offset < 0) status = chance(0.07) ? 'CANCELLED' : 'COMPLETED';
      else if (offset === 0) status = end <= NOW_MIN ? 'COMPLETED' : start <= NOW_MIN ? 'IN_PROGRESS' : start - NOW_MIN <= 30 ? 'CHECKED_IN' : 'BOOKED';
      else status = chance(0.06) ? 'CANCELLED' : 'BOOKED';
      if (status !== 'CANCELLED') {
        pet.visits++;
        pet.owner.visits++;
      }

      const method = chance(0.55) ? 'ONLINE' : 'COUNTER';
      const paid = status === 'COMPLETED' || (method === 'ONLINE' && status !== 'CANCELLED' && chance(0.8)) || (method === 'COUNTER' && status === 'IN_PROGRESS' && chance(0.3));
      const total = services.reduce((t, s) => t + s.price, 0);
      let created = dt(addDays(date, -between(1, 10)), between(420, 1290));
      if (created > nowDt()) created = minusMinutes(between(60, 600));

      const r = await q(
        `INSERT INTO appointments (user_id, pet_id, doctor_id, start_at, end_at, total_duration, total_amount, status, payment_method,
          payment_status, cancel_reason, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [pet.owner.id, pet.id, doctor.id, dt(date, start), dt(date, end), duration, total, status, method, paid ? 'PAID' : 'UNPAID',
          status === 'CANCELLED' ? pick(CANCEL_REASONS) : null, chance(0.2) ? pick(CUSTOMER_NOTES) : null, created],
      );
      const apptId = r.insertId;
      stats[status]++;

      const doneCount = status === 'COMPLETED' ? services.length : status === 'IN_PROGRESS' ? Math.max(0, services.length - 1) : 0;
      for (const [i, s] of services.entries()) {
        await q(
          'INSERT INTO appointment_services (appointment_id, service_id, service_name, price, duration_minutes, is_done, done_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [apptId, s.id, s.name, s.price, s.duration, i < doneCount ? 1 : 0, i < doneCount ? dt(date, Math.min(end, start + 15 * (i + 1))) : null],
        );
      }
      if (status === 'COMPLETED') {
        const list = completedByCustomer.get(pet.owner.id) || [];
        list.push({ apptId, services, date, end, pet, offset });
        completedByCustomer.set(pet.owner.id, list);
      }

      if (status === 'COMPLETED' || status === 'IN_PROGRESS') {
        const notes = services.map((s) => pick(NOTES[s.id] || ['Đã thực hiện dịch vụ, thú cưng hợp tác tốt.'])).join(' ');
        const weight = Math.round((pet.weight + (rand() - 0.5) * pet.weight * 0.06) * 10) / 10;
        await q(
          'INSERT INTO medical_records (appointment_id, pet_id, doctor_id, notes, health_status, weight_kg, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [apptId, pet.id, doctor.id, notes, pick(HEALTH), weight, dt(date, end)],
        );
      }

      if (paid) {
        const paidAt = method === 'ONLINE' ? dt(created.slice(0, 10), Math.min(1380, Number(created.slice(11, 13)) * 60 + Number(created.slice(14, 16)) + 3)) : dt(date, end);
        await q(
          "INSERT INTO payments (appointment_id, order_code, amount, method, status, reference, confirmed_by, paid_at, created_at) VALUES (?, ?, ?, ?, 'PAID', ?, ?, ?, ?)",
          [apptId, orderSeq++, total, method, method === 'ONLINE' ? `FT${date.replaceAll('-', '').slice(2)}${between(100000, 999999)}` : null,
            method === 'COUNTER' ? pick(nurses).id : null, paidAt, paidAt],
        );
      }
    }
  }
}

// ---------- Đánh giá: mỗi khách 3–4 đánh giá, cho các lịch hẹn đã hoàn thành của chính khách ----------
const reviewedAppts = new Set();
for (const c of customers) {
  const done = (completedByCustomer.get(c.id) || []).sort(() => rand() - 0.5);
  const target = between(3, 4);
  let written = 0;
  for (const a of done) {
    if (written >= target) break;
    let reviewedAt = dt(addDays(a.date, between(0, 2)), Math.min(1380, a.end + between(30, 600)));
    if (reviewedAt > nowDt()) reviewedAt = nowDt();
    for (const s of a.services) {
      if (written >= target) break;
      const rating = reviewRating();
      await q(
        'INSERT INTO service_reviews (appointment_id, service_id, user_id, rating, comment, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [a.apptId, s.id, c.id, rating, pick(REVIEW_COMMENTS[rating]) || null, reviewedAt, reviewedAt],
      );
      written++;
      reviewedAppts.add(a.apptId);
    }
  }
}

// Chuông: lịch hẹn hoàn thành trong 14 ngày gần đây có thông báo mời đánh giá (đã đánh giá thì coi như đã đọc).
for (const list of completedByCustomer.values()) {
  for (const a of list.filter((x) => x.offset >= -14)) {
    await q(
      'INSERT INTO notifications (user_id, type, title, body, link, appointment_id, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [a.pet.owner.id, 'REVIEW_REQUEST', `Lịch hẹn #${a.apptId} đã hoàn tất. Mời bạn đánh giá dịch vụ`,
        `${a.services.map((s) => s.name).join(', ')} cho bé ${a.pet.name}. Bạn thấy dịch vụ thế nào?`,
        `/lich-hen/${a.apptId}#danh-gia`, a.apptId, reviewedAppts.has(a.apptId) ? 1 : 0, dt(a.date, a.end)],
    );
  }
}

// ---------- Dịch vụ đã chọn ----------
for (const c of customers.slice(0, 14)) {
  const ids = [...new Set([pick([1, 34, 14, 10]), pick([3, 11, 13, 35, 36, 17]), ...(chance(0.5) ? [pick([23, 32, 38])] : [])])];
  for (const id of ids) await q('INSERT IGNORE INTO favorites (user_id, service_id) VALUES (?, ?)', [c.id, id]);
}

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
    ['BOT', 'Phòng khám làm việc từ thứ Hai đến thứ Bảy, 08:00–16:00, Chủ nhật nghỉ. Bạn có thể đặt lịch online bất cứ lúc nào nhé.'],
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

// ---------- Đánh giá bị Admin ẩn (ví dụ quảng cáo) ----------
const [hideMe] = await q('SELECT id FROM service_reviews WHERE rating = 5 ORDER BY id DESC LIMIT 1');
if (hideMe) {
  await q("UPDATE service_reviews SET status = 'HIDDEN', comment = ? WHERE id = ?", [
    'Shop bán phụ kiện thú cưng giá rẻ, inbox zalo 09xx để được giảm giá!!!', hideMe.id,
  ]);
}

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
  ...POSTS.map(([title, summary, content, img, pinned, status, hoursAgo, expireDays]) => [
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
const perCustomer = await q(`SELECT MIN(n) AS lo, MAX(n) AS hi FROM (SELECT u.id, (SELECT COUNT(*) FROM service_reviews r WHERE r.user_id = u.id) AS n
  FROM users u WHERE u.email LIKE '%@example.com' AND u.role = 'CUSTOMER') t`);
console.log('Đã tạo dữ liệu demo:');
console.log(`  ${DOCTORS.length} bác sĩ, ${NURSES.length} y tá, ${CUSTOMERS.length} khách hàng, ${PETS.length} thú cưng (có ảnh), ${SERVICES.length} dịch vụ`);
console.log(`  ${await count('SELECT COUNT(*) AS n FROM appointments')} lịch hẹn (${Object.entries(stats).map(([k, v]) => `${k}: ${v}`).join(', ')}), ${await count('SELECT COUNT(*) AS n FROM medical_records')} hồ sơ bệnh án`);
console.log(`  ${await count('SELECT COUNT(*) AS n FROM service_reviews')} đánh giá (mỗi khách ${perCustomer[0].lo}–${perCustomer[0].hi}), ${LEAVES.length} yêu cầu nghỉ, ${posts.length} bài viết, 5 hội thoại chat`);
console.log(`  ${await count('SELECT COUNT(*) AS n FROM notifications WHERE is_read = 0')} thông báo mời đánh giá chưa đọc`);
console.log(`  Giữ nguyên ${keptUsers} tài khoản thật (không phải @example.com).`);
if (!adminEmail) console.log('  Lưu ý: chưa có ADMIN_EMAIL trong .env nên chưa tạo tài khoản Admin.');
await conn.end();
