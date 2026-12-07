// Bổ sung lịch sử khám (đã hoàn thành) và đánh giá cho các dịch vụ còn ít đánh giá: npm run db:backfill-history
// Chỉ THÊM dữ liệu, không xóa gì: dùng khi database đang chạy thật có dịch vụ mới thêm sau lần tạo dữ liệu demo.
// Lịch hẹn mới chỉ dùng khách, thú cưng, bác sĩ demo (@example.com), nằm trong lịch làm việc, không trùng giờ bác sĩ,
// không trùng giờ thú cưng, không rơi vào buổi nghỉ đã duyệt. Thêm ảnh phụ cho dịch vụ chưa có ảnh phụ.
process.env.TZ = process.env.CLINIC_TIMEZONE || 'Asia/Ho_Chi_Minh';
import mysql from 'mysql2/promise';
import { dbSslOption } from '../src/config/dbSsl.js';
import { CLINIC_WORKDAYS } from '../src/utils/time.js';
import { IMG, SERVICES, DOCTORS, NOTES, REVIEW_PARTS } from './demoData.js';
import { MORE_SERVICES, MORE_NOTES, MORE_REVIEW_DETAIL, MORE_DOCTOR_SERVICES, FEMALE_ADULT_SERVICES, MALE_CAT_SERVICES } from './demoServicesMore.js';
import { galleryFor } from './demoGallery.js';

const MIN_REVIEWS = 25; // dịch vụ có ít hơn số đánh giá này thì được bổ sung
const HISTORY_DAYS = 360;

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'sangbx',
  password: process.env.DB_PASSWORD || '',
  ssl: dbSslOption(),
  database: process.env.DB_NAME || 'thu_cung',
  dateStrings: true,
});
await conn.query(`SET time_zone = '${process.env.DB_TIMEZONE || '+07:00'}'`);
const q = async (sql, params) => (await conn.query(sql, params))[0];

