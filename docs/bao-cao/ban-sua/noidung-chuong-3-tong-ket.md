# CHƯƠNG 3: PHÁT TRIỂN ỨNG DỤNG
Chương này trình bày năm module chính của hệ thống: xác thực và phân quyền, đặt lịch theo khung giờ trống, thanh toán QR tự xác nhận, đặt lịch qua chatbot, đăng ký và duyệt lịch nghỉ. Mỗi module gồm cách hoạt động, đoạn mã chính và giao diện. Mục cuối trình bày cách triển khai hệ thống lên Internet và kiểm thử sau triển khai.
## Phát triển chức năng xác thực và phân quyền
### Đăng nhập bằng Google và tạo phiên
Hệ thống không lưu mật khẩu. Trình duyệt dùng Google Identity Services để lấy Google ID token rồi gửi lên POST /api/auth/google. Máy chủ xác minh token với Google (chữ ký, hạn, đúng Client ID của ứng dụng, email đã xác minh), tìm tài khoản theo mã Google, không có thì theo email, chưa có thì tạo tài khoản vai trò Khách hàng.
```
async loginWithGoogle(idToken, meta) {
  if (!idToken) throw badRequest('Thiếu mã xác thực Google');
  const g = await verifyGoogleToken(idToken);       // chữ ký, hạn, audience = GOOGLE_CLIENT_ID
  let user = (await UserModel.findByGoogleId(g.googleId)) || (await UserModel.findByEmail(g.email));
  if (user) {
    if (user.status !== 'ACTIVE') {
      throw forbidden('Tài khoản của bạn không được phép đăng nhập. Vui lòng liên hệ quản trị viên.');
    }
    if (!user.google_id) await UserModel.updateGoogleId(user.id, g.googleId);
  } else {
    user = await UserModel.createGoogleUser(g);      // tài khoản mới mặc định vai trò CUSTOMER
  }
  const token = await createSessionForUser(user, meta);   // hủy phiên cũ, tạo phiên mới
  return { user, token };
}
```
Mỗi lần đăng nhập, hệ thống hủy toàn bộ phiên cũ rồi tạo JWT mới hạn 7 ngày. JWT không lưu nguyên văn để tra cứu; bảng session_tokens lưu mã băm SHA-256 của token, nên có thể hủy từng phiên khi đăng xuất hoặc khi tài khoản bị khóa.
```
async function createSessionForUser(user, { ipAddress, userAgent }) {
  await deleteOldSessions(user.id);
  const token = generateToken({ userId: user.id, email: user.email, userAgent });
  const expiresAt = new Date(Date.now() + env.jwtExpirationDays * 24 * 60 * 60 * 1000);
  await SessionModel.create({ token, tokenHash: hashToken(token), userId: user.id,
    ipAddress, userAgent: (userAgent || '').slice(0, 500), expiresAt: toDateTimeStr(expiresAt) });
  return token;
}
```
### Kiểm tra phiên ở mỗi yêu cầu
Middleware requireAuth lấy token từ header Authorization: Bearer hoặc từ cookie HttpOnly, rồi gọi checkLogin. Hàm này kiểm tra theo thứ tự: chữ ký và hạn của JWT, bộ nhớ đệm phiên, bản ghi phiên trong cơ sở dữ liệu, trạng thái tài khoản. Bộ nhớ đệm giúp phần lớn yêu cầu không phải truy vấn cơ sở dữ liệu.
```
async checkLogin(token) {
  if (!token) throw unauthorized('Chưa đăng nhập');
  const v = verifyToken(token);
  if (!v.valid) throw unauthorized(v.expired ? 'Phiên đăng nhập đã hết hạn' : 'Phiên đăng nhập không hợp lệ');

  const tokenHash = hashToken(token);
  const cached = sessionCache.get(tokenHash);
  if (cached) return cached;

  const session = await SessionModel.findByHash(tokenHash);
  if (!session || session.is_deleted) throw unauthorized('Chưa đăng nhập');
  if (new Date(session.expires_at.replace(' ', 'T')) < new Date()) throw unauthorized('Phiên đăng nhập đã hết hạn');

  const user = await UserModel.findById(session.user_id);
  if (!user || user.status !== 'ACTIVE') throw unauthorized('Tài khoản không được phép đăng nhập');

  sessionCache.set(tokenHash, user);
  return user;
}
```
### Phân quyền theo vai trò
Các đường dẫn API được chia nhóm theo vai trò; mỗi nhóm gắn requireAuth và requireRole. Yêu cầu của vai trò không nằm trong danh sách nhận lỗi 403.
```
export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : next(forbidden());

customer.use(requireAuth, requireRole('CUSTOMER'));        // /api/me/...
doctor.use(requireAuth, requireRole('DOCTOR'));            // /api/doctor/...
staff.use(requireAuth, requireRole('NURSE', 'ADMIN'));     // /api/staff/...
admin.use(requireAuth, requireRole('ADMIN'));              // /api/admin/...
```
Phân quyền theo vai trò chưa đủ: một khách hàng không được xem lịch hẹn của khách hàng khác, một bác sĩ không được sửa hồ sơ của lịch hẹn không thuộc mình. Vì vậy các service kiểm tra thêm quyền sở hữu, ví dụ hàm doctorDetail từ chối nếu lịch hẹn không thuộc bác sĩ đang hỏi:
```
async doctorDetail(doctor, id) {
  const a = await getAppointmentDetail(id);
  if (a.doctor_id !== doctor.id) throw forbidden('Lịch hẹn không thuộc phân công của bạn');
  const history = (await MedicalRecordModel.listByPet(a.pet_id)).filter((r) => r.appointment_id !== a.id);
  return { ...a, history };
}
```
### Thu hồi phiên khi khóa tài khoản hoặc đổi vai trò
Khi Admin khóa một tài khoản hoặc đổi vai trò của nhân viên, hệ thống gọi revokeAllSessions: đánh dấu mọi phiên của tài khoản là đã hủy và xóa chúng khỏi bộ nhớ đệm. Người dùng bị đăng xuất ở yêu cầu kế tiếp, không phải chờ JWT hết hạn sau 7 ngày. Ngoài ra hệ thống chặn Admin tự khóa chính mình, tự đổi vai trò, hoặc khóa Admin cuối cùng.
### Giao diện
!FIG ../anh/gd-dang-nhap.png | Giao diện đăng nhập bằng tài khoản Google
!SHOT Trang Quản lý nhân viên của Admin: thêm nhân viên bằng email Google, chọn vai trò
## Phát triển chức năng đặt lịch theo khung giờ trống
### Bài toán
Khách hàng không chọn giờ trên một lịch cố định. Hệ thống phải tự tính những giờ mà ít nhất một bác sĩ rảnh suốt tổng thời lượng các dịch vụ khách chọn. Một bác sĩ được coi là rảnh trong khoảng [giờ bắt đầu, giờ bắt đầu + thời lượng) khi thỏa đồng thời ba điều kiện:
- Khoảng đó nằm trong giờ làm của bác sĩ vào thứ tương ứng (bảng doctor_schedules).
- Khoảng đó không chồng lên buổi nghỉ đã được duyệt (bảng doctor_leaves, trạng thái APPROVED).
- Khoảng đó không chồng lên lịch hẹn còn hiệu lực của bác sĩ (lịch đã hủy không tính).
Ngoài ra, một bé không thể khám hai nơi cùng lúc, nên giờ trùng với lịch hẹn khác của chính thú cưng đó cũng bị loại.
### Kiểm tra bác sĩ rảnh
Hàm isFree trong availabilityService.js kiểm tra ba điều kiện trên. Hai khoảng thời gian [a1, a2) và [b1, b2) chồng nhau khi a1 < b2 và b1 < a2.
```
const overlaps = (aStart, aEnd, bStart, bEnd) => aStart < bEnd && bStart < aEnd;

function isFree(day, doctorId, date, startMin, duration, excludeAppointmentId) {
  const endMin = startMin + duration;
  const wd = weekdayOf(date);
  const work = day.schedules.get(doctorId).find((s) => s.weekday === wd);
  if (!work || startMin < timeToMinutes(work.start_time) || endMin > timeToMinutes(work.end_time)) return false;

  const onLeave = day.leaves.some((l) => {
    if (l.doctor_id !== doctorId || l.leave_date !== date) return false;
    const [ls, le] = SESSION_RANGES[l.session];
    return overlaps(startMin, endMin, ls, le);
  });
  if (onLeave) return false;

  return !day.appts.some((a) =>
    a.doctor_id === doctorId && a.id !== excludeAppointmentId &&
    overlaps(startMin, endMin, minutesOfDateTime(a.start_at), minutesOfDateTime(a.end_at)));
}
```
Dữ liệu của cả ngày (giờ làm, buổi nghỉ, lịch hẹn của mọi bác sĩ) được tải một lần bằng ba truy vấn chạy song song, sau đó việc kiểm tra từng khung giờ diễn ra trong bộ nhớ. Tham số excludeAppointmentId dùng khi Admin đổi lịch: lịch hẹn đang đổi không được tính là chiếm giờ của chính nó.
### Sinh danh sách khung giờ trống
Hàm availableSlots duyệt các giờ bắt đầu từ 08:00, bước 30 phút, sao cho lịch kết thúc không quá 17:00. Giờ đã qua và giờ trùng với lịch khác của thú cưng bị bỏ; với mỗi giờ còn lại, hệ thống đếm số bác sĩ rảnh.
```
async availableSlots(date, duration, { petId } = {}) {
  const day = await loadDay(date);
  const petBusy = petId
    ? (await AppointmentModel.activeByPetOverlapping(petId, `${date} 00:00:00`, `${date} 23:59:59`))
        .map((a) => [minutesOfDateTime(a.start_at), minutesOfDateTime(a.end_at)])
    : [];
  const slots = [];
  for (let m = timeToMinutes('08:00'); m + duration <= timeToMinutes('17:00'); m += SLOT_STEP_MINUTES) {
    if (isPast(date, m)) continue;
    if (petBusy.some(([s, e]) => overlaps(m, m + duration, s, e))) continue;
    const count = day.doctors.filter((d) => isFree(day, d.id, date, m, duration)).length;
    if (count > 0) slots.push({ time: minutesToTime(m), doctorCount: count });
  }
  return slots;
}
```
### Chống đặt trùng khi nhiều khách đặt cùng lúc
Giữa lúc khách xem danh sách giờ trống và lúc nhấn xác nhận, một khách khác có thể đã đặt mất giờ đó. Vì vậy hàm book kiểm tra lại toàn bộ trong một giao dịch MySQL. Câu SELECT … FOR UPDATE khóa dòng của bác sĩ, nên hai lượt đặt cùng bác sĩ phải chạy lần lượt, lượt sau thấy lịch của lượt trước.
```
const id = await withTransaction(async (conn) => {
  // Khóa dòng bác sĩ để hai lượt đặt cùng bác sĩ chạy lần lượt, không trùng giờ.
  await conn.query("SELECT id FROM users WHERE id = ? AND role = 'DOCTOR' FOR UPDATE", [Number(doctorId)]);
  const free = await AvailabilityService.freeDoctors(date, startTime, totalDuration, conn);
  if (!free.some((d) => d.id === Number(doctorId))) {
    throw conflict('Bác sĩ không còn trống khung giờ này, vui lòng chọn khung giờ hoặc bác sĩ khác');
  }
  // Cùng một thú cưng không có hai lịch hẹn chồng giờ (kể cả với bác sĩ khác).
  const clash = await AppointmentModel.activeByPetOverlapping(
    pet.id, `${date} ${startTime}:00`, `${date} ${endTime}:00`, conn);
  if (clash.length) throw conflict(`Bé ${pet.name} đã có lịch hẹn #${clash[0].id} ngày này, vui lòng chọn giờ khác`);
  return AppointmentModel.create(conn, { userId: user.id, petId: pet.id, doctorId: Number(doctorId),
    startAt: `${date} ${startTime}:00`, endAt: `${date} ${endTime}:00`,
    totalDuration, totalAmount, paymentMethod, note, source }, services);
});
```
Bảng appointment_services lưu lại tên, giá và thời lượng của từng dịch vụ tại thời điểm đặt, nên Admin đổi bảng giá sau đó không làm thay đổi số tiền của lịch đã đặt. Ngoài ra, một tác vụ chạy mỗi 60 giây tự hủy lịch giữ chỗ thanh toán online quá 15 phút chưa trả tiền và lịch khách không đến quá giờ hẹn, để trả lại giờ trống cho bác sĩ.
### Giao diện
!FIG ../anh/gd-dich-vu.png | Giao diện danh sách dịch vụ và bộ lọc
!FIG ../anh/gd-chi-tiet-dv.png | Giao diện chi tiết dịch vụ, nút Đặt lịch dịch vụ này
!SHOT Giao diện đặt lịch: chọn bé, dịch vụ, ngày và các khung giờ còn trống
!SHOT Giao diện chọn bác sĩ rảnh và phương thức thanh toán ở bước xác nhận đặt lịch
## Phát triển chức năng thanh toán QR tự xác nhận
### Nguyên lý
Hệ thống không giữ tiền mà chỉ cần biết khi nào khoản chuyển khoản của khách đã vào tài khoản phòng khám. Mỗi lịch hẹn có một mã chuyển khoản riêng dạng <tiền tố><mã lịch hẹn>, ví dụ TC129 cho lịch hẹn số 129. Mã này nằm trong nội dung chuyển khoản của mã QR. Khi SePay phát hiện tiền vào tài khoản, SePay gọi webhook của hệ thống kèm nội dung và số tiền; hệ thống tách mã lịch hẹn khỏi nội dung, đối chiếu số tiền rồi đánh dấu đã thanh toán.
Hệ thống hỗ trợ hai nhà cung cấp có cùng giao diện lập trình (createQr, sync): SePay (đang dùng, QR VietQR của tài khoản MB Bank) và payOS (dự phòng). Nhà cung cấp được chọn bằng biến môi trường PAYMENT_PROVIDER.
### Cấu hình
Webhook của SePay được khai báo trên trang quản lý SePay, trỏ về https://<tên miền>/api/payments/sepay-webhook, kèm khóa API để hệ thống xác minh lời gọi. Khi chạy trên máy cá nhân, cần một địa chỉ HTTPS công khai trỏ về localhost (ngrok hoặc Cloudflare Tunnel) vì cổng thanh toán chỉ gọi được URL công khai. Giá trị thật của các biến đặt trong tệp .env, không đưa vào mã nguồn:
```
PAYMENT_PROVIDER=sepay
SEPAY_ACCOUNT_NUMBER=<số tài khoản nhận tiền>
SEPAY_BANK=MBBank
SEPAY_ACCOUNT_NAME=<tên chủ tài khoản>
SEPAY_WEBHOOK_API_KEY=<khóa API khai báo trên SePay>
SEPAY_API_TOKEN=<token tra cứu giao dịch, dùng khi webhook chưa tới>
PAYMENT_CODE_PREFIX=TC
```
!SHOT Trang cấu hình webhook trên SePay (che số tài khoản và khóa API trước khi chụp)
### Tạo mã QR
Khi khách chọn thanh toán online, hệ thống tạo giao dịch Chờ thanh toán và ảnh QR VietQR chứa số tài khoản, số tiền và nội dung chuyển khoản. Nếu lịch hẹn đã có giao dịch đang chờ cùng số tiền, hệ thống dùng lại mã QR cũ thay vì tạo mới.
```
async createQr(appointment, method) {
  const orderCode = newOrderCode();
  const content = transferCode(appointment.id);            // ví dụ "TC129"
  const qrImageUrl =
    `https://qr.sepay.vn/img?acc=${encodeURIComponent(env.sepay.accountNumber)}` +
    `&bank=${encodeURIComponent(env.sepay.bank)}` +
    `&amount=${appointment.total_amount}&des=${encodeURIComponent(content)}&template=compact`;
  await PaymentModel.create({ appointmentId: appointment.id, orderCode,
    amount: appointment.total_amount, method, checkoutUrl: null, qrCode: qrImageUrl });
  return { orderCode, amount: appointment.total_amount, qrImageUrl,
    bank: { name: env.sepay.bank, accountNumber: env.sepay.accountNumber,
            accountName: env.sepay.accountName, content } };
}
```
### Nhận webhook và đối chiếu giao dịch
SePay gọi webhook với header Authorization: Apikey <khóa>. Hệ thống từ chối lời gọi sai khóa, bỏ qua giao dịch tiền ra, rồi chuyển nội dung và số tiền cho hàm đối chiếu.
```
async handleSepayWebhook(authorization, body) {
  if (!env.sepay.webhookApiKey || authorization !== `Apikey ${env.sepay.webhookApiKey}`)
    throw unauthorized('Sai API key webhook');
  if (body?.transferType !== 'in') return { handled: false, reason: 'not incoming' };
  return settleSepayTransaction({
    content: `${body.code || ''} ${body.content || ''}`,
    amount: Number(body.transferAmount),
    reference: body.referenceCode || String(body.id),
  });
}

