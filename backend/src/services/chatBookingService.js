// Đặt lịch qua chatbot.
// Gemini chỉ rút thông tin từ câu chữ của khách (dịch vụ, tên bé, ngày, giờ). Server điều khiển từng bước, lưu bản nháp ở
// conversations.booking_draft và kiểm tra lại mọi giá trị (bé thuộc khách, giờ còn trống, bác sĩ rảnh) trước khi hiện thẻ tiếp theo.
// Bước cuối gọi đúng AppointmentService.book của form web, nên lịch đặt qua chat là một lịch hẹn bình thường
// (QR, email, thông báo, "Lịch hẹn của tôi").
import { env } from '../config/env.js';
import { ChatModel } from '../models/chatModel.js';
import { PetModel } from '../models/petModel.js';
import { ServiceModel } from '../models/serviceModel.js';
import { UserModel } from '../models/userModel.js';
import { AppointmentModel } from '../models/appointmentModel.js';
import { AvailabilityService } from './availabilityService.js';
import { AppointmentService, PHONE_REGEX, loadServices } from './appointmentService.js';
import { PaymentService } from './paymentService.js';
import { post } from './chatMessaging.js';
import { HttpError, badRequest, conflict, forbidden } from '../utils/httpError.js';
import { CLINIC_CLOSED_MESSAGE, CLINIC_WORKDAYS, addDays, isClinicWorkday, isValidDateStr, isValidTimeStr, timeToMinutes, todayStr, weekdayOf } from '../utils/time.js';

const MAX_DAYS_AHEAD = 60;
// Thứ phòng khám nghỉ (thứ Bảy, Chủ nhật), suy ra từ CLINIC_WORKDAYS; gửi xuống thẻ chọn ngày của chatbot.
const CLOSED_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7].filter((w) => !CLINIC_WORKDAYS.includes(w));
const PAYMENT_LABEL = { ONLINE: 'Thanh toán online (QR)', COUNTER: 'Thanh toán tại quầy' };

const EMPTY_DRAFT = {
  quick: false, // true: đặt nhanh từ câu gõ (tự chọn dịch vụ mặc định, bác sĩ, thanh toán tại quầy, đặt luôn không cần xác nhận)
  step: null,
  serviceIds: [],
  petId: null,
  date: null,
  startTime: null,
  doctorId: null,
  preferredDoctorId: null, // khách nói muốn khám với bác sĩ cụ thể: chỉ đặt với bác sĩ này
  paymentMethod: null,
  phone: null,
  address: null,
  note: null,
  appointmentId: null,
};

// Thẻ "Sửa": xóa trường được chọn. Giờ và bác sĩ luôn được kiểm tra lại ở advance() nên không cần xóa dây chuyền.
const EDIT_FIELDS = {
  services: ['serviceIds', 'startTime', 'doctorId'],
  pet: ['petId'],
  date: ['date', 'startTime', 'doctorId'],
  slot: ['startTime', 'doctorId'],
  doctor: ['doctorId', 'preferredDoctorId'],
  payment: ['paymentMethod'],
  contact: ['phone', 'address'],
};