// ---------- Tiện ích (cùng cách sinh số ngẫu nhiên với seedDemo) ----------
let seed = 20261116;
const rand = () => {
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
const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
const TODAY = dateStr(new Date());
const NOW = dt(TODAY, new Date().getHours() * 60 + new Date().getMinutes());
const HEALTH = ['Tốt', 'Khỏe, ăn uống bình thường', 'Hơi mệt, cần theo dõi', 'Ổn định', 'Đang hồi phục', 'Tốt, lông da đẹp'];
const DETAIL = { ...REVIEW_PARTS.detail, ...MORE_REVIEW_DETAIL };
const ALL_NOTES = { ...NOTES, ...MORE_NOTES };

const sampleRating = (quality) => {
  const p5 = 0.45 + 0.3 * quality;
  const x = rand();
  if (x < p5) return 5;
  const rest = (x - p5) / (1 - p5);
  return rest < 0.72 ? 4 : rest < 0.9 ? 3 : rest < 0.97 ? 2 : 1;
};
function makeComment(rating, svc, petName) {
  const R = REVIEW_PARTS;
  if ((rating === 5 && chance(0.28)) || (rating === 4 && chance(0.2))) return null;
  const detail = pick(DETAIL[svc.cat] || DETAIL[0]);
  const intro = chance(0.3) ? `Đưa bé ${petName} đi ${svc.name.toLowerCase()}, ` : '';
  if (rating >= 5) return [`${pick(R.open5)}! ${cap(intro + detail)}.`, chance(0.55) ? `${cap(pick(R.extra))}.` : '', pick(R.close)].filter(Boolean).join(' ');
  if (rating === 4) return [`${pick(R.open4)}, ${intro}${detail}, ${pick(R.minus)}.`, chance(0.4) ? pick(R.close) : ''].filter(Boolean).join(' ');
  if (rating === 3) return `${pick(R.open3)}. ${cap(detail)} nhưng ${pick(R.minus)}.`;
  return [pick(R.low), chance(0.5) ? pick(R.low) : ''].filter((v, i, a) => v && a.indexOf(v) === i).join(' ');
}

// ---------- Đọc dữ liệu hiện có ----------
const DEMO = new Map([...SERVICES, ...MORE_SERVICES].map(([id, cat, name, , , , , , img, , species]) => [name, { demoId: id, cat, species, img }]));
const FEMALE_ADULT = new Set([25, ...FEMALE_ADULT_SERVICES]);
const MALE_CAT = new Set(MALE_CAT_SERVICES);
const NEUTER = { 26: ['Mèo', 'FEMALE'], 27: ['Mèo', 'MALE'], 28: ['Chó', 'FEMALE'], 29: ['Chó', 'MALE'] };

const services = (await q(`SELECT s.id, s.name, s.price, s.duration_minutes AS duration,
  (SELECT COUNT(*) FROM service_reviews r WHERE r.service_id = s.id AND r.status = 'VISIBLE') AS reviews,
  (SELECT COUNT(*) FROM service_images i WHERE i.service_id = s.id) AS images
  FROM services s WHERE s.status = 'ACTIVE'`)).map((s) => ({ ...s, ...DEMO.get(s.name) })).filter((s) => s.demoId);

const doctorRows = await q("SELECT id, email FROM users WHERE role = 'DOCTOR' AND status = 'ACTIVE' AND email LIKE '%@example.com'");
const schedules = await q('SELECT doctor_id, weekday, start_time, end_time FROM doctor_schedules');
const doctors = doctorRows.map((u) => {
  const d = DOCTORS.find((x) => x[1] === u.email);
  return {
    id: u.id,
    quality: d ? d[8] : 0.75,
    offers: new Set([...(d ? d[6] : []), ...(MORE_DOCTOR_SERVICES[u.email] || [])]),
    work: schedules.filter((s) => s.doctor_id === u.id).map((s) => ({ w: s.weekday, s: toMin(s.start_time), e: toMin(s.end_time) })),
  };
}).filter((d) => d.work.length);
const nurses = (await q("SELECT id FROM users WHERE role = 'NURSE' AND email LIKE '%@example.com'")).map((r) => r.id);
const pets = await q(`SELECT p.id, p.owner_id, p.name, p.species, p.gender, p.is_neutered, p.birth_date, p.weight_kg, p.created_at
  FROM pets p JOIN users u ON u.id = p.owner_id WHERE u.email LIKE '%@example.com' AND u.status = 'ACTIVE'`);

const since = addDays(TODAY, -HISTORY_DAYS - 2);
const busy = new Map();
const isBusy = (key, date, s, e) => (busy.get(`${key}|${date}`) || []).some(([a, b]) => s < b && a < e);
const markBusy = (key, date, s, e) => busy.set(`${key}|${date}`, [...(busy.get(`${key}|${date}`) || []), [s, e]]);
for (const a of await q("SELECT doctor_id, pet_id, start_at, end_at FROM appointments WHERE status <> 'CANCELLED' AND start_at >= ?", [since])) {
  const date = a.start_at.slice(0, 10);
  const s = toMin(a.start_at.slice(11));
  const e = toMin(a.end_at.slice(11));
  markBusy(`d${a.doctor_id}`, date, s, e);
  markBusy(`p${a.pet_id}`, date, s, e);
}
const leaves = new Set((await q("SELECT doctor_id, leave_date, session FROM doctor_leaves WHERE status = 'APPROVED'")).map((l) => `${l.doctor_id}|${l.leave_date}|${l.session}`));
const onLeave = (id, date, s, e) => (s < 720 && leaves.has(`${id}|${date}|MORNING`)) || (e > 720 && leaves.has(`${id}|${date}|AFTERNOON`));

const fitsPet = (svc, pet, date) => {
  if (pet.created_at.slice(0, 10) >= date) return false;
  if (svc.species !== 'ALL' && svc.species !== pet.species) return false;
  const n = NEUTER[svc.demoId];
  if (n) return !pet.is_neutered && n[0] === pet.species && n[1] === pet.gender;
  if (MALE_CAT.has(svc.demoId)) return pet.species === 'Mèo' && pet.gender === 'MALE';
  if (FEMALE_ADULT.has(svc.demoId)) return !pet.is_neutered && pet.gender === 'FEMALE' && pet.birth_date && daysBetween(pet.birth_date, date) > 365;
  return true;
};

// ---------- Sinh lịch hẹn ----------
const [[{ maxId }]] = await conn.query('SELECT COALESCE(MAX(id), 0) AS maxId FROM appointments');
let nextId = maxId + 1;
let orderSeq = Number(`9${Date.now()}`.slice(0, 12));
const appts = [];
const apptServices = [];
const records = [];
const payments = [];
const reviews = [];
let added = 0;
const targets = services.filter((s) => s.reviews < MIN_REVIEWS);

for (const svc of targets) {
  const want = between(MIN_REVIEWS + 5, MIN_REVIEWS + 25) - svc.reviews;
  const offering = doctors.filter((d) => d.offers.has(svc.demoId));
  const pool = offering.length ? offering : doctors;
  let made = 0;
  for (let tries = 0; made < Math.ceil(want / 0.85) && tries < want * 60; tries++) {
    const date = addDays(TODAY, -between(2, HISTORY_DAYS));
    const wd = weekday(date);
    if (!CLINIC_WORKDAYS.includes(wd)) continue;
    const doctor = pick(pool);
    const work = doctor.work.find((w) => w.w === wd);
    if (!work || svc.duration > work.e - work.s) continue;
    const start = work.s + 30 * between(0, Math.floor((work.e - work.s - svc.duration) / 30));
    const end = start + svc.duration;
    const pet = pick(pets);
    if (!fitsPet(svc, pet, date)) continue;
    if (isBusy(`d${doctor.id}`, date, start, end) || isBusy(`p${pet.id}`, date, start, end) || onLeave(doctor.id, date, start, end)) continue;
    markBusy(`d${doctor.id}`, date, start, end);
    markBusy(`p${pet.id}`, date, start, end);

    const id = nextId++;
    const method = chance(0.55) ? 'ONLINE' : 'COUNTER';
    let created = dt(addDays(date, -between(1, 7)), between(420, 1290));
    if (created < pet.created_at) created = pet.created_at;
    appts.push([id, pet.owner_id, pet.id, doctor.id, dt(date, start), dt(date, end), svc.duration, svc.price, 'COMPLETED', method, 'PAID', created]);
    apptServices.push([id, svc.id, svc.name, svc.price, svc.duration, 1, dt(date, end)]);
    const weight = pet.weight_kg ? Math.round(Number(pet.weight_kg) * (0.97 + rand() * 0.06) * 10) / 10 : null;
    records.push([id, pet.id, doctor.id, pick(ALL_NOTES[svc.demoId] || ['Đã thực hiện dịch vụ, thú cưng hợp tác tốt.']), pick(HEALTH), weight, dt(date, end)]);
    const paidAt = method === 'ONLINE' ? created : dt(date, end);
    payments.push([id, orderSeq++, svc.price, method, 'PAID', method === 'ONLINE' ? `FT${date.replaceAll('-', '').slice(2)}${between(100000, 999999)}` : null,
      method === 'COUNTER' && nurses.length ? pick(nurses) : null, paidAt, paidAt]);
    if (chance(0.85)) {
      let at = dt(addDays(date, between(0, 3)), Math.min(1380, end + between(30, 600)));
      if (at > NOW) at = NOW;
      const rating = sampleRating(doctor.quality);
      reviews.push([id, svc.id, pet.owner_id, rating, makeComment(rating, svc, pet.name), 'VISIBLE', at, at]);
    }
    made++;
  }
  added += made;
}

// Ảnh phụ cho dịch vụ chưa có
const galleryRows = services.filter((s) => !Number(s.images)).flatMap((s) =>
  galleryFor(s.demoId, s.cat, s.species, s.img).map((photo, i) => [s.id, IMG(photo), i]));

async function bulk(table, cols, rows, size = 500) {
  for (let i = 0; i < rows.length; i += size) await conn.query(`INSERT INTO ${table} (${cols.join(', ')}) VALUES ?`, [rows.slice(i, i + size)]);
}
await conn.beginTransaction();
try {
  await bulk('appointments', ['id', 'user_id', 'pet_id', 'doctor_id', 'start_at', 'end_at', 'total_duration', 'total_amount', 'status', 'payment_method', 'payment_status', 'created_at'], appts);
  await bulk('appointment_services', ['appointment_id', 'service_id', 'service_name', 'price', 'duration_minutes', 'is_done', 'done_at'], apptServices);
  await bulk('medical_records', ['appointment_id', 'pet_id', 'doctor_id', 'notes', 'health_status', 'weight_kg', 'created_at'], records);
  await bulk('payments', ['appointment_id', 'order_code', 'amount', 'method', 'status', 'reference', 'confirmed_by', 'paid_at', 'created_at'], payments);
  await bulk('service_reviews', ['appointment_id', 'service_id', 'user_id', 'rating', 'comment', 'status', 'created_at', 'updated_at'], reviews);
  await bulk('service_images', ['service_id', 'image_url', 'sort_order'], galleryRows);
  await conn.commit();
} catch (err) {
  await conn.rollback();
  throw err;
}
const [[after]] = await conn.query(`SELECT MIN(n) AS lo, SUM(n = 0) AS none FROM (SELECT (SELECT COUNT(*) FROM service_reviews r WHERE r.service_id = s.id AND r.status = 'VISIBLE') AS n
  FROM services s WHERE s.status = 'ACTIVE' AND s.name IN (?)) t`, [[...DEMO.keys()]]);
console.log(`Bổ sung cho ${targets.length} dịch vụ: ${added} lịch hẹn đã khám, ${reviews.length} đánh giá; thêm ${galleryRows.length} ảnh phụ.`);
console.log(`Sau khi bổ sung: dịch vụ ít đánh giá nhất có ${after.lo}, số dịch vụ chưa có đánh giá: ${after.none}.`);
await conn.end();