async function settleSepayTransaction({ content, amount, reference }) {
  const match = CODE_REGEX().exec(content || '');           // tìm "TC<số>" trong nội dung
  if (!match) return { handled: false, reason: 'no payment code' };
  const appointmentId = Number(match[1]);
  const pending = await PaymentModel.latestPendingByAppointment(appointmentId);
  if (!pending) return { handled: false, reason: 'no pending payment' };
  if (Number(amount) !== pending.amount) return { handled: false, reason: 'amount mismatch' };
  if (await PaymentModel.markPaid(pending.id, { reference })) await onPaid(appointmentId);
  return { handled: true, appointmentId };
}
```
Hàm markPaid chỉ cập nhật giao dịch đang ở trạng thái Chờ thanh toán (điều kiện WHERE status = 'PENDING') và trả về có dòng nào thay đổi hay không. Nhờ vậy, nếu SePay gửi lại cùng một webhook, lần thứ hai không gửi email hay thông báo lặp. Sau khi thanh toán thành công, hàm onPaid cập nhật lịch hẹn Đã thanh toán, gửi email cho khách, tạo thông báo và báo lịch mới cho bác sĩ. Với payOS, hệ thống dùng payOS.webhooks.verify(body) để xác minh chữ ký HMAC trước khi đối chiếu mã đơn và số tiền.
### Cơ chế dự phòng
Webhook có thể đến trễ hoặc không đến. Khi giao diện hỏi trạng thái thanh toán mỗi 4 giây mà lịch hẹn vẫn chưa thanh toán, hệ thống chủ động tra cứu nhà cung cấp, tối đa một lần mỗi 5 giây cho mỗi lịch hẹn:
```
async syncWithProvider(appointmentId, { force = false } = {}) {
  if (!PaymentService.isConfigured()) return;
  const last = lastSync.get(appointmentId) || 0;
  if (!force && Date.now() - last < 5000) return;
  lastSync.set(appointmentId, Date.now());
  const pending = await PaymentModel.latestPendingByAppointment(appointmentId);
  if (!pending) return;
  await providers[PROVIDER].sync(pending, appointmentId);   // SePay: tra 50 giao dịch tiền vào gần nhất
}
```
Trường hợp khách chuyển khoản sai nội dung hoặc sai số tiền, hệ thống không tự khớp; y tá kiểm tra tài khoản và bấm Xác nhận đã nhận tiền, hệ thống ghi tên người xác nhận vào cột confirmed_by.
### Giao diện
!SHOT Giao diện mã QR thanh toán online: số tiền, ngân hàng, nội dung chuyển khoản
!SHOT Giao diện Lịch hẹn của tôi sau khi thanh toán thành công (trạng thái Đã thanh toán)
!SHOT Giao diện thanh toán tại quầy trên cổng y tá: tạo mã QR và nút Xác nhận đã nhận tiền
## Phát triển chức năng đặt lịch qua chatbot
### Nguyên lý
Trợ lý ảo dùng mô hình Google Gemini với cơ chế gọi hàm (function calling). Máy chủ khai báo cho Gemini danh sách công cụ theo vai trò của người đang chat; với khách hàng, có công cụ đặc biệt startBooking. Khi khách nhắn ý định đặt lịch, Gemini không tự đặt mà chỉ gọi startBooking với các thông tin rút được từ câu chữ. Từ đó máy chủ điều khiển từng bước: kiểm tra giá trị, lưu bản nháp vào cột conversations.booking_draft, hiện thẻ để khách chọn phần còn thiếu. AI hiểu ngôn ngữ tự nhiên, còn mọi quy tắc nghiệp vụ vẫn do máy chủ kiểm soát.
### Khai báo công cụ startBooking
Mỗi tham số có mô tả để Gemini biết cách điền, ví dụ quy đổi "thứ 6" thành ngày cụ thể, "3h chiều" thành 15:00. Công cụ chỉ được khai báo cho vai trò CUSTOMER.
```
[SPECIAL_TOOLS.START_BOOKING]: {
  roles: ['CUSTOMER'],
  special: true,
  description: 'Đặt lịch hẹn MỚI cho khách (hoặc cập nhật/dừng lịch đang đặt dở)... Chỉ truyền thông tin khách đã nói, không đoán.',
  parameters: obj({
    serviceIds: { type: S.ARRAY, items: { type: S.INTEGER }, description: 'Id dịch vụ khách nhắc tới (tra bằng searchServices)' },
    petName:    str('Tên bé đúng như khách nói'),
    doctorName: str('Tên bác sĩ nếu khách muốn khám với bác sĩ cụ thể'),
    anyDoctor:  { type: S.BOOLEAN, description: 'true nếu khách nói bác sĩ nào cũng được' },
    date:       str('Ngày khám YYYY-MM-DD, quy đổi "mai", "thứ 6"... theo ngày hôm nay'),
    time:       str('Giờ khám HH:mm 24 giờ ("3h chiều" = "15:00")'),
    note:       str('Điều khách muốn dặn bác sĩ'),
    stop:       { type: S.BOOLEAN, description: 'true nếu khách muốn dừng lịch đang đặt dở' },
  }),
},
```
### Lọc lại dữ liệu do AI trả về
Dữ liệu Gemini trả về không được tin ngay. Hàm bookingHints chỉ giữ các giá trị đúng định dạng (ngày YYYY-MM-DD hợp lệ, giờ HH:mm hợp lệ, mã dịch vụ là số nguyên dương); các bước sau còn kiểm tra bé thuộc khách, ngày là ngày làm việc, giờ còn bác sĩ rảnh.
```
const bookingHints = (b = {}) => ({
  serviceIds: (Array.isArray(b.serviceIds) ? b.serviceIds : []).map(Number).filter((id) => Number.isInteger(id) && id > 0),
  petName: typeof b.petName === 'string' ? b.petName.trim() || null : null,
  doctorName: typeof b.doctorName === 'string' ? b.doctorName.trim() || null : null,
  anyDoctor: Boolean(b.anyDoctor),
  date: isValidDateStr(b.date) ? b.date : null,
  time: isValidTimeStr(b.time) ? b.time : null,
  note: typeof b.note === 'string' ? b.note.trim() || null : null,
  stop: Boolean(b.stop),
});
```
### Dẫn từng bước đặt lịch
Hàm advance tìm bước còn thiếu đầu tiên và hiện thẻ tương ứng. Mỗi thẻ chỉ liệt kê lựa chọn còn hợp lệ; ví dụ thẻ chọn giờ dùng lại hàm availableSlots của mục 2, nên khách không thể chọn giờ đã kín.
!TABLE Các bước đặt lịch trong khung chat
| Bước | Thẻ hiển thị | Kiểm tra của máy chủ |
| 1 | Chọn dịch vụ | Dịch vụ đang cung cấp; ở chế độ đặt nhanh, khách không nói dịch vụ thì dùng dịch vụ mặc định |
| 2 | Chọn bé | Bé thuộc khách đang chat; khớp tên bé khách nhắc tới |
| 3 | Chọn ngày | Trong 60 ngày tới, không phải Chủ nhật, không ở quá khứ |
| 4 | Chọn giờ | Giờ còn bác sĩ rảnh suốt thời lượng dịch vụ, bé chưa có lịch trùng |
| 5 | Chọn bác sĩ | Bác sĩ rảnh tại giờ đã chọn; ở chế độ đặt nhanh, khách không chỉ định thì hệ thống chọn bác sĩ trống có ít ca nhất trong ngày |
| 6 | Chọn thanh toán | Tại quầy hoặc online (QR) |
| 7 | Bổ sung liên hệ | Lần đặt đầu tiên bắt buộc có số điện thoại, địa chỉ |
| 8 | Tóm tắt | Khách bấm Xác nhận |
### Xác nhận đặt lịch
Khi khách bấm Xác nhận, máy chủ gọi đúng hàm AppointmentService.book của form web với nguồn CHAT, nên lịch đặt qua chat đi qua cùng giao dịch khóa dòng bác sĩ ở mục 2. Nếu giờ vừa bị người khác đặt mất (lỗi 409), máy chủ xóa giờ và bác sĩ trong bản nháp rồi đưa khách quay lại bước chọn giờ. Đoạn mã dưới đây đã rút gọn phần xử lý lỗi khi tạo mã QR.
```
async function confirm(ctx, d, notes = []) {
  if (d.step !== 'summary') throw badRequest('Vui lòng hoàn tất các bước trước khi xác nhận');
  let detail;
  try {
    detail = await AppointmentService.book(ctx.user, {
      petId: d.petId, serviceIds: d.serviceIds, date: d.date, startTime: d.startTime, doctorId: d.doctorId,
      paymentMethod: d.paymentMethod, phone: d.phone, address: d.address, note: d.note,
    }, { source: 'CHAT' });
  } catch (err) {
    if (err instanceof HttpError && err.status === 409) {   // có người vừa đặt mất giờ đó
      d.startTime = null;
      d.doctorId = null;
      return advance(ctx, d, [...notes, err.message]);
    }
    throw err;
  }
  if (d.paymentMethod === 'COUNTER') return bookedCard(ctx, detail, { notes });
  const qr = await PaymentService.createQr(detail, 'ONLINE');  // tiếp tục như thanh toán online
  d.step = 'paying';
  d.appointmentId = detail.id;
  await save(ctx, d);
  return say(ctx, `Vui lòng quét mã QR để thanh toán ${money(detail.total_amount)}.`, { type: 'payment_qr', ...qr });
}
```
Cột appointments.source cho phép Admin thống kê số lịch đặt qua chatbot so với đặt trên web.
### Giao diện
!FIG ../anh/gd-trang-chu.png | Giao diện trang chủ, nút mở trợ lý ảo ở góc phải
!SHOT Khách nhắn yêu cầu đặt lịch, trợ lý ảo hiện thẻ chọn giờ còn trống
!SHOT Thẻ tóm tắt lịch hẹn và thẻ đặt lịch thành công trong khung chat
## Phát triển chức năng đăng ký và duyệt lịch nghỉ
### Quy định nghiệp vụ
- Bác sĩ đăng ký nghỉ theo buổi: sáng (08:00 – 13:00) hoặc chiều (từ 13:00).
- Chỉ đăng ký cho tuần chưa bắt đầu, vào ngày làm việc của bác sĩ, mỗi buổi một lần.
- Tối đa một buổi nghỉ mỗi tuần. Muốn nghỉ thêm, bác sĩ phải xác nhận gửi; Admin thấy cảnh báo vượt quy định khi duyệt.
- Buổi nghỉ đã có lịch hẹn của khách vẫn được ghi nhận, kèm cảnh báo để Admin cân nhắc.
- Chỉ buổi nghỉ đã được Admin duyệt mới bị loại khỏi các khung giờ khách đặt được.
### Đăng ký lịch nghỉ
Hàm register trong leaveService.js kiểm tra các quy định theo thứ tự. Khi vượt một buổi mỗi tuần mà bác sĩ chưa xác nhận, hệ thống trả lỗi 409 kèm mã EXTRA_LEAVE_NEEDS_CONFIRM để giao diện hỏi lại bác sĩ.
```
async register(doctorId, { leaveDate, session, reason, note, confirmExtra }) {
  if (!isValidDateStr(leaveDate)) throw badRequest('Vui lòng chọn ngày nghỉ');
  if (!SESSION_RANGES[session]) throw badRequest('Vui lòng chọn buổi sáng hoặc buổi chiều');
  if (!reason?.trim()) throw badRequest('Vui lòng nhập lý do');

  const weekStart = mondayOf(leaveDate);
  if (weekStart <= mondayOf(todayStr())) throw badRequest('Không thể đăng ký cho tuần đã bắt đầu');

  const schedule = (await ScheduleModel.getForDoctors([doctorId])).get(doctorId);
  if (!schedule.some((s) => s.weekday === weekdayOf(leaveDate))) throw badRequest('Ngày này không phải ngày làm việc');
  if (await LeaveModel.findActiveSame(doctorId, leaveDate, session)) throw badRequest('Bạn đã đăng ký nghỉ buổi này rồi');

  const count = await LeaveModel.countActiveInRange(doctorId, weekStart, addDays(weekStart, 6));
  if (count >= WEEKLY_LEAVE_LIMIT && !confirmExtra) {
    throw conflict(`Tuần này bạn đã đăng ký ${count} buổi nghỉ, quy định tối đa ${WEEKLY_LEAVE_LIMIT} buổi mỗi tuần...`,
      EXTRA_LEAVE_NEEDS_CONFIRM);
  }
  const r = await LeaveModel.create({ doctorId, leaveDate, session, reason: reason.trim(), note: String(note || '').trim() });
  const leave = await LeaveModel.findById(r.insertId);
  // Vẫn ghi nhận nếu đã có lịch hẹn; Admin sẽ thấy cảnh báo khi duyệt.
  return { ...leave, hasAppointments: await hasAppointmentsInSession(doctorId, leaveDate, session) };
}
```
### Danh sách yêu cầu kèm cảnh báo
Khi Admin mở danh sách, hệ thống gắn hai cảnh báo cho mỗi yêu cầu chưa bị từ chối: buổi nghỉ đã có lịch hẹn, và tuần đó vượt quy định một buổi.
```
async listWithWarnings(filter) {
  const leaves = await LeaveModel.list(filter);
  return Promise.all(leaves.map(async (l) => ({
    ...l,
    hasAppointments: l.status === 'REJECTED' ? false : await hasAppointmentsInSession(l.doctor_id, l.leave_date, l.session),
    overWeeklyLimit: l.status !== 'REJECTED' && Number(l.week_count) > WEEKLY_LEAVE_LIMIT,
  })));
}
```
### Duyệt hoặc từ chối
Từ chối bắt buộc có lý do; yêu cầu đã xử lý thì không xử lý lại. Hệ thống ghi người duyệt và thời điểm duyệt.
```
async review(id, reviewerId, { status, rejectReason, adminNote }) {
  if (!['APPROVED', 'REJECTED'].includes(status)) throw badRequest('Trạng thái không hợp lệ');
  if (status === 'REJECTED' && !rejectReason?.trim()) throw badRequest('Vui lòng nhập lý do từ chối');
  const leave = await LeaveModel.findById(id);
  if (!leave) throw notFound('Không tìm thấy yêu cầu nghỉ');
  if (leave.status !== 'PENDING') throw badRequest('Yêu cầu này đã được xử lý');
  await LeaveModel.review(id, { status, rejectReason, adminNote: String(adminNote || '').trim(), reviewerId });
  return LeaveModel.findById(id);
}
```
### Liên kết với việc đặt lịch
Module này không cần cập nhật lịch hẹn hay khung giờ riêng. Hàm isFree ở mục 2 đọc các buổi nghỉ trạng thái APPROVED mỗi khi tính giờ trống, nên ngay sau khi Admin duyệt, buổi nghỉ biến mất khỏi danh sách giờ khách đặt được, kể cả khi khách đặt qua chatbot. Tương tự, khi Admin sửa giờ làm của bác sĩ, hệ thống từ chối lưu nếu còn lịch hẹn sắp tới nằm ngoài giờ làm mới và liệt kê các lịch hẹn đó.
### Giao diện
!SHOT Cổng bác sĩ: lịch làm việc theo tuần và form đăng ký lịch nghỉ
!SHOT Trang Admin: danh sách yêu cầu nghỉ kèm cảnh báo, nút Duyệt và Từ chối
## Triển khai hệ thống
### Mô hình triển khai
Hệ thống được triển khai trên Internet bằng các dịch vụ đám mây có gói miễn phí. Một Web Service trên Render chạy Node.js, vừa cung cấp REST API và Socket.IO, vừa phục vụ giao diện React đã build trên cùng tên miền; nhờ vậy cookie phiên đăng nhập là cookie cùng trang và không vướng giới hạn CORS. Cơ sở dữ liệu MySQL đặt trên Aiven, kết nối qua SSL. Các chức năng đăng nhập, trợ lý ảo, thanh toán, lưu ảnh và gửi email dùng dịch vụ bên ngoài.
!FIG ../../phan-tich-thiet-ke/trien-khai/TrienKhai-PetCare.png | Sơ đồ triển khai hệ thống PetCare Clinic
!TABLE Các thành phần triển khai
| Thành phần | Nơi chạy | Giới hạn gói miễn phí |
| Backend và giao diện | Render (Web Service, khu vực Singapore) | 512 MB RAM, 0,1 CPU; ngủ sau 15 phút không có truy cập, lần mở sau chờ 30–60 giây |
| Cơ sở dữ liệu MySQL | Aiven | 1 GB RAM, 1 GB dung lượng; có thể tự tắt khi lâu không dùng |
| Lưu ảnh | Cloudinary | Khoảng 25 GB mỗi tháng; ổ đĩa của Render bị xóa mỗi lần deploy nên ảnh phải lưu ở ngoài |
| Gửi email | Brevo | 300 email mỗi ngày; Render bản miễn phí chặn cổng SMTP nên không gửi trực tiếp qua Gmail |
| Thanh toán QR | SePay, tài khoản MB Bank | 50 giao dịch tiền vào mỗi tháng |
| Giữ server hoạt động | UptimeRobot | Kiểm tra 5 phút một lần |
| Quản lý mã nguồn | GitHub, nhánh main | Render tự build khi có commit mới |
### Quy trình triển khai
- Bước 1: Tạo dịch vụ MySQL trên Aiven, tải chứng chỉ CA (ca.pem) để kết nối qua SSL, rồi chạy script initDb.js từ máy cá nhân để tạo cơ sở dữ liệu và các bảng.
- Bước 2: Tạo tài khoản Brevo (gửi email), Cloudinary (lưu ảnh), SePay (thanh toán) và lấy khóa API của từng dịch vụ.
- Bước 3: Đẩy mã nguồn lên GitHub, nhánh main.
- Bước 4: Tạo Web Service trên Render từ repo GitHub: lệnh build npm run build, lệnh chạy npm start, đường dẫn kiểm tra sức khỏe /health.
- Bước 5: Khai báo biến môi trường trên Render và thêm tệp bí mật ca.pem (Render đặt tại /etc/secrets/ca.pem).
- Bước 6: Khai báo tên miền của Render với Google Cloud (Authorized JavaScript origins) để nút đăng nhập Google hoạt động.
- Bước 7: Khai báo địa chỉ webhook trên SePay và tạo monitor trên UptimeRobot.
Sau lần đầu, mỗi khi có commit mới trên nhánh main, Render tự build và triển khai lại trong khoảng 3–5 phút. Trong lúc đó bản cũ vẫn phục vụ người dùng; Render chỉ chuyển sang bản mới khi đường dẫn /health trả về thành công. Khi bản cập nhật có thêm bảng mới, chạy lại initDb.js trước khi đẩy code; script chỉ tạo bảng còn thiếu, không xóa dữ liệu đang có.
### Cấu hình môi trường
Toàn bộ khóa và mật khẩu được khai báo trong mục Environment của Render, không đưa vào mã nguồn hay kho Git. Máy chủ từ chối khởi động nếu JWT_SECRET ngắn hơn 32 ký tự. Bảng dưới đây chỉ liệt kê tên biến, không ghi giá trị thật.
!TABLE Các biến môi trường chính khi triển khai
| Nhóm | Biến | Dùng cho |
| Ứng dụng | NODE_ENV, FRONTEND_URL, CORS_ORIGINS | Chế độ chạy, địa chỉ giao diện, các frontend khác được phép gọi API |
| Cơ sở dữ liệu | DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSL, DB_SSL_CA_FILE | Kết nối Aiven MySQL qua SSL |
| Đăng nhập | GOOGLE_CLIENT_ID, VITE_GOOGLE_CLIENT_ID, JWT_SECRET, JWT_EXPIRATION_DAYS, COOKIE_SECURE, COOKIE_SAMESITE, ADMIN_EMAIL | Xác minh Google ID token, ký JWT, cookie phiên, tài khoản Admin đầu tiên |
| Email | MAIL_PROVIDER, BREVO_API_KEY, MAIL_FROM_EMAIL, MAIL_FROM_NAME | Gửi email qua Brevo |
| Lưu ảnh | UPLOAD_PROVIDER, CLOUDINARY_URL | Lưu ảnh lên Cloudinary |
| Trợ lý ảo | GEMINI_API_KEY, GEMINI_MODEL, GEMINI_TIMEOUT_MS | Gọi Google Gemini |
| Thanh toán | PAYMENT_PROVIDER, SEPAY_ACCOUNT_NUMBER, SEPAY_BANK, SEPAY_ACCOUNT_NAME, SEPAY_API_TOKEN, SEPAY_WEBHOOK_API_KEY | Tạo mã QR, xác thực webhook, tra cứu giao dịch |
| Vận hành | CHAT_STAFF_WAIT_MS, CLINIC_HOTLINE | Thời gian chờ nhân viên trong chat, số hotline |
Máy chủ đặt ở Singapore nhưng tự chạy theo múi giờ Asia/Ho_Chi_Minh và MySQL theo +07:00, nên giờ hẹn và giờ làm việc không bị lệch.
### Tích hợp dịch vụ bên ngoài sau khi triển khai
- Google: thêm địa chỉ https://<tên miền>.onrender.com vào Authorized JavaScript origins. Ứng dụng Google đang ở chế độ Testing nên chỉ các Gmail có trong danh sách Test users (tối đa 100) đăng nhập được; muốn mở cho mọi người cần công khai ứng dụng kèm trang chính sách bảo mật.
- SePay: khai báo webhook https://<tên miền>.onrender.com/api/payments/sepay-webhook, phương thức xác thực API Key trùng với SEPAY_WEBHOOK_API_KEY.
- UptimeRobot: tạo monitor HTTP(s) gọi https://<tên miền>.onrender.com/health/db mỗi 5 phút. Đường dẫn này chạy câu SELECT 1 trên MySQL, nên vừa giữ máy chủ Render không ngủ vừa giữ dịch vụ Aiven hoạt động; nếu cơ sở dữ liệu lỗi, trang trả mã 503 và UptimeRobot gửi email cảnh báo.
### Kiểm thử sau triển khai
Sau khi triển khai, nhóm kiểm tra lần lượt các hạng mục dưới đây. Riêng webhook thanh toán được kiểm tra bằng cách giả lập lời gọi của SePay từ máy cá nhân:
```
curl -X POST https://<tên miền>.onrender.com/api/payments/sepay-webhook \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Apikey <SEPAY_WEBHOOK_API_KEY>' \
  -d '{"id":1,"transferType":"in","transferAmount":1000,"content":"kiem tra","referenceCode":"CHECK"}'