const money = (n) => `${Number(n).toLocaleString('vi-VN')}đ`;
const viDate = (d) => {
  const [y, m, day] = d.split('-');
  const wd = weekdayOf(d);
  return `${wd === 7 ? 'Chủ nhật' : `Thứ ${wd + 1}`}, ${day}/${m}/${y}`;
};
const normalize = (s) =>
  (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .trim();
const uniqueIds = (ids) => [...new Set((Array.isArray(ids) ? ids : []).map(Number).filter((n) => Number.isInteger(n) && n > 0))];

export function readDraft(conv) {
  const raw = conv?.booking_draft;
  if (!raw) return null;
  const d = typeof raw === 'string' ? JSON.parse(raw) : raw;
  return { ...EMPTY_DRAFT, ...d };
}

// Lỗi ngày khách chọn hoặc gõ; null nếu hợp lệ.
function dateError(date) {
  if (!isValidDateStr(date)) return 'Ngày không hợp lệ.';
  const today = todayStr();
  if (date < today) return `Ngày ${viDate(date)} đã qua.`;
  if (date > addDays(today, MAX_DAYS_AHEAD)) return `Chỉ đặt được lịch trong vòng ${MAX_DAYS_AHEAD} ngày tới.`;
  if (!isClinicWorkday(date)) return `${viDate(date)} phòng khám nghỉ. ${CLINIC_CLOSED_MESSAGE}.`;
  return null;
}

// Tên bé khách gõ → các bé khớp trong danh sách của chính khách (khớp đúng tên trước, sau đó khớp một phần).
function matchPets(pets, name) {
  const n = normalize(name).replace(/^(be|con|em)\s+/, '');
  if (!n) return [];
  const exact = pets.filter((p) => normalize(p.name) === n);
  if (exact.length) return exact;
  return pets.filter((p) => normalize(p.name).includes(n) || n.includes(normalize(p.name)));
}

// Giờ trống gần giờ khách muốn nhất.
const nearestSlots = (slots, time, n = 3) =>
  [...slots]
    .sort((a, b) => Math.abs(timeToMinutes(a.time) - timeToMinutes(time)) - Math.abs(timeToMinutes(b.time) - timeToMinutes(time)))
    .slice(0, n)
    .map((s) => s.time)
    .sort();

const petCard = (p) => ({ id: p.id, name: p.name, species: p.species, breed: p.breed, avatarUrl: p.avatar_url });
const doctorCard = (d) => ({ id: d.id, name: d.full_name, avatarUrl: d.avatar_url, experienceYears: d.experience_years });

// Mỗi lượt xử lý (một tin nhắn hoặc một lần bấm nút) gom các tin đã gửi để trả về cho API.
function context(conv, user) {
  return { conv, user, out: [], draft: undefined };
}

async function say(ctx, text, meta) {
  const msg = await post(ctx.conv.id, 'BOT', text, { meta });
  ctx.out.push(msg);
  return msg;
}

async function echo(ctx, text, action) {
  const msg = await post(ctx.conv.id, 'USER', text, { senderId: ctx.user.id, meta: { action } });
  ctx.out.push(msg);
}

async function save(ctx, d) {
  ctx.draft = d;
  await ChatModel.setBookingDraft(ctx.conv.id, d);
}

// Lưu bản nháp ở bước step và hiện thẻ tương ứng. notes: các câu báo trước (ví dụ "giờ 15:00 đã kín").
async function card(ctx, d, step, text, data, notes) {
  d.step = step;
  await save(ctx, d);
  return say(ctx, [...notes, text].join('\n'), { type: step, ...data });
}

// Tìm bước còn thiếu đầu tiên, kiểm tra lại các giá trị đã có rồi hiện thẻ của bước đó.
async function advance(ctx, d, notes = [], { petCandidates } = {}) {
  const { user } = ctx;

  // 1. Dịch vụ
  let svc = null;
  if (d.serviceIds.length) {
    try {
      svc = await loadServices(d.serviceIds);
    } catch (err) {
      notes.push(err.message);
      d.serviceIds = [];
    }
  }
  if (!svc && d.quick) {
    // Đặt nhanh: khách không nói dịch vụ thì dùng dịch vụ mặc định.
    const n = normalize(env.chatDefaultService);
    const def = (await ServiceModel.search({})).find((s) => normalize(s.name) === n);
    if (def) {
      d.serviceIds = [def.id];
      svc = await loadServices(d.serviceIds);
    }
  }
  if (!svc) {
    const catalog = await ServiceModel.search({});
    return card(ctx, d, 'pick_services', 'Bạn muốn đặt dịch vụ nào? Có thể chọn nhiều dịch vụ.', {
      services: catalog.map((s) => ({
        id: s.id, name: s.name, categoryName: s.category_name, price: s.price, durationMinutes: s.duration_minutes, imageUrl: s.image_url,
      })),
      selected: [],
    }, notes);
  }

  // 2. Thú cưng (phải thuộc khách đang chat)
  const pets = await PetModel.listByOwner(user.id);
  let pet = d.petId ? pets.find((p) => p.id === d.petId) : null;
  if (d.petId && !pet) d.petId = null;
  if (!pet && pets.length === 1 && !petCandidates) {
    pet = pets[0];
    d.petId = pet.id;
  }
  if (!pet) {
    if (!pets.length) {
      d.step = 'no_pet';
      await save(ctx, d);
      return say(ctx, [...notes, 'Bạn chưa có thú cưng nào trong tài khoản. Vui lòng thêm thú cưng ở mục "Thú cưng của tôi" rồi quay lại đặt lịch nhé.'].join('\n'), {
        type: 'no_pet', link: '/thu-cung',
      });
    }
    const list = petCandidates?.length ? petCandidates : pets;
    return card(ctx, d, 'pick_pet', 'Bạn muốn đặt lịch cho bé nào?', { pets: list.map(petCard) }, notes);
  }

  // 3. Ngày khám
  if (d.date) {
    const err = dateError(d.date);
    if (err) {
      notes.push(err);
      d.date = null;
    }
  }
  if (!d.date) {
    return card(ctx, d, 'pick_date', `Bạn muốn khám cho bé ${pet.name} vào ngày nào?`, {
      minDate: todayStr(), maxDate: addDays(todayStr(), MAX_DAYS_AHEAD), closedWeekdays: CLOSED_WEEKDAYS,
    }, notes);
  }

  // 4. Giờ khám: chỉ các giờ còn bác sĩ rảnh suốt thời lượng dịch vụ và bé chưa có lịch khác.
  let slots = await AvailabilityService.availableSlots(d.date, svc.totalDuration, { petId: pet.id });
  let preferred = null;
  if (d.preferredDoctorId) {
    // Khách muốn bác sĩ cụ thể: chỉ giữ các giờ bác sĩ đó còn trống.
    const { doctors: docs, freeTimes } = await AvailabilityService.freeTimesByDoctor(d.date, svc.totalDuration, [d.preferredDoctorId]);
    preferred = docs[0] || null;
    const own = new Set(freeTimes.get(d.preferredDoctorId) || []);
    slots = slots.filter((s) => own.has(s.time)).map((s) => ({ ...s, doctorCount: 1 }));
    if (!slots.length) {
      notes.push(`Bác sĩ ${preferred?.full_name || ''} không còn giờ trống ${viDate(d.date)}. Bạn chọn ngày khác, hoặc nhắn "bác sĩ nào cũng được".`);
      d.date = null;
      d.startTime = null;
      d.doctorId = null;
      return advance(ctx, d, notes);
    }
  }
  if (!slots.length) {
    notes.push(`${viDate(d.date)} không còn giờ trống cho các dịch vụ đã chọn (${svc.totalDuration} phút). Bạn chọn ngày khác nhé.`);
    d.date = null;
    d.startTime = null;
    d.doctorId = null;
    return advance(ctx, d, notes);
  }
  let suggested = [];
  if (d.startTime && !slots.some((s) => s.time === d.startTime)) {
    suggested = nearestSlots(slots, d.startTime);
    notes.push(`Giờ ${d.startTime} ngày ${viDate(d.date)} ${preferred ? `bác sĩ ${preferred.full_name} ` : ''}không còn trống. Giờ gần nhất còn trống: ${suggested.join(', ')}.`);
    d.startTime = null;
    d.doctorId = null;
  }
  if (!d.startTime) {
    return card(ctx, d, 'pick_slot', `Các giờ còn trống ngày ${viDate(d.date)}${preferred ? ` của bác sĩ ${preferred.full_name}` : ''} (dịch vụ kéo dài ${svc.totalDuration} phút):`, {
      date: d.date, totalDuration: svc.totalDuration, slots, suggested,
    }, notes);
  }

  // 5. Bác sĩ rảnh suốt khoảng thời gian
  const doctors = await AvailabilityService.freeDoctors(d.date, d.startTime, svc.totalDuration);
  if (!doctors.length) {
    notes.push(`Giờ ${d.startTime} vừa hết bác sĩ trống, bạn chọn giờ khác nhé.`);
    d.startTime = null;
    d.doctorId = null;
    return advance(ctx, d, notes);
  }
  const doctor = d.doctorId ? doctors.find((x) => x.id === d.doctorId) : null;
  if (d.doctorId && !doctor) {
    notes.push('Bác sĩ đã chọn không còn trống giờ này, bạn chọn bác sĩ khác nhé.');
    d.doctorId = null;
  }
  if (!doctor && d.preferredDoctorId && doctors.some((x) => x.id === d.preferredDoctorId)) {
    d.doctorId = d.preferredDoctorId;
    return advance(ctx, d, notes);
  }
  if (!doctor && d.quick) {
    // Đặt nhanh: chọn bác sĩ trống giờ này và có ít ca nhất trong ngày (chia đều cho các bác sĩ).
    const busyCount = (await AppointmentModel.activeByDoctorsOnDate(doctors.map((x) => x.id), d.date))
      .reduce((m, a) => m.set(a.doctor_id, (m.get(a.doctor_id) || 0) + 1), new Map());
    const auto = [...doctors].sort((a, b) => (busyCount.get(a.id) || 0) - (busyCount.get(b.id) || 0))[0];
    d.doctorId = auto.id;
    return advance(ctx, d, notes);
  }
  if (!doctor) {
    return card(ctx, d, 'pick_doctor', `Các bác sĩ còn trống lúc ${d.startTime} ngày ${viDate(d.date)}:`, {
      date: d.date, startTime: d.startTime, doctors: doctors.map(doctorCard),
    }, notes);
  }

  // 6. Phương thức thanh toán
  const onlineReady = PaymentService.isConfigured();
  if (d.paymentMethod === 'ONLINE' && !onlineReady) {
    notes.push('Hiện chưa thanh toán online được.');
    d.paymentMethod = null;
  }
  if (!d.paymentMethod && d.quick) d.paymentMethod = 'COUNTER';
  if (!d.paymentMethod) {
    const options = (onlineReady ? ['ONLINE', 'COUNTER'] : ['COUNTER']).map((value) => ({ value, label: PAYMENT_LABEL[value] }));
    return card(ctx, d, 'pick_payment', 'Bạn muốn thanh toán bằng cách nào?', { options }, notes);
  }

  // 7. Liên hệ: lần đặt lịch đầu tiên bắt buộc có số điện thoại và địa chỉ (giống form web).
  const fresh = await UserModel.findById(user.id);
  const phone = (d.phone || fresh.phone || '').trim();
  const address = (d.address || fresh.address || '').trim();
  if (!phone || !address || !PHONE_REGEX.test(phone)) {
    return card(ctx, d, 'need_contact', 'Lần đầu đặt lịch, bạn vui lòng bổ sung số điện thoại và địa chỉ liên hệ.', {
      phone: phone || null, address: address || null,
    }, notes);
  }

  // 8. Đặt nhanh: đặt luôn, không cần bấm Xác nhận. Đặt thường: hiện tóm tắt để khách xác nhận.
  if (d.quick) {
    d.step = 'summary';
    return confirm(ctx, d, notes);
  }
  return card(ctx, d, 'summary', 'Bạn kiểm tra lại thông tin lịch hẹn rồi bấm Xác nhận nhé.', {
    services: svc.services.map((s) => ({ id: s.id, name: s.name, price: s.price, durationMinutes: s.duration_minutes })),
    pet: petCard(pet),
    date: d.date,
    startTime: d.startTime,
    totalDuration: svc.totalDuration,
    doctor: doctorCard(doctor),
    paymentMethod: d.paymentMethod,
    paymentLabel: PAYMENT_LABEL[d.paymentMethod],
    phone,
    address,
    note: d.note,
    totalAmount: svc.totalAmount,
  }, notes);
}

async function bookedCard(ctx, appointment, { notes = [], quick = false } = {}) {
  await save(ctx, null);
  const paid = appointment.payment_status === 'PAID';
  const services = appointment.services?.map((s) => s.service_name).join(', ');
  const lines = [
    ...notes,
    `Đặt lịch thành công! Mã lịch hẹn #${appointment.id}:`,
    `• Bé ${appointment.pet_name}`,
    `• ${appointment.start_at.slice(11, 16)} ${viDate(appointment.start_at.slice(0, 10))}`,
    ...(services ? [`• Dịch vụ: ${services}${appointment.total_amount ? ` (${money(appointment.total_amount)})` : ''}`] : []),
    `• Bác sĩ ${appointment.doctor_name}`,
    paid ? '• Phòng khám đã nhận được thanh toán.' : '• Thanh toán tại quầy khi đến khám.',
    quick ? 'Muốn đổi dịch vụ, giờ hay bác sĩ, bạn bấm "Hủy lịch này" rồi nhắn lại, hoặc bấm "Đặt lịch" để tự chọn từng bước.' : 'Email xác nhận đã được gửi tới bạn.',
  ];
  return say(ctx, lines.join('\n'), {
    type: 'booked', appointmentId: appointment.id, paymentStatus: appointment.payment_status, link: `/lich-hen/${appointment.id}`,
    canCancel: appointment.status === 'BOOKED',
  });
}

async function confirm(ctx, d, notes = []) {
  if (d.step !== 'summary') throw badRequest('Vui lòng hoàn tất các bước trước khi xác nhận');
  let detail;
  try {
    detail = await AppointmentService.book(
      ctx.user,
      {
        petId: d.petId, serviceIds: d.serviceIds, date: d.date, startTime: d.startTime, doctorId: d.doctorId,
        paymentMethod: d.paymentMethod, phone: d.phone, address: d.address, note: d.note,
      },
      { source: 'CHAT' },
    );
  } catch (err) {
    // Có người vừa đặt mất giờ đó hoặc dữ liệu không còn hợp lệ: báo lý do và quay lại bước cần chọn lại.
    if (err instanceof HttpError && (err.status === 409 || err.status === 400)) {
      if (err.status === 409) {
        d.startTime = null;
        d.doctorId = null;
      } else {
        // Dữ liệu không hợp lệ: tắt đặt nhanh để khách xem tóm tắt và tự sửa (tránh đặt lại liên tục).
        d.quick = false;
      }
      return advance(ctx, d, [...notes, err.message]);
    }
    throw err;
  }

  if (d.paymentMethod === 'COUNTER') return bookedCard(ctx, detail, { notes, quick: d.quick });

  let qr;
  try {
    qr = await PaymentService.createQr(detail, 'ONLINE');
  } catch (err) {
    console.error('[chat-booking] Không tạo được mã QR:', err.message);
    await AppointmentService.discardUnpaid(ctx.user, detail.id).catch(() => {});
    d.paymentMethod = null;
    return advance(ctx, d, ['Chưa tạo được mã QR thanh toán, bạn thử lại hoặc chọn thanh toán tại quầy nhé.']);
  }
  d.step = 'paying';
  d.appointmentId = detail.id;
  await save(ctx, d);
  return say(
    ctx,
    `Vui lòng quét mã QR để thanh toán ${money(detail.total_amount)}. Lịch hẹn #${detail.id} được giữ khi phòng khám nhận được tiền; đóng mã QR khi chưa thanh toán thì lịch sẽ bị bỏ.`,
    { type: 'payment_qr', appointmentId: detail.id, ...qr },
  );
}

// Hỏi trạng thái thanh toán của lịch đang chờ QR. Đã trả tiền thì hiện thẻ đặt lịch thành công.
async function checkPayment(ctx, d) {
  if (d.step !== 'paying' || !d.appointmentId) throw badRequest('Không có lịch hẹn nào đang chờ thanh toán');
  let a = await AppointmentModel.findById(d.appointmentId);
  if (!a || a.user_id !== ctx.user.id) {
    await save(ctx, null);
    throw badRequest('Lịch hẹn chờ thanh toán không còn tồn tại');
  }
  if (a.payment_status === 'UNPAID') {
    await PaymentService.syncWithProvider(a.id);
    a = await AppointmentModel.findById(a.id);
  }
  if (a.payment_status === 'PAID') await bookedCard(ctx, a);
  else ctx.draft = d;
  return a.payment_status;
}

async function cancel(ctx, d) {
  if (d?.step === 'paying' && d.appointmentId) {
    try {
      await AppointmentService.discardUnpaid(ctx.user, d.appointmentId);
    } catch (err) {
      // Phòng khám đã nhận được tiền: giữ lịch hẹn.
      if (err instanceof HttpError && err.status === 409) {
        const a = await AppointmentModel.findById(d.appointmentId);
        return bookedCard(ctx, a);
      }
      if (!(err instanceof HttpError && [400, 404].includes(err.status))) throw err;
    }
  }
  await save(ctx, null);
  return say(ctx, 'Đã hủy việc đặt lịch. Bạn cần gì thêm cứ nhắn cho mình nhé.', { type: 'booking_cancelled' });
}

// Chỉ khách hàng đã đăng nhập mới đặt lịch được (thú cưng gắn với tài khoản).
async function ensureCustomer(ctx) {
  if (!ctx.user) {
    await say(ctx, 'Để đặt lịch qua chat, vui lòng đăng nhập rồi nhắn lại nhé.', { requireLogin: true });
    return false;
  }
  if (ctx.user.role !== 'CUSTOMER') {
    await say(ctx, 'Chỉ tài khoản khách hàng mới đặt lịch qua chatbot được.');
    return false;
  }
  return true;
}

// Chống bấm đúp (ví dụ bấm Xác nhận hai lần): mỗi hội thoại xử lý một thao tác đặt lịch một lúc.
const busy = new Set();
async function exclusive(conversationId, fn) {
  if (busy.has(conversationId)) throw conflict('Đang xử lý thao tác trước, vui lòng chờ giây lát');
  busy.add(conversationId);
  try {
    return await fn();
  } finally {
    busy.delete(conversationId);
  }
}

export const ChatBookingService = {
  readDraft,

  // Gemini gọi công cụ startBooking. hints: { serviceIds, petName, date, time, note, stop }.
  // Trả về các tin đã gửi.
  async handleIntent(conv, user, hints = {}) {
    const ctx = context(conv, user);
    if (!(await ensureCustomer(ctx))) return ctx.out;
    return exclusive(conv.id, async () => {
      const current = readDraft(await ChatModel.findConversation(conv.id));
      if (hints.stop) {
        if (current) await cancel(ctx, current);
        else await say(ctx, 'Không có lịch nào đang đặt dở. Bạn cần gì thêm cứ nhắn cho mình nhé.');
        return ctx.out;
      }
      if (current?.step === 'paying') {
        await say(ctx, `Lịch hẹn #${current.appointmentId} đang chờ thanh toán. Bạn quét mã QR ở trên, hoặc bấm Hủy nếu không muốn đặt nữa.`);
        return ctx.out;
      }

      // Câu gõ bắt đầu lịch mới: đặt nhanh. Đang đặt dở bằng nút thì giữ cách đặt từng bước.
      const d = current || { ...EMPTY_DRAFT, quick: true };
      const notes = [];
      const opts = {};

      const serviceIds = uniqueIds(hints.serviceIds);
      if (serviceIds.length) {
        // Bỏ id Gemini bịa hoặc dịch vụ đã ngừng cung cấp.
        const active = await ServiceModel.findActiveByIds(serviceIds);
        if (active.length) d.serviceIds = active.map((s) => s.id);
      }

      if (hints.petName) {
        const matches = matchPets(await PetModel.listByOwner(user.id), hints.petName);
        if (matches.length === 1) d.petId = matches[0].id;
        else if (matches.length > 1) {
          d.petId = null;
          opts.petCandidates = matches;
        } else {
          notes.push(`Mình không tìm thấy bé "${hints.petName}" trong danh sách thú cưng của bạn.`);
          d.petId = null;
        }
      }

      if (hints.anyDoctor) {
        d.preferredDoctorId = null;
        d.doctorId = null;
      } else if (hints.doctorName) {
        const n = normalize(hints.doctorName).replace(/^(bac si|bs\.?)\s*/, '');
        const doc = (await UserModel.listDoctors()).find((x) => normalize(x.full_name).includes(n));
        if (doc) {
          d.preferredDoctorId = doc.id;
          d.doctorId = null;
        } else notes.push(`Phòng khám không có bác sĩ tên "${hints.doctorName}", mình sẽ chọn bác sĩ còn trống.`);
      }

      const badDate = hints.date && dateError(hints.date);
      if (badDate) notes.push(`${badDate} Bạn chọn ngày khác nhé.`);
      else if (hints.date) {
        if (d.date && hints.date !== d.date && !hints.time) {
          d.startTime = null;
          d.doctorId = null;
        }
        d.date = hints.date;
      }
      if (hints.time && isValidTimeStr(hints.time)) {
        d.startTime = hints.time;
        d.doctorId = null;
      }
      if (hints.note) d.note = String(hints.note).trim().slice(0, 500) || null;

      await advance(ctx, d, notes, opts);
      return ctx.out;
    });
  },

  // Gemini gọi công cụ cancelAppointment (khách nhắn "hủy lịch cho tôi"...). hints: { appointmentId, petName, date, reason }.
  // Chỉ một lịch khớp thì hủy luôn (giống đặt nhanh); nhiều lịch thì liệt kê để khách nói rõ lịch nào; không có thì báo.
  // Hủy bằng đúng AppointmentService.cancelByCustomer của trang web (kiểm tra lịch thuộc khách, chưa check-in, gửi email).
  async handleCancelIntent(conv, user, hints = {}) {
    const ctx = context(conv, user);
    if (!(await ensureCustomer(ctx))) return ctx.out;
    return exclusive(conv.id, async () => {
      // Lịch đang chờ QR của lần đặt dở thì để luồng đặt lịch xử lý (nút "Hủy, không đặt nữa").
      const draft = readDraft(await ChatModel.findConversation(conv.id));
      const pendingId = draft?.step === 'paying' ? draft.appointmentId : null;
      const cancellable = (await AppointmentModel.list({ userId: user.id, status: 'BOOKED' }))
        .filter((a) => a.id !== pendingId)
        .sort((a, b) => a.start_at.localeCompare(b.start_at));

      if (!cancellable.length) {
        await say(ctx, 'Bạn không có lịch hẹn nào còn hủy được (chỉ hủy được lịch chưa check-in). Bạn cần gì thêm cứ nhắn cho mình nhé.');
        return ctx.out;
      }

      let matches = cancellable;
      const notes = [];
      if (hints.appointmentId) {
        matches = matches.filter((a) => a.id === Number(hints.appointmentId));
        if (!matches.length) notes.push(`Mình không tìm thấy lịch hẹn #${hints.appointmentId} còn hủy được trong tài khoản của bạn.`);
      } else {
        if (hints.petName) {
          const pets = matchPets(await PetModel.listByOwner(user.id), hints.petName).map((p) => p.id);
          matches = matches.filter((a) => pets.includes(a.pet_id));
          if (!matches.length) notes.push(`Bé "${hints.petName}" không có lịch hẹn nào còn hủy được.`);
        }
        if (hints.date && matches.length) {
          const sameDay = matches.filter((a) => a.start_at.startsWith(hints.date));
          if (!sameDay.length) notes.push(`Không có lịch hẹn nào ${viDate(hints.date)}${hints.petName ? ` của bé ${hints.petName}` : ''}.`);
          matches = sameDay;
        }
      }

      const line = (a) => `• #${a.id}: bé ${a.pet_name}, ${a.start_at.slice(11, 16)} ${viDate(a.start_at.slice(0, 10))}, bác sĩ ${a.doctor_name}`;

      // Không khớp hoặc khớp nhiều lịch: liệt kê để khách nói rõ (khách trả lời bằng lời, Gemini gọi lại công cụ với mã lịch).
      if (matches.length !== 1) {
        const list = matches.length ? matches : cancellable;
        await say(ctx, [
          ...notes,
          matches.length ? 'Bạn có nhiều lịch hẹn khớp yêu cầu:' : 'Các lịch hẹn bạn còn hủy được:',
          ...list.slice(0, 10).map(line),
          'Bạn muốn hủy lịch nào? Nhắn mã lịch (ví dụ "hủy lịch #' + list[0].id + '") giúp mình nhé.',
        ].join('\n'));
        return ctx.out;
      }

      const a = matches[0];
      const reason = `Hủy qua chatbot${hints.reason ? `: ${hints.reason}` : ''}`;
      try {
        await AppointmentService.cancelByCustomer(user, a.id, { reason });
      } catch (err) {
        if (err instanceof HttpError && err.status < 500) {
          await say(ctx, `Không hủy được lịch hẹn #${a.id}: ${err.message}`);
          return ctx.out;
        }
        throw err;
      }
      await say(ctx, [
        `Đã hủy lịch hẹn #${a.id}:`,
        line(a).replace(/^• #\d+: /, '• '),
        ...(a.payment_status === 'PAID' ? [`Lịch này đã thanh toán, bạn liên hệ hotline ${env.clinicHotline} để được hỗ trợ hoàn tiền nhé.`] : []),
        // cancelByCustomer chỉ gửi email khi lịch đã được xác nhận (tại quầy hoặc đã thanh toán)
        ...(a.payment_method === 'COUNTER' || a.payment_status === 'PAID' ? ['Email xác nhận hủy đã được gửi tới bạn.'] : []),
        'Muốn đặt lại lịch khác, bạn cứ nhắn cho mình nhé.',
      ].join('\n'), { type: 'booking_cancelled', appointmentId: a.id });
      return ctx.out;
    });
  },

  // Khách bấm nút trên thẻ. Giá trị từ trình duyệt đều được kiểm tra lại ở server.
  async handleAction(conv, user, body = {}) {
    if (!user) throw forbidden('Vui lòng đăng nhập để đặt lịch');
    if (user.role !== 'CUSTOMER') throw forbidden('Chỉ tài khoản khách hàng mới đặt lịch được');
    if (conv.status === 'CLOSED') throw badRequest('Hội thoại đã kết thúc');
    const ctx = context(conv, user);
    const { action } = body;

    return exclusive(conv.id, async () => {
      let d = readDraft(await ChatModel.findConversation(conv.id));
      let paymentStatus;

      if (action === 'start') {
        if (d?.step === 'paying') throw badRequest('Bạn đang có lịch hẹn chờ thanh toán');
        await echo(ctx, 'Tôi muốn đặt lịch', action);
        d = { ...EMPTY_DRAFT, serviceIds: uniqueIds(body.serviceIds) };
        await advance(ctx, d);
        return { draft: ctx.draft ?? null, messages: ctx.out };
      }

      // Hủy lịch vừa đặt nhanh (nút "Hủy lịch này" trên thẻ đặt thành công). cancelByCustomer kiểm tra lịch thuộc khách.
      if (action === 'cancel_booked') {
        const id = Number(body.appointmentId);
        await echo(ctx, `Hủy lịch hẹn #${id}`, action);
        await AppointmentService.cancelByCustomer(user, id, { reason: 'Khách hủy ngay sau khi đặt qua chatbot' });
        await say(ctx, `Đã hủy lịch hẹn #${id}. Bạn có thể nhắn lại thời gian khác, hoặc bấm "Đặt lịch" để tự chọn từng bước.`, {
          type: 'booking_cancelled', appointmentId: id,
        });
        return { draft: d, messages: ctx.out };
      }

      if (!d) throw badRequest('Không có lịch nào đang đặt dở. Hãy nhắn "đặt lịch" để bắt đầu');
      if (d.step === 'paying' && !['check_payment', 'cancel'].includes(action)) {
        throw badRequest('Lịch hẹn đang chờ thanh toán, vui lòng quét mã QR hoặc hủy');
      }

      switch (action) {
        case 'pick_services': {
          const ids = uniqueIds(body.serviceIds);
          const { services } = await loadServices(ids);
          await echo(ctx, `Chọn dịch vụ: ${services.map((s) => s.name).join(', ')}`, action);
          d.serviceIds = ids;
          await advance(ctx, d);
          break;
        }
        case 'pick_pet': {
          const pet = await PetModel.findById(Number(body.petId));
          if (!pet || pet.owner_id !== user.id) throw badRequest('Vui lòng chọn thú cưng của bạn');
          await echo(ctx, `Chọn bé ${pet.name}`, action);
          d.petId = pet.id;
          await advance(ctx, d);
          break;
        }
        case 'pick_date': {
          const err = dateError(body.date);
          if (err) throw badRequest(err);
          await echo(ctx, `Chọn ngày ${viDate(body.date)}`, action);
          if (d.date !== body.date) {
            d.startTime = null;
            d.doctorId = null;
          }
          d.date = body.date;
          await advance(ctx, d);
          break;
        }
        case 'pick_slot': {
          if (!d.date) throw badRequest('Vui lòng chọn ngày trước');
          if (!isValidTimeStr(body.startTime)) throw badRequest('Giờ không hợp lệ');
          await echo(ctx, `Chọn giờ ${body.startTime}`, action);
          d.startTime = body.startTime;
          d.doctorId = null;
          await advance(ctx, d);
          break;
        }
        case 'pick_doctor': {
          if (!d.startTime) throw badRequest('Vui lòng chọn giờ trước');
          const doctor = await UserModel.findById(Number(body.doctorId));
          if (!doctor || doctor.role !== 'DOCTOR') throw badRequest('Bác sĩ không hợp lệ');
          await echo(ctx, `Chọn bác sĩ ${doctor.full_name}`, action);
          d.doctorId = doctor.id;
          await advance(ctx, d);
          break;
        }
        case 'pick_payment': {
          if (!PAYMENT_LABEL[body.paymentMethod]) throw badRequest('Vui lòng chọn phương thức thanh toán');
          await echo(ctx, PAYMENT_LABEL[body.paymentMethod], action);
          d.paymentMethod = body.paymentMethod;
          await advance(ctx, d);
          break;
        }
        case 'set_contact': {
          const phone = String(body.phone || '').trim();
          const address = String(body.address || '').trim();
          if (!PHONE_REGEX.test(phone)) throw badRequest('Số điện thoại không đúng định dạng');
          if (!address || address.length > 255) throw badRequest('Vui lòng nhập địa chỉ (tối đa 255 ký tự)');
          await echo(ctx, `Số điện thoại ${phone}, địa chỉ ${address}`, action);
          Object.assign(d, { phone, address });
          await advance(ctx, d);
          break;
        }
        case 'edit': {
          const keys = EDIT_FIELDS[body.field];
          if (!keys) throw badRequest('Mục cần sửa không hợp lệ');
          await echo(ctx, 'Sửa thông tin', action);
          for (const k of keys) d[k] = k === 'serviceIds' ? [] : null;
          await advance(ctx, d);
          break;
        }
        case 'confirm':
          await echo(ctx, 'Xác nhận đặt lịch', action);
          await confirm(ctx, d);
          break;
        case 'check_payment':
          paymentStatus = await checkPayment(ctx, d);
          break;
        case 'cancel':
          await echo(ctx, 'Hủy đặt lịch', action);
          await cancel(ctx, d);
          break;
        default:
          throw badRequest('Thao tác không hợp lệ');
      }
      return { draft: ctx.draft === undefined ? d : ctx.draft, messages: ctx.out, ...(paymentStatus && { paymentStatus }) };
    });
  },

  // Mô tả ngắn bản nháp để Gemini hiểu ngữ cảnh khi khách gõ chữ giữa chừng (ví dụ "đổi sang 3h chiều").
  async describeDraft(conv) {
    const d = readDraft(conv);
    if (!d) return null;
    const services = d.serviceIds.length ? await ServiceModel.findActiveByIds(d.serviceIds) : [];
    const pet = d.petId ? await PetModel.findById(d.petId) : null;
    return [
      `bước hiện tại: ${d.step}`,
      `dịch vụ: ${services.map((s) => `id ${s.id} ${s.name}`).join(', ') || 'chưa chọn'}`,
      `bé: ${pet?.name || 'chưa chọn'}`,
      `ngày: ${d.date || 'chưa chọn'}`,
      `giờ: ${d.startTime || 'chưa chọn'}`,
      `bác sĩ khách muốn: ${d.preferredDoctorId ? (await UserModel.findById(d.preferredDoctorId))?.full_name : 'không chỉ định'}`,
    ].join('; ');
  },
};
