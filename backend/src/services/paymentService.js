import { PayOS } from '@payos/node';
import { env } from '../config/env.js';
import { AppointmentModel } from '../models/appointmentModel.js';
import { PaymentModel } from '../models/paymentModel.js';
import { MailService } from './mailService.js';
import { NotificationService } from './notificationService.js';
import { getAppointmentDetail, getOwnAppointment } from './appointmentService.js';
import { badRequest, notFound, unauthorized } from '../utils/httpError.js';

// Hai nhà cung cấp: payOS (tự tạo link + QR, ký HMAC) và SePay (QR VietQR thường + webhook báo biến động số dư).
// PAYMENT_PROVIDER chọn rõ; để trống thì dùng cái nào đã có cấu hình (ưu tiên payOS).
const payOS =
  env.payos.clientId && env.payos.apiKey && env.payos.checksumKey
    ? new PayOS({ clientId: env.payos.clientId, apiKey: env.payos.apiKey, checksumKey: env.payos.checksumKey })
    : null;
const sepayReady = Boolean(env.sepay.accountNumber && env.sepay.bank);
const PROVIDER = env.paymentProvider || (payOS ? 'payos' : sepayReady ? 'sepay' : null);

const lastSync = new Map();

// orderCode là số nguyên dương, duy nhất.
const newOrderCode = () => Number(`${Date.now()}`.slice(-9) + String(Math.floor(Math.random() * 100)).padStart(2, '0'));

// Nội dung chuyển khoản chứa mã lịch hẹn, ví dụ "TC129". Đây là căn cứ để biết khoản tiền thuộc lịch hẹn nào.
const transferCode = (appointmentId) => `${env.sepay.codePrefix}${appointmentId}`;
const CODE_REGEX = () => new RegExp(`${env.sepay.codePrefix}(\\d+)`, 'i');

// Lịch giữ chỗ thanh toán online tự hủy nếu quá thời gian này mà chưa nhận được tiền.
export const ONLINE_HOLD_MINUTES = 15;

async function onPaid(appointmentId) {
  const changed = await AppointmentModel.markPaid(appointmentId);
  if (!changed) {
    const a = await AppointmentModel.findById(appointmentId);
    if (a?.status === 'CANCELLED') {
      console.warn(`[payment] Nhận tiền cho lịch hẹn #${appointmentId} đã hủy. Cần liên hệ khách để hoàn tiền.`);
    }
    return;
  }
  const a = await AppointmentModel.findById(appointmentId);
  MailService.paymentSucceeded(a, await AppointmentModel.services(appointmentId));
  NotificationService.paymentSucceeded(a);
  // Lịch online chỉ thành lịch thật khi trả tiền xong, lúc này mới báo bác sĩ (lịch tại quầy đã báo khi đặt)
  if (a.payment_method === 'ONLINE') NotificationService.appointmentBookedForDoctor(a);
}

// Đánh dấu đã thanh toán khi có giao dịch tiền vào khớp mã và số tiền (dùng cho webhook và tra cứu SePay).
async function settleSepayTransaction({ content, amount, reference }) {
  const match = CODE_REGEX().exec(content || '');
  if (!match) return { handled: false, reason: 'no payment code' };
  const appointmentId = Number(match[1]);
  const pending = await PaymentModel.latestPendingByAppointment(appointmentId);
  if (!pending) {
    const a = await AppointmentModel.findById(appointmentId);
    if (a?.status === 'CANCELLED' && a.payment_status === 'UNPAID') {
      console.warn(`[sepay] Nhận ${amount}đ (mã ${reference}) cho lịch hẹn #${appointmentId} đã hủy. Cần liên hệ khách để hoàn tiền.`);
    }
    return { handled: false, reason: 'no pending payment' };
  }
  if (Number(amount) !== pending.amount) return { handled: false, reason: 'amount mismatch' };
  if (await PaymentModel.markPaid(pending.id, { reference })) await onPaid(appointmentId);
  return { handled: true, appointmentId };
}