# Kết quả đúng: {"success":true,"handled":false,"reason":"no payment code"}
# (máy chủ đã nhận và xác thực được; giao dịch thử không có mã TC… nên được bỏ qua)
```
!TABLE Các hạng mục kiểm tra sau triển khai
| Hạng mục | Cách kiểm tra | Kết quả mong đợi |
| Máy chủ | Mở /health và /health/db | Trả về trạng thái thành công |
| Đăng nhập | Đăng nhập bằng Gmail có trong Test users | Vào được trang theo vai trò |
| Đặt lịch | Đặt một lịch hẹn thanh toán tại quầy | Lịch hẹn được tạo, nhận email xác nhận |
| Thanh toán | Đặt lịch online, quét mã QR và chuyển khoản số tiền nhỏ | Lịch hẹn tự chuyển sang Đã thanh toán sau vài giây |
| Tải ảnh | Đổi ảnh đại diện, sau đó deploy lại | Ảnh vẫn còn (đã lưu trên Cloudinary) |
| Trợ lý ảo | Hỏi giá một dịch vụ, nhắn yêu cầu đặt lịch | Trả lời đúng giá trong cơ sở dữ liệu, hiện thẻ đặt lịch |
| Giữ hoạt động | Xem monitor trên UptimeRobot | Trạng thái Up |
### Giao diện
!SHOT Trang quản lý Web Service trên Render: log triển khai báo "Your service is live"
!SHOT Monitor trên UptimeRobot ở trạng thái Up
# TỔNG KẾT
## Kết luận
### Kết quả đạt được
Sau quá trình phân tích, thiết kế và triển khai, đề tài đã xây dựng thành công hệ thống PetCare Clinic, đáp ứng các nghiệp vụ chính của một phòng khám thú y và đang chạy trên Internet. Các kết quả đạt được bao gồm:
- Website có giao diện thân thiện, dùng tốt trên máy tính và điện thoại, hỗ trợ nền sáng và nền tối. Khách tìm dịch vụ, xem giá, đọc đánh giá và bài viết mà không cần đăng nhập.
- Xác thực bằng tài khoản Google và phân quyền bốn vai trò: khách hàng, bác sĩ, y tá, Admin. Phiên đăng nhập lưu dạng mã băm, bị thu hồi ngay khi tài khoản bị khóa hoặc đổi vai trò.
- Đặt lịch theo khung giờ trống: hệ thống tự tính giờ có bác sĩ rảnh suốt thời lượng dịch vụ dựa trên giờ làm, lịch nghỉ đã duyệt và lịch hẹn hiện có; giao dịch MySQL ngăn hai khách đặt trùng giờ.
- Thanh toán QR tự xác nhận qua webhook SePay: tiền vào tài khoản là lịch hẹn chuyển sang Đã thanh toán, khách nhận email, y tá không phải đối soát tay.
- Đặt lịch qua chatbot: khách đặt lịch bằng câu nói tự nhiên, Gemini rút thông tin, máy chủ dẫn từng bước và dùng chung lõi kiểm tra trùng giờ với form web.
- Đăng ký và duyệt lịch nghỉ theo quy định một buổi mỗi tuần, có cảnh báo cho Admin; buổi nghỉ đã duyệt tự động bị loại khỏi giờ trống.
- Quy trình khám khép kín: y tá check-in, bác sĩ ghi hồ sơ bệnh án, khách nhận email kết quả và đánh giá dịch vụ.
- Backend phân lớp với hơn 100 đường dẫn API có tài liệu Swagger; kịch bản kiểm thử tự động chạy hơn 120 phép kiểm tra trên các luồng chính với cơ sở dữ liệu thật.
### Những điểm hạn chế
- Hệ thống chạy trên các gói miễn phí nên bị giới hạn: máy chủ Render ngủ sau 15 phút không có truy cập (lần mở sau chờ 30–60 giây, đã giảm bằng UptimeRobot); Aiven có thể tự tắt cơ sở dữ liệu khi lâu không dùng; SePay chỉ nhận 50 giao dịch tiền vào mỗi tháng; trợ lý ảo có thể tạm bận khi hết lượt gọi Gemini.
- Ứng dụng Google đang ở chế độ Testing nên chỉ tối đa 100 Gmail được thêm vào danh sách mới đăng nhập được.
- Email gửi qua Brevo từ địa chỉ Gmail dễ bị xếp vào thư mục Spam do chưa có tên miền riêng đã xác minh.
- Giao diện web hỏi lại API định kỳ để nhận tin nhắn và thông báo, chưa dùng kết nối Socket.IO mà backend đã hỗ trợ, nên tin nhắn đến chậm vài giây.
- Hoàn tiền chưa tự động: khi khách hủy lịch đã thanh toán, phòng khám phải chuyển trả thủ công.
- Đăng nhập chỉ hỗ trợ tài khoản Google.
- Trợ lý ảo không tư vấn triệu chứng; câu hỏi chuyên môn được chuyển cho nhân viên nên ngoài giờ làm việc khách phải chờ.
- Hệ thống phục vụ một phòng khám, chưa hỗ trợ nhiều chi nhánh.
- Chưa có kiểm thử đơn vị cho từng hàm và chưa kiểm thử tải với nhiều người dùng đồng thời.
## Hướng phát triển trong tương lai
- Nhắc lịch tự động: gửi email hoặc thông báo nhắc lịch hẹn trước một ngày, nhắc tiêm phòng và tái khám theo hồ sơ bệnh án.
- Sổ tiêm điện tử: lưu mũi tiêm, loại vắc xin, ngày tiêm kế tiếp cho từng thú cưng.
- Chuyển phần chat và chuông thông báo trên giao diện sang Socket.IO để tin nhắn đến ngay.
- Hoàn tiền tự động qua API của cổng thanh toán khi khách hủy lịch đã thanh toán.
- Thêm đăng nhập bằng số điện thoại (mã OTP) cho khách không dùng Google.
- Cho trợ lý ảo đọc lịch sử khám để nhắc chủ nuôi các việc cần làm, giữ nguyên quy tắc không chẩn đoán.
- Xây dựng ứng dụng di động dùng chung backend và API hiện có.
- Bổ sung báo cáo doanh thu theo dịch vụ, theo bác sĩ, tỉ lệ khách không đến, tỉ lệ đặt lịch qua chatbot.
- Chuyển sang hạ tầng trả phí khi lượng khách tăng để máy chủ không bị ngủ, sao lưu cơ sở dữ liệu định kỳ và kiểm thử tải.
- Gắn tên miền riêng cho website và email, công khai ứng dụng Google để mọi người dùng Gmail đều đăng nhập được.
# TÀI LIỆU THAM KHẢO
!PLAIN [1] Trần Đình Quế. Phân tích và thiết kế hệ thống thông tin. Học viện Công nghệ Bưu chính Viễn thông, 2018.
!PLAIN [2] "React – The library for web and native user interfaces". [Online]. Available: https://react.dev/
!PLAIN [3] "TanStack Start Documentation". [Online]. Available: https://tanstack.com/start/latest
!PLAIN [4] "TanStack Query Documentation". [Online]. Available: https://tanstack.com/query/latest
!PLAIN [5] "Tailwind CSS Documentation". [Online]. Available: https://tailwindcss.com/docs
!PLAIN [6] "TypeScript Documentation". [Online]. Available: https://www.typescriptlang.org/docs/
!PLAIN [7] "Node.js Documentation". [Online]. Available: https://nodejs.org/docs/latest/api/
!PLAIN [8] "Express – Node.js web application framework". [Online]. Available: https://expressjs.com/
!PLAIN [9] "MySQL 8.0 Reference Manual". [Online]. Available: https://dev.mysql.com/doc/refman/8.0/en/
!PLAIN [10] "Socket.IO Documentation". [Online]. Available: https://socket.io/docs/v4/
!PLAIN [11] "Sign In With Google for Web". Google for Developers. [Online]. Available: https://developers.google.com/identity/gsi/web
!PLAIN [12] M. Jones, J. Bradley, N. Sakimura. "JSON Web Token (JWT)", RFC 7519, 2015. [Online]. Available: https://www.rfc-editor.org/rfc/rfc7519
!PLAIN [13] "Function calling with the Gemini API". Google AI for Developers. [Online]. Available: https://ai.google.dev/gemini-api/docs/function-calling
!PLAIN [14] "Tài liệu SePay". [Online]. Available: https://docs.sepay.vn/
!PLAIN [15] "Tài liệu payOS". [Online]. Available: https://payos.vn/docs/
!PLAIN [16] "Cloudinary Documentation". [Online]. Available: https://cloudinary.com/documentation
!PLAIN [17] "Render Documentation". [Online]. Available: https://render.com/docs
!PLAIN [18] "PlantUML". [Online]. Available: https://plantuml.com/
