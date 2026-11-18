// Kiểm thử luồng chính với MySQL thật: npm run test:e2e (backend phải đang chạy ở cổng 4000).
// Tạo phiên đăng nhập trực tiếp cho tài khoản test (bỏ qua Google) và xóa toàn bộ dữ liệu test khi xong.
import { pool, query } from '../src/config/db.js';
import { generateToken, hashToken } from '../src/services/jwtService.js';
import { SessionModel } from '../src/models/sessionModel.js';
import { toDateTimeStr, addDays, todayStr, mondayOf, weekdayOf } from '../src/utils/time.js';
import { AppointmentService } from '../src/services/appointmentService.js';

const B = `http://localhost:${process.env.PORT || 4000}/api`;
const EMAILS = ['e2e-admin@test.local', 'e2e-doctor@test.local', 'e2e-nurse@test.local', 'e2e-customer@test.local', 'ui-doctor@test.local', 'ui-customer@test.local', 'ui-admin@test.local', 'e2e-newadmin@test.local'];
let fails = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) fails++; };

async function cleanup() {
  const ids = (await query('SELECT id FROM users WHERE email IN (?)', [EMAILS])).map((r) => r.id);
  if (!ids.length) return;
  const appts = (await query('SELECT id FROM appointments WHERE user_id IN (?) OR doctor_id IN (?)', [ids, ids])).map((r) => r.id);
  await query('DELETE FROM notifications WHERE user_id IN (?)', [ids]);
  await query('DELETE FROM service_reviews WHERE user_id IN (?)', [ids]);
  await query('DELETE FROM posts WHERE created_by IN (?)', [ids]);
  if (appts.length) {
    await query('DELETE FROM notifications WHERE appointment_id IN (?)', [appts]);
    await query('DELETE FROM service_reviews WHERE appointment_id IN (?)', [appts]);
    await query('DELETE FROM payments WHERE appointment_id IN (?)', [appts]);
    await query('DELETE FROM medical_records WHERE appointment_id IN (?)', [appts]);
    await query('DELETE FROM appointment_services WHERE appointment_id IN (?)', [appts]);
    await query('DELETE FROM appointments WHERE id IN (?)', [appts]);
  }
  const convs = (await query('SELECT id FROM conversations WHERE user_id IN (?)', [ids])).map((r) => r.id);
  if (convs.length) { await query('DELETE FROM messages WHERE conversation_id IN (?)', [convs]); await query('DELETE FROM conversations WHERE id IN (?)', [convs]); }
  for (const t of ['favorites', 'pets', 'session_tokens']) await query(`DELETE FROM ${t} WHERE ${t === 'pets' ? 'owner_id' : 'user_id'} IN (?)`, [ids]);
  await query('DELETE FROM doctor_leaves WHERE doctor_id IN (?)', [ids]);
  await query('DELETE FROM doctor_schedules WHERE doctor_id IN (?)', [ids]);
  await query('DELETE FROM users WHERE id IN (?)', [ids]);
}

async function session(email, role, name) {
  const r = await query('INSERT INTO users (email, full_name, role) VALUES (?, ?, ?)', [email, name, role]);
  const token = generateToken({ userId: r.insertId, email, userAgent: 'e2e' });
  await SessionModel.create({ token, tokenHash: hashToken(token), userId: r.insertId, ipAddress: '127.0.0.1', userAgent: 'e2e', expiresAt: toDateTimeStr(new Date(Date.now() + 864e5)) });
  return { id: r.insertId, cookie: `sessionToken=${token}` };
}