const providers = {
  payos: {
    async createQr(appointment, method) {
      const orderCode = newOrderCode();
      const link = await payOS.paymentRequests.create({
        orderCode,
        amount: appointment.total_amount,
        description: transferCode(appointment.id).slice(0, 25),
        returnUrl: `${env.frontendUrl}/lich-hen?payment=success`,
        cancelUrl: `${env.frontendUrl}/lich-hen?payment=cancel`,
      });
      await PaymentModel.create({
        appointmentId: appointment.id, orderCode, amount: appointment.total_amount, method,
        checkoutUrl: link.checkoutUrl, qrCode: link.qrCode,
      });
      return { orderCode, amount: appointment.total_amount, qrCode: link.qrCode, checkoutUrl: link.checkoutUrl };
    },

    async sync(pending, appointmentId) {
      const link = await payOS.paymentRequests.get(pending.order_code);
      if (link.status === 'PAID' && link.amountPaid >= pending.amount) {
        if (await PaymentModel.markPaid(pending.id, { reference: link.transactions?.[0]?.reference })) await onPaid(appointmentId);
      }
    },
  },

  sepay: {
    async createQr(appointment, method) {
      const orderCode = newOrderCode();
      const content = transferCode(appointment.id);
      const qrImageUrl =
        `https://qr.sepay.vn/img?acc=${encodeURIComponent(env.sepay.accountNumber)}&bank=${encodeURIComponent(env.sepay.bank)}` +
        `&amount=${appointment.total_amount}&des=${encodeURIComponent(content)}&template=compact`;
      await PaymentModel.create({ appointmentId: appointment.id, orderCode, amount: appointment.total_amount, method, checkoutUrl: null, qrCode: qrImageUrl });
      return {
        orderCode, amount: appointment.total_amount, qrImageUrl,
        bank: { name: env.sepay.bank, accountNumber: env.sepay.accountNumber, accountName: env.sepay.accountName, content },
      };
    },

    // Tra cứu giao dịch tiền vào gần đây qua API SePay (cần SEPAY_API_TOKEN).
    async sync(pending, appointmentId) {
      if (!env.sepay.apiToken) return;
      const since = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10);
      const url = `https://my.sepay.vn/userapi/transactions/list?account_number=${encodeURIComponent(env.sepay.accountNumber)}&transaction_date_min=${since}&limit=50`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${env.sepay.apiToken}` } });
      if (!res.ok) throw new Error(`SePay API ${res.status}`);
      const { transactions = [] } = await res.json();
      const code = transferCode(appointmentId).toLowerCase();
      const tx = transactions.find(
        (t) => Number(t.amount_in) > 0 && (t.transaction_content || '').toLowerCase().includes(code) && CODE_REGEX().exec(t.transaction_content)?.[1] === String(appointmentId),
      );
      if (tx) await settleSepayTransaction({ content: tx.transaction_content, amount: Number(tx.amount_in), reference: tx.reference_number || String(tx.id) });
    },
  },
};

export const PaymentService = {
  provider: () => PROVIDER,
  isConfigured: () => Boolean(PROVIDER && (PROVIDER === 'payos' ? payOS : sepayReady)),

  // Tạo (hoặc dùng lại) mã QR cho lịch hẹn chưa thanh toán. method: ONLINE (khách) | COUNTER (y tá tại quầy)
  async createQr(appointment, method) {
    if (appointment.payment_status === 'PAID') throw badRequest('Lịch hẹn đã được thanh toán');
    if (appointment.status === 'CANCELLED') throw badRequest('Lịch hẹn đã bị hủy');
    if (!PaymentService.isConfigured()) throw badRequest('Hệ thống chưa cấu hình thanh toán online (payOS hoặc SePay)');

    const pending = await PaymentModel.latestPendingByAppointment(appointment.id);
    if (pending && pending.method === method && pending.amount === appointment.total_amount && pending.qr_code) {
      return PROVIDER === 'sepay'
        ? { orderCode: pending.order_code, amount: pending.amount, qrImageUrl: pending.qr_code,
            bank: { name: env.sepay.bank, accountNumber: env.sepay.accountNumber, accountName: env.sepay.accountName, content: transferCode(appointment.id) } }
        : { orderCode: pending.order_code, amount: pending.amount, qrCode: pending.qr_code, checkoutUrl: pending.checkout_url };
    }
    await PaymentModel.cancelPendingByAppointment(appointment.id);
    return providers[PROVIDER].createQr(appointment, method);
  },

  // payOS gọi về khi có tiền vào. Kiểm tra chữ ký, mã đơn, số tiền rồi mới đánh dấu đã thanh toán.
  async handlePayosWebhook(body) {
    if (!payOS) throw badRequest('Hệ thống chưa cấu hình payOS');
    const data = await payOS.webhooks.verify(body); // ném lỗi nếu chữ ký sai
    const payment = await PaymentModel.findByOrderCode(data.orderCode);
    if (!payment) return { handled: false, reason: 'unknown orderCode' }; // ví dụ lời gọi thử khi khai báo webhook
    if (Number(data.amount) !== payment.amount) return { handled: false, reason: 'amount mismatch' };
    if (body.code !== '00') return { handled: false, reason: 'not success' };
    if (await PaymentModel.markPaid(payment.id, { reference: data.reference })) await onPaid(payment.appointment_id);
    return { handled: true };
  },

  // SePay gọi về khi tài khoản có biến động. Header: Authorization: Apikey <SEPAY_WEBHOOK_API_KEY>
  async handleSepayWebhook(authorization, body) {
    if (!env.sepay.webhookApiKey || authorization !== `Apikey ${env.sepay.webhookApiKey}`) throw unauthorized('Sai API key webhook');
    if (body?.transferType !== 'in') return { handled: false, reason: 'not incoming' };
    return settleSepayTransaction({
      content: `${body.code || ''} ${body.content || ''}`,
      amount: Number(body.transferAmount),
      reference: body.referenceCode || String(body.id),
    });
  },

  // Hỏi thẳng nhà cung cấp trạng thái đơn đang chờ (dự phòng khi webhook chưa tới, ví dụ chạy local).
  // Gọi tối đa 1 lần mỗi 5 giây cho mỗi lịch hẹn.
  async syncWithProvider(appointmentId, { force = false } = {}) {
    if (!PaymentService.isConfigured()) return;
    const last = lastSync.get(appointmentId) || 0;
    if (!force && Date.now() - last < 5000) return;
    lastSync.set(appointmentId, Date.now());
    const pending = await PaymentModel.latestPendingByAppointment(appointmentId);
    if (!pending) return;
    try {
      await providers[PROVIDER].sync(pending, appointmentId);
    } catch (err) {
      console.error(`[${PROVIDER}] Không tra cứu được trạng thái lịch hẹn #${appointmentId}:`, err.message);
    }
  },

  // Hủy các lịch giữ chỗ thanh toán online quá ONLINE_HOLD_MINUTES phút chưa trả tiền (khách đóng tab mà không bấm dấu X),
  // để trả lại giờ trống cho bác sĩ. Hỏi nhà cung cấp lần cuối trước khi hủy phòng khi webhook về trễ.
  async expireOnlineHolds() {
    const ids = await AppointmentModel.expiredOnlineHolds(ONLINE_HOLD_MINUTES);
    for (const id of ids) {
      await PaymentService.syncWithProvider(id);
      const a = await AppointmentModel.findById(id);
      if (!a || a.payment_status === 'PAID' || a.status !== 'BOOKED') continue;
      await AppointmentModel.setStatus(id, 'CANCELLED', `Quá ${ONLINE_HOLD_MINUTES} phút chưa thanh toán online`);
      await PaymentModel.cancelPendingByAppointment(id);
    }
    return ids.length;
  },

  // Y tá xác nhận đã nhận tiền (khi khách chuyển sai nội dung, sai số tiền hoặc chưa nhận được thông báo).
  async confirmManually(appointmentId, staffId) {
    const a = await AppointmentModel.findById(appointmentId);
    if (!a) throw notFound('Không tìm thấy lịch hẹn');
    if (a.payment_status === 'PAID') throw badRequest('Lịch hẹn đã được thanh toán');
    const pending = await PaymentModel.latestPendingByAppointment(appointmentId);
    if (pending) await PaymentModel.markPaid(pending.id, { confirmedBy: staffId });
    else await PaymentModel.recordManual({ appointmentId, orderCode: newOrderCode(), amount: a.total_amount, confirmedBy: staffId });
    await onPaid(appointmentId);
  },

  // ---- Các bước thanh toán gọi từ API ----
  // Khách lấy mã QR cho lịch hẹn của mình (chỉ lịch chọn thanh toán online).
  async createQrForCustomer(user, appointmentId) {
    const a = await getOwnAppointment(user, appointmentId);
    if (a.payment_method !== 'ONLINE') throw badRequest('Lịch hẹn này chọn thanh toán tại quầy');
    return PaymentService.createQr(a, 'ONLINE');
  },

  // Khách hỏi trạng thái thanh toán; chưa trả thì tra cứu nhà cung cấp trước khi trả lời.
  async customerPaymentStatus(user, appointmentId) {
    let a = await getOwnAppointment(user, appointmentId);
    if (a.payment_status === 'UNPAID') {
      await PaymentService.syncWithProvider(a.id);
      a = await getOwnAppointment(user, appointmentId);
    }
    return { paymentStatus: a.payment_status };
  },

  // Chi tiết lịch hẹn cho y tá: khách vừa quét QR tại quầy thì cập nhật ngay.
  async appointmentDetailForCounter(appointmentId) {
    const a = await getAppointmentDetail(appointmentId);
    if (a.payment_status !== 'UNPAID') return a;
    await PaymentService.syncWithProvider(a.id);
    return getAppointmentDetail(appointmentId);
  },

  // Thanh toán tại quầy: sinh QR, sau đó y tá xác nhận đã nhận tiền.
  async createCounterQr(appointmentId) {
    const a = await AppointmentModel.findById(appointmentId);
    if (!a) throw notFound('Không tìm thấy lịch hẹn');
    return PaymentService.createQr(a, 'COUNTER');
  },

  async confirmAtCounter(appointmentId, staffId) {
    await PaymentService.confirmManually(Number(appointmentId), staffId);
    return getAppointmentDetail(appointmentId);
  },
};