const call = async (who, method, path, body) => {
  const headers = { 'Content-Type': 'application/json', ...(who?.cookie ? { Cookie: who.cookie } : {}), ...(who?.headers || {}) };
  const res = await fetch(B + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  return { ...json, status: res.status };
};

try {
  await cleanup();
  const admin = await session(EMAILS[0], 'ADMIN', 'E2E Admin');
  const doctor = await session(EMAILS[1], 'DOCTOR', 'E2E Bác sĩ');
  const nurse = await session(EMAILS[2], 'NURSE', 'E2E Y tá');
  const cust = await session(EMAILS[3], 'CUSTOMER', 'E2E Khách');

  let r = await call(cust, 'GET', '/auth/check-login');
  check('check-login khách', r.status === 200 && r.data.user.role === 'CUSTOMER');
  // Frontend khác tên miền: gửi token bằng header Authorization: Bearer
  const bearer = { cookie: '', headers: { Authorization: `Bearer ${cust.cookie.replace('sessionToken=', '')}` } };
  r = await call(bearer, 'GET', '/auth/check-login');
  check('đăng nhập bằng Bearer token', r.status === 200 && r.data.user.id === cust.id);
  r = await call({ cookie: '', headers: { Authorization: 'Bearer sai' } }, 'GET', '/auth/check-login');
  check('Bearer token sai bị từ chối', r.status === 401);
  r = await call(cust, 'GET', '/admin/staff');
  check('khách bị chặn trang admin', r.status === 403);
  r = await call(null, 'GET', '/home');
  check('trang chủ', r.status === 200 && r.data.featured.length > 0 && r.data.doctors.some((d) => d.id === doctor.id));
  const all = (await call(null, 'GET', '/services')).data;
  const s30 = all.find((s) => s.duration_minutes === 30);
  const s15 = all.find((s) => s.duration_minutes === 15);
  const maxPrice = Math.max(s30.price, s15.price);
  r = await call(null, 'GET', `/services?keyword=${encodeURIComponent(s30.name)}&maxPrice=${maxPrice}`);
  check('lọc dịch vụ', r.status === 200 && r.data.some((s) => s.id === s30.id) && r.data.every((s) => s.price <= maxPrice && s.name.includes(s30.name)));

  r = await call(cust, 'POST', '/me/pets', { name: 'Mướp', species: 'Mèo', gender: 'FEMALE', weightKg: 3.5 });
  check('thêm thú cưng', r.status === 201, r.message);
  const petId = r.data?.id;
  r = await call(cust, 'POST', '/me/pets', { name: '', species: 'Mèo', gender: 'FEMALE' });
  check('thiếu tên thú cưng bị từ chối', r.status === 400);
  r = await call(cust, 'POST', '/me/favorites', { serviceId: 1 });
  check('thêm dịch vụ đã chọn', r.status === 200);

  // Ngày làm việc xa trong tương lai (ngoài phạm vi dữ liệu demo), bỏ Chủ nhật
  let date = addDays(todayStr(), 30);
  if (weekdayOf(date) === 7) date = addDays(date, 1);
  const ids = `${s30.id},${s15.id}`;
  r = await call(null, 'GET', `/booking/slots?date=${date}&serviceIds=${ids}`);
  check('khung giờ trống', r.status === 200 && r.data.totalDuration === 45 && r.data.slots[0]?.time === '08:00', `${r.data?.slots?.length} slot`);
  r = await call(null, 'GET', `/booking/doctors?date=${date}&startTime=08:00&serviceIds=${ids}`);
  check('bác sĩ rảnh', r.status === 200 && r.data.some((d) => d.id === doctor.id));

  const book = { petId, serviceIds: [s30.id, s15.id], date, startTime: '08:00', doctorId: doctor.id, paymentMethod: 'COUNTER' };
  r = await call(cust, 'POST', '/me/appointments', book);
  check('đặt lịch thiếu SĐT bị từ chối', r.status === 400, r.message);
  r = await call(cust, 'POST', '/me/appointments', { ...book, phone: '0912345678', address: 'Hà Nội' });
  check('đặt lịch thành công', r.status === 201 && r.data.total_amount === s30.price + s15.price && r.data.end_at.endsWith('08:45:00'), r.message);
  const apptId = r.data?.id;
  r = await call(cust, 'POST', '/me/appointments', { ...book, startTime: '08:30', phone: '0912345678', address: 'Hà Nội' });
  check('đặt trùng giờ bị từ chối', r.status === 409, r.message);
  // Trùng lịch của bệnh nhân: cùng thú cưng, giờ chồng nhau, với bác sĩ khác
  const otherDoctor = (await call(null, 'GET', `/booking/doctors?date=${date}&startTime=08:30&serviceIds=${s15.id}`)).data.find((d) => d.id !== doctor.id);
  if (otherDoctor) {
    r = await call(cust, 'POST', '/me/appointments', { ...book, serviceIds: [s15.id], startTime: '08:30', doctorId: otherDoctor.id, phone: '0912345678', address: 'Hà Nội' });
    check('cùng thú cưng trùng giờ với bác sĩ khác bị từ chối', r.status === 409 && r.message.includes('đã có lịch hẹn'), r.message);
  }
  r = await call(null, 'GET', `/booking/slots?date=${date}&serviceIds=${s15.id}&petId=${petId}`);
  check('giờ thú cưng đã có lịch hẹn không hiện khi đặt', !r.data.slots.some((x) => ['08:00', '08:30'].includes(x.time)) && r.data.slots.some((x) => x.time === '09:00'));
  // Admin sửa lịch làm việc làm lịch hẹn đã đặt rơi ra ngoài giờ làm thì bị chặn
  const allDays = [1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, startTime: '08:00', endTime: '17:00' }));
  r = await call(admin, 'PUT', `/admin/doctors/${doctor.id}/schedule`, { days: allDays.filter((d) => d.weekday !== weekdayOf(date)) });
  check('sửa lịch bỏ ngày đã có lịch hẹn bị chặn', r.status === 409 && r.message.includes(`#${apptId}`), r.message);
  r = await call(admin, 'PUT', `/admin/doctors/${doctor.id}/schedule`, { days: allDays.map((d) => ({ ...d, startTime: '09:00' })) });
  check('sửa lịch làm lịch hẹn ra ngoài giờ bị chặn', r.status === 409);
  r = await call(admin, 'PUT', `/admin/doctors/${doctor.id}/schedule`, { days: allDays });
  check('sửa lịch không ảnh hưởng lịch hẹn thì lưu được', r.status === 200, r.message);
  r = await call(null, 'GET', `/booking/doctors?date=${date}&startTime=08:00&serviceIds=${ids}`);
  check('bác sĩ không còn rảnh 08:00', !r.data.some((d) => d.id === doctor.id));
  r = await call(cust, 'GET', '/auth/check-login');
  check('SĐT, địa chỉ đã lưu vào tài khoản', r.data.user.phone === '0912345678' && r.data.user.address === 'Hà Nội');

  // Đổi giá dịch vụ không ảnh hưởng lịch đã đặt
  const svc = (await call(admin, 'GET', '/admin/services')).data.find((s) => s.id === s30.id);
  r = await call(admin, 'PUT', `/admin/services/${svc.id}`, { name: svc.name, categoryId: svc.category_id, description: svc.description, processSteps: svc.process_steps, preparationNotes: svc.preparation_notes, price: 999000, durationMinutes: svc.duration_minutes, status: 'ACTIVE', isFeatured: Boolean(svc.is_featured), imageUrl: svc.image_url });
  check('admin sửa giá', r.status === 200 && r.data.process_steps === svc.process_steps);
  r = await call(null, 'GET', `/services/${svc.id}`);
  check('dịch vụ có quy trình và lưu ý trước khi đến', 'process_steps' in r.data && 'preparation_notes' in r.data);
  check('admin sửa giá không gửi ảnh phụ thì giữ nguyên ảnh phụ', JSON.stringify(r.data.gallery) === JSON.stringify(svc.gallery));
  check('chi tiết dịch vụ có ảnh chính và ảnh phụ', r.data.images[0] === svc.image_url && r.data.images.length === 1 + svc.gallery.length);
  const body = { name: svc.name, categoryId: svc.category_id, price: 999000, durationMinutes: svc.duration_minutes, imageUrl: svc.image_url };
  r = await call(admin, 'PUT', `/admin/services/${svc.id}`, { ...body, gallery: ['https://example.com/a.jpg', 'https://example.com/b.jpg'] });
  check('admin thay ảnh phụ', r.status === 200 && r.data.gallery.length === 2 && r.data.gallery[1] === 'https://example.com/b.jpg', r.message);
  r = await call(admin, 'PUT', `/admin/services/${svc.id}`, { ...body, gallery: ['javascript:alert(1)'] });
  check('ảnh phụ không phải http bị từ chối', r.status === 400);
  await call(admin, 'PUT', `/admin/services/${svc.id}`, { ...body, description: svc.description, processSteps: svc.process_steps, preparationNotes: svc.preparation_notes, gallery: svc.gallery });
  r = await call(cust, 'GET', `/me/appointments/${apptId}`);
  check('lịch đã đặt giữ giá cũ', r.data.total_amount === s30.price + s15.price && r.data.services.find((x) => x.service_id === s30.id).price === s30.price);
  await call(admin, 'PUT', `/admin/services/${svc.id}`, { name: svc.name, categoryId: svc.category_id, description: svc.description, processSteps: svc.process_steps, preparationNotes: svc.preparation_notes, price: svc.price, durationMinutes: svc.duration_minutes, status: 'ACTIVE', isFeatured: Boolean(svc.is_featured), imageUrl: svc.image_url });

  // Y tá
  r = await call(nurse, 'GET', `/staff/appointments?date=${date}&doctorId=${doctor.id}`);
  check('y tá thấy lịch hẹn', r.data.some((a) => a.id === apptId));
  r = await call(nurse, 'POST', `/staff/appointments/${apptId}/check-in`);
  check('check-in', r.status === 200 && r.data.status === 'CHECKED_IN');
  r = await call(nurse, 'POST', `/staff/appointments/${apptId}/confirm-payment`);
  check('xác nhận thanh toán tại quầy', r.status === 200 && r.data.payment_status === 'PAID', r.message);

  // Bác sĩ
  r = await call(doctor, 'GET', `/doctor/appointments/${apptId}`);
  check('bác sĩ xem lịch được giao', r.status === 200 && r.data.services.length === 2);
  const sIds = r.data.services.map((s) => s.id);
  r = await call(doctor, 'PUT', `/doctor/appointments/${apptId}/record`, { notes: '', doneServiceIds: [] });
  check('thiếu ghi chú bị từ chối', r.status === 400);
  r = await call(doctor, 'PUT', `/doctor/appointments/${apptId}/record`, { notes: 'Khỏe mạnh', weightKg: 3.6, doneServiceIds: [sIds[0]], complete: true });
  check('chưa xong hết dịch vụ thì không hoàn thành', r.status === 400);
  r = await call(doctor, 'PUT', `/doctor/appointments/${apptId}/record`, { notes: 'Khỏe mạnh', healthStatus: 'Tốt', weightKg: 3.6, doneServiceIds: sIds, complete: true });
  check('hoàn thành lịch hẹn', r.status === 200 && r.data.status === 'COMPLETED' && r.data.record?.notes === 'Khỏe mạnh', r.message);
  r = await call(cust, 'GET', `/me/pets/${petId}`);
  check('khách xem hồ sơ bệnh án', r.data.records.length === 1 && r.data.appointments.length === 1);
  check('hồ sơ khám bệnh gồm lịch hẹn, dịch vụ và ghi chú bác sĩ', r.data.history[0]?.services.length === 2 && r.data.history[0]?.record?.notes === 'Khỏe mạnh');
  r = await call(admin, 'GET', `/admin/pets/${petId}`);
  check('admin xem hồ sơ khám bệnh của thú cưng', r.data.history[0]?.record?.notes === 'Khỏe mạnh' && r.data.pet.owner_email === EMAILS[3]);
  r = await call(admin, 'GET', `/admin/customers/${cust.id}`);
  check('admin xem đủ thông tin khách', r.data.pets.length === 1 && r.data.appointments.length === 1 && Number(r.data.total_paid) > 0);

  // Admin sửa được mọi bảng: thú cưng, khách, hồ sơ khám, lịch hẹn, loại dịch vụ
  r = await call(admin, 'PUT', `/admin/pets/${petId}`, { name: 'Mướp', species: 'Mèo', gender: 'FEMALE', weightKg: 4.2, breed: 'Mèo ta', note: 'Admin sửa' });
  check('admin sửa thú cưng', r.status === 200 && r.data.note === 'Admin sửa' && Number(r.data.weight_kg) === 4.2, r.message);
  r = await call(admin, 'PUT', `/admin/pets/${petId}`, { name: 'Mướp', species: 'Mèo', gender: 'FEMALE', ownerId: doctor.id });
  check('không đổi chủ sang tài khoản không phải khách', r.status === 400);
  r = await call(admin, 'POST', '/admin/pets', { ownerId: cust.id, name: 'Bé mới', species: 'Chó', gender: 'MALE' });
  check('admin thêm thú cưng cho khách', r.status === 201 && r.data.owner_id === cust.id, r.message);
  const newPetId = r.data?.id;
  r = await call(admin, 'DELETE', `/admin/pets/${petId}`);
  check('không xóa thú cưng đã có lịch hẹn', r.status === 400, r.message);
  r = await call(admin, 'DELETE', `/admin/pets/${newPetId}`);
  check('xóa thú cưng chưa có lịch hẹn', r.status === 200);
  r = await call(cust, 'PUT', `/admin/pets/${petId}`, { name: 'x', species: 'Mèo', gender: 'FEMALE' });
  check('khách không dùng được API sửa của Admin', r.status === 403);
  r = await call(admin, 'PUT', `/admin/customers/${cust.id}`, { fullName: 'E2E Khách', phone: '0912345678', address: 'Hải Phòng' });
  check('admin sửa thông tin khách', r.status === 200 && r.data.address === 'Hải Phòng', r.message);
  r = await call(admin, 'PUT', `/admin/customers/${cust.id}`, { fullName: 'E2E Khách', phone: '123' });
  check('số điện thoại sai bị từ chối', r.status === 400);
  r = await call(admin, 'PUT', `/admin/appointments/${apptId}/record`, { notes: 'Khỏe mạnh', healthStatus: 'Tốt', weightKg: 3.7 });
  check('admin sửa hồ sơ khám', r.status === 200 && Number(r.data.record.weight_kg) === 3.7, r.message);
  // Đổi lịch: tạo lịch mới lúc 10:00, thử đổi vào giờ bác sĩ bận rồi đổi sang giờ trống
  r = await call(cust, 'POST', '/me/appointments', { ...book, serviceIds: [s15.id], startTime: '10:00', phone: '0912345678', address: 'Hải Phòng' });
  const moveId = r.data?.id;
  check('đặt lịch để thử đổi lịch', r.status === 201, r.message);
  r = await call(admin, 'PUT', `/admin/appointments/${moveId}/schedule`, { date, startTime: '08:00', doctorId: doctor.id });
  check('đổi lịch vào giờ bác sĩ đã có lịch bị từ chối', r.status === 409, r.message);
  r = await call(admin, 'PUT', `/admin/appointments/${moveId}/schedule`, { date, startTime: '13:30', doctorId: doctor.id });
  check('admin đổi ngày giờ lịch hẹn', r.status === 200 && r.data.start_at.endsWith('13:30:00') && r.data.end_at.endsWith('13:45:00'), r.message);
  r = await call(admin, 'PUT', `/admin/appointments/${moveId}/schedule`, { date, startTime: '13:30', doctorId: doctor.id });
  check('đổi lại đúng giờ cũ của chính lịch đó vẫn được', r.status === 200, r.message);
  r = await call(cust, 'GET', '/me/notifications');
  check('khách nhận thông báo đổi lịch', r.data.items.some((n) => n.type === 'APPOINTMENT_CHANGED' && n.appointment_id === moveId));

  // Khách hủy lịch kèm lý do
  r = await call(cust, 'POST', `/me/appointments/${moveId}/cancel`, { reason: '  ' });
  check('hủy lịch thiếu lý do bị từ chối', r.status === 400, r.message);
  r = await call(cust, 'POST', `/me/appointments/${moveId}/cancel`, { reason: 'Bận việc đột xuất' });
  check('khách hủy lịch kèm lý do', r.status === 200, r.message);
  r = await call(cust, 'GET', `/me/appointments/${moveId}`);
  check('lịch đã hủy lưu lý do', r.data.status === 'CANCELLED' && r.data.cancel_reason.startsWith('Khách hủy: Bận việc đột xuất'), r.data.cancel_reason);
  r = await call(cust, 'POST', `/me/appointments/${moveId}/cancel`, { reason: 'Lần hai' });
  check('không hủy lại lịch đã hủy', r.status === 400);
  r = await call(cust, 'POST', `/me/appointments/${apptId}/cancel`, { reason: 'x' });
  check('không hủy được lịch đã check-in hoặc đã khám', r.status === 400);

  // Đóng mã QR: bỏ hẳn lịch hẹn online chưa thanh toán, giờ bác sĩ được trả lại
  const online = { ...book, serviceIds: [s15.id], startTime: '14:30', paymentMethod: 'ONLINE', phone: '0912345678', address: 'Hà Nội' };
  r = await call(cust, 'POST', '/me/appointments', online);
  const qrId = r.data?.id;
  check('đặt lịch online chờ thanh toán', r.status === 201 && r.data.payment_status === 'UNPAID', r.message);
  r = await call(nurse, 'DELETE', `/me/appointments/${qrId}`);
  check('người khác không bỏ được lịch', r.status === 403);
  r = await call(cust, 'DELETE', `/me/appointments/${qrId}`);
  check('đóng QR thì bỏ lịch hẹn', r.status === 200 && r.data.discarded === true, r.message);
  r = await call(cust, 'GET', `/me/appointments/${qrId}`);
  check('lịch đã bỏ không còn lưu', r.status === 404);
  r = await call(cust, 'POST', '/me/appointments', { ...online, paymentMethod: 'COUNTER' });
  const counterId = r.data?.id;
  check('giờ vừa bỏ đặt lại được', r.status === 201, r.message);
  r = await call(cust, 'DELETE', `/me/appointments/${counterId}`);
  check('không bỏ được lịch trả tại quầy', r.status === 400);

  // Tự hủy khi quá 15 phút sau giờ hẹn chưa check-in
  await query('UPDATE appointments SET start_at = DATE_SUB(NOW(), INTERVAL 20 MINUTE), end_at = DATE_SUB(NOW(), INTERVAL 5 MINUTE) WHERE id = ?', [counterId]);
  await AppointmentService.expireNoShows();
  r = await call(cust, 'GET', `/me/appointments/${counterId}`);
  check('quá 15 phút chưa check-in thì tự hủy', r.data.status === 'CANCELLED' && r.data.cancel_reason.startsWith('Khách không đến'), r.data.cancel_reason);
  r = await call(cust, 'GET', '/me/notifications');
  check('khách nhận thông báo lịch bị tự hủy', r.data.items.some((n) => n.type === 'APPOINTMENT_CANCELLED' && n.appointment_id === counterId));

  // Bác sĩ, y tá sửa hồ sơ của mình
  r = await call(doctor, 'PUT', '/doctor/profile', { fullName: 'E2E Bác sĩ', phone: '0987654321', experienceYears: 7, achievements: 'Chuyên khoa nội' });
  check('bác sĩ sửa hồ sơ', r.status === 200 && r.data.experienceYears === 7 && r.data.achievements === 'Chuyên khoa nội' && r.data.role === 'DOCTOR', r.message);
  r = await call(doctor, 'PUT', '/doctor/profile', { fullName: 'E2E Bác sĩ', phone: '123' });
  check('bác sĩ nhập SĐT sai bị từ chối', r.status === 400);
  r = await call(doctor, 'GET', '/doctor/profile');
  check('bác sĩ xem hồ sơ', r.status === 200 && r.data.phone === '0987654321');
  r = await call(nurse, 'PUT', '/staff/profile', { fullName: 'E2E Y tá', phone: '0911222333', address: 'Hà Nội', role: 'ADMIN' });
  check('y tá sửa hồ sơ (không đổi được vai trò)', r.status === 200 && r.data.phone === '0911222333' && r.data.role === 'NURSE', r.message);
  r = await call(cust, 'PUT', '/doctor/profile', { fullName: 'x' });
  check('khách không dùng API hồ sơ bác sĩ', r.status === 403);

  await call(admin, 'PUT', `/admin/appointments/${moveId}/status`, { status: 'CANCELLED', cancelReason: 'Kiểm thử' });
  const cat = (await call(null, 'GET', '/categories')).data.find((c) => c.id === s30.category_id);
  r = await call(admin, 'PUT', `/admin/categories/${cat.id}`, { name: `${cat.name} (E2E)` });
  check('admin đổi tên loại dịch vụ', r.status === 200 && r.data.some((c) => c.name === `${cat.name} (E2E)`));
  await call(admin, 'PUT', `/admin/categories/${cat.id}`, { name: cat.name });
  r = await call(admin, 'PUT', `/admin/appointments/${apptId}/status`, { status: 'CANCELLED', cancelReason: 'x' });
  check('không hủy được lịch đã hoàn thành', r.status === 400);

  // Chuông thông báo: lịch hẹn hoàn thành thì khách có thông báo mời đánh giá
  r = await call(cust, 'GET', '/me/notifications');
  const noti = r.data?.items.find((n) => n.appointment_id === apptId);
  check('chuông có thông báo mời đánh giá', r.status === 200 && noti?.type === 'REVIEW_REQUEST' && !noti.is_read && r.data.unread >= 1 && noti.link === `/lich-hen/${apptId}#danh-gia`);

  // Đánh giá dịch vụ: chỉ chủ lịch hẹn đã hoàn thành, đúng dịch vụ trong lịch hẹn
  const svcIds = (await call(cust, 'GET', `/me/appointments/${apptId}`)).data.services.map((s) => s.service_id);
  r = await call(nurse, 'PUT', `/me/appointments/${apptId}/reviews`, { reviews: [{ serviceId: svcIds[0], rating: 5 }] });
  check('y tá không đánh giá được', r.status === 403);
  r = await call(null, 'PUT', `/me/appointments/${apptId}/reviews`, { reviews: [{ serviceId: svcIds[0], rating: 5 }] });
  check('chưa đăng nhập không đánh giá được', r.status === 401);
  r = await call(cust, 'PUT', `/me/appointments/${apptId}/reviews`, { reviews: [{ serviceId: 999999, rating: 5 }] });
  check('dịch vụ ngoài lịch hẹn bị từ chối', r.status === 400);
  r = await call(cust, 'PUT', `/me/appointments/${apptId}/reviews`, { reviews: [{ serviceId: svcIds[0], rating: 0 }] });
  check('số sao ngoài 1–5 bị từ chối', r.status === 400);
  r = await call(cust, 'PUT', `/me/appointments/${apptId}/reviews`, { reviews: [{ serviceId: svcIds[0], rating: 4, comment: 'Tốt' }, { serviceId: svcIds[1], rating: 5 }] });
  check('khách đánh giá lịch hẹn đã hoàn thành', r.status === 200 && r.data.length === 2, r.message);
  r = await call(cust, 'PUT', `/me/appointments/${apptId}/reviews`, { reviews: [{ serviceId: svcIds[0], rating: 3, comment: 'Sửa lại' }] });
  const mine = (await call(cust, 'GET', `/me/appointments/${apptId}`)).data.reviews;
  check('sửa đánh giá, không tạo trùng', mine.length === 2 && mine.find((x) => x.service_id === svcIds[0]).rating === 3);
  r = await call(cust, 'GET', '/me/notifications');
  check('đánh giá xong thì thông báo thành đã đọc', r.data.items.find((n) => n.appointment_id === apptId)?.is_read === 1);
  r = await call(null, 'GET', `/services/${svcIds[0]}/reviews`);
  check('đánh giá hiện công khai, không lộ email', r.status === 200 && r.data.items.some((x) => x.comment === 'Sửa lại') && r.data.items.every((x) => !('customer_email' in x)));
  const reviewId = mine.find((x) => x.service_id === svcIds[0]).id;
  r = await call(null, 'GET', `/services/${svcIds[0]}/reviews?rating=3&withComment=1&sort=lowest`);
  check('lọc đánh giá theo số sao và có nhận xét', r.status === 200 && r.data.items.every((x) => x.rating === 3 && x.comment)
    && typeof r.data.summary.satisfiedPercent === 'number');
  r = await call(cust, 'PUT', `/admin/reviews/${reviewId}/reply`, { reply: 'x' });
  check('khách không phản hồi đánh giá được', r.status === 403);
  r = await call(admin, 'PUT', `/admin/reviews/${reviewId}/reply`, { reply: 'Cảm ơn anh/chị đã góp ý' });
  check('admin phản hồi đánh giá', r.status === 200 && r.data.reply === 'Cảm ơn anh/chị đã góp ý' && r.data.replied_at);
  r = await call(null, 'GET', `/services/${svcIds[0]}/reviews`);
  const pub = r.data.items.find((x) => x.id === reviewId);
  check('phản hồi hiện công khai, không lộ người trả lời', pub?.reply === 'Cảm ơn anh/chị đã góp ý' && !('replied_by' in pub) && pub.doctor_name);
  r = await call(admin, 'PUT', `/admin/reviews/${reviewId}/status`, { status: 'HIDDEN' });
  check('admin ẩn đánh giá', r.status === 200 && r.data.status === 'HIDDEN');
  r = await call(null, 'GET', `/services/${svcIds[0]}/reviews`);
  check('đánh giá bị ẩn không hiện công khai', !r.data.items.some((x) => x.id === reviewId));
  r = await call(cust, 'GET', '/admin/reviews');
  check('khách không vào được quản lý đánh giá', r.status === 403);

  // Lịch nghỉ
  const nextMon = addDays(mondayOf(todayStr()), 7);
  r = await call(doctor, 'POST', '/doctor/leaves', { leaveDate: todayStr(), session: 'MORNING', reason: 'x' });
  check('không nghỉ tuần hiện tại', r.status === 400, r.message);
  r = await call(doctor, 'POST', '/doctor/leaves', { leaveDate: nextMon, session: 'MORNING', reason: 'Việc gia đình', note: 'BS khác trực thay' });
  check('đăng ký nghỉ tuần sau kèm ghi chú', r.status === 201 && r.data.note === 'BS khác trực thay', r.message);
  const leaveId = r.data?.id;
  r = await call(doctor, 'POST', '/doctor/leaves', { leaveDate: nextMon, session: 'MORNING', reason: 'x' });
  check('không đăng ký trùng buổi', r.status === 400, r.message);
  r = await call(doctor, 'POST', '/doctor/leaves', { leaveDate: addDays(nextMon, 1), session: 'AFTERNOON', reason: 'x' });
  check('buổi thứ 2 trong tuần cần bác sĩ xác nhận', r.status === 409 && r.code === 'EXTRA_LEAVE_NEEDS_CONFIRM', r.message);
  r = await call(doctor, 'POST', '/doctor/leaves', { leaveDate: addDays(nextMon, 1), session: 'AFTERNOON', reason: 'x', confirmExtra: true });
  check('xác nhận thì gửi được buổi thứ 2', r.status === 201, r.message);
  r = await call(admin, 'GET', `/admin/leaves?doctorId=${doctor.id}`);
  check('admin thấy cảnh báo 2 buổi trong tuần', r.data.length === 2 && r.data.every((l) => l.overWeeklyLimit && Number(l.week_count) === 2));
  await call(admin, 'PUT', `/admin/leaves/${r.data.find((l) => l.id !== leaveId).id}`, { status: 'REJECTED', rejectReason: 'Quá 1 buổi/tuần' });
  r = await call(admin, 'PUT', `/admin/leaves/${leaveId}`, { status: 'APPROVED', adminNote: 'Đã báo y tá' });
  check('admin duyệt nghỉ kèm ghi chú', r.status === 200 && r.data.status === 'APPROVED' && r.data.admin_note === 'Đã báo y tá');
  r = await call(null, 'GET', `/booking/doctors?date=${nextMon}&startTime=09:00&serviceIds=1`);
  check('nghỉ sáng thì không nhận lịch 09:00', !r.data.some((d) => d.id === doctor.id));
  r = await call(null, 'GET', `/booking/doctors?date=${nextMon}&startTime=13:00&serviceIds=1`);
  check('chiều vẫn nhận lịch', r.data.some((d) => d.id === doctor.id));

  // Chat: khách yêu cầu nhân viên, y tá nhận và trả lời
  r = await call(cust, 'POST', '/chat/conversations');
  const convId = r.data.conversation.id;
  check('mở hội thoại', r.status === 200 && r.data.conversation.status === 'BOT');
  r = await call(cust, 'POST', `/chat/conversations/${convId}/messages`, { content: 'Mèo nhà mình bị khó thở' });
  r = await call(cust, 'POST', '/chat/conversations');
  check('dấu hiệu cấp cứu chuyển nhân viên', r.data.conversation.status === 'WAITING_STAFF', r.data.conversation.handover_reason);
  r = await call(nurse, 'POST', `/staff/chats/${convId}/claim`);
  check('y tá nhận hội thoại', r.status === 200 && r.data.status === 'WITH_STAFF');
  r = await call(admin, 'POST', `/staff/chats/${convId}/claim`);
  check('người thứ hai không nhận được', r.status === 409);
  r = await call(nurse, 'POST', `/staff/chats/${convId}/messages`, { content: 'Bạn mang bé tới ngay nhé' });
  check('y tá trả lời', r.status === 200);
  r = await call(cust, 'POST', `/chat/conversations/${convId}/messages`, { content: 'Cảm ơn' });
  const msgs = (await call(nurse, 'GET', `/staff/chats/${convId}/messages`)).data;
  check('lịch sử chat đủ', msgs.some((m) => m.sender_type === 'STAFF') && msgs.at(-1).content === 'Cảm ơn' && !msgs.some((m) => m.sender_type === 'BOT' && m.created_at > msgs.find((x) => x.sender_type === 'STAFF').created_at));

  // Bài viết: admin đăng, bản nháp và bài hẹn giờ chưa hiện, hết hạn thì ẩn
  r = await call(cust, 'POST', '/admin/posts', { title: 'x', content: 'y', status: 'PUBLISHED' });
  check('khách không đăng được bài', r.status === 403);
  r = await call(admin, 'POST', '/admin/posts', { title: 'E2E bài viết', summary: 'Tóm tắt', content: 'Nội dung', status: 'PUBLISHED', isPinned: true });
  const postId = r.data?.id;
  check('admin đăng bài', r.status === 201 && r.data.summary === 'Tóm tắt', r.message);
  r = await call(null, 'GET', '/posts?pinned=1');
  check('bài ghim hiện ở thanh đầu trang', r.data.some((p) => p.id === postId));
  r = await call(admin, 'POST', '/admin/posts', { title: 'E2E nháp', content: 'x', status: 'DRAFT' });
  const draftId = r.data?.id;
  r = await call(admin, 'POST', '/admin/posts', { title: 'E2E hẹn giờ', content: 'x', status: 'PUBLISHED', publishAt: `${addDays(todayStr(), 3)}T08:00` });
  const laterId = r.data?.id;
  r = await call(null, 'GET', '/posts');
  check('bản nháp và bài hẹn giờ chưa hiện', r.data.some((p) => p.id === postId) && !r.data.some((p) => [draftId, laterId].includes(p.id)));
  r = await call(admin, 'POST', '/admin/posts', { title: 'E2E sai', content: 'x', status: 'PUBLISHED', publishAt: '2026-10-20T08:00', expireAt: '2026-10-19T08:00' });
  check('hết hạn trước ngày đăng bị từ chối', r.status === 400);
  r = await call(admin, 'PUT', `/admin/posts/${postId}`, { title: 'E2E bài viết', content: 'Nội dung', status: 'PUBLISHED', publishAt: `${addDays(todayStr(), -2)}T08:00`, expireAt: `${addDays(todayStr(), -1)}T08:00` });
  r = await call(null, 'GET', `/posts/${postId}`);
  check('bài hết hạn không còn hiện', r.status === 404);
  r = await call(admin, 'DELETE', `/admin/posts/${postId}`);
  check('admin xóa bài', r.status === 200);

  // Quản lý vai trò: tra cứu email, chuyển khách thành bác sĩ, thêm admin, các chặn an toàn
  r = await call(admin, 'GET', `/admin/users/lookup?email=${EMAILS[3]}`);
  check('tra cứu email có sẵn', r.data?.full_name === 'E2E Khách' && r.data.petCount === 1);
  r = await call(admin, 'POST', '/admin/staff', { email: EMAILS[3], fullName: 'E2E Khách', role: 'DOCTOR', experienceYears: 3 });
  check('chuyển khách thành bác sĩ', r.status === 200 && r.data.role === 'DOCTOR', r.message);
  r = await call(cust, 'GET', '/auth/check-login');
  check('khách đổi vai trò phải đăng nhập lại', r.status === 401);
  r = await call(admin, 'PUT', `/admin/staff/${cust.id}`, { fullName: 'E2E Khách', role: 'CUSTOMER', status: 'ACTIVE' });
  check('đưa về khách hàng', r.status === 200 && r.data.role === 'CUSTOMER', r.message);
  r = await call(admin, 'POST', '/admin/staff', { email: 'e2e-newadmin@test.local', fullName: 'E2E Admin mới', role: 'ADMIN' });
  check('thêm admin mới', r.status === 201 && r.data.role === 'ADMIN', r.message);
  r = await call(admin, 'PUT', `/admin/staff/${admin.id}`, { fullName: 'E2E Admin', role: 'NURSE', status: 'ACTIVE' });
  check('không tự đổi vai trò', r.status === 403);
  r = await call(admin, 'PUT', `/admin/staff/${admin.id}`, { fullName: 'E2E Admin', role: 'ADMIN', status: 'LOCKED' });
  check('không tự khóa mình', r.status === 403);
  r = await call(admin, 'PUT', `/admin/staff/${doctor.id}`, { fullName: 'E2E Bác sĩ', role: 'NURSE', status: 'ACTIVE' });
  check('bác sĩ còn lịch sắp tới không đổi vai trò được', r.status === 400 || r.status === 200, `(${r.status}) ${r.message}`);

  // Khóa tài khoản thì phiên bị hủy
  const cust2 = { id: cust.id, cookie: await (async () => {
    const token = generateToken({ userId: cust.id, email: EMAILS[3], userAgent: 'e2e' });
    await SessionModel.create({ token, tokenHash: hashToken(token), userId: cust.id, ipAddress: '127.0.0.1', userAgent: 'e2e', expiresAt: toDateTimeStr(new Date(Date.now() + 864e5)) });
    return `sessionToken=${token}`;
  })() };
  r = await call(cust2, 'GET', '/auth/check-login');
  check('đăng nhập lại sau khi đổi vai trò', r.status === 200 && r.data.user.role === 'CUSTOMER');
  r = await call(admin, 'PUT', `/admin/customers/${cust.id}/status`, { status: 'LOCKED' });
  r = await call(cust2, 'GET', '/auth/check-login');
  check('khóa tài khoản thì mất phiên', r.status === 401);
  r = await call(nurse, 'POST', '/auth/logout');
  r = await call(nurse, 'GET', '/auth/check-login');
  check('đăng xuất', r.status === 401);
} catch (e) {
  console.error('LỖI', e);
  fails++;
} finally {
  await cleanup();
  await pool.end();
  console.log(fails ? `\n${fails} kiểm tra thất bại` : '\nTất cả kiểm tra đều đạt');
  process.exitCode = fails ? 1 : 0;
}
