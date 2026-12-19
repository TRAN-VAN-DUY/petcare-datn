import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

// Hai cách gửi:
// - smtp: Gmail SMTP với mật khẩu ứng dụng (chạy trên máy).
// - brevo: API HTTPS của Brevo (dùng khi deploy lên nơi chặn cổng SMTP, ví dụ Render bản miễn phí).
// MAIL_PROVIDER để trống: có BREVO_API_KEY thì dùng brevo, có SMTP thì dùng smtp, không có gì thì chỉ in ra log.
const smtpTransport =
  env.smtp.user && env.smtp.password
    ? nodemailer.createTransport({
        host: env.smtp.host,
        port: env.smtp.port,
        secure: env.smtp.port === 465,
        auth: { user: env.smtp.user, pass: env.smtp.password.replace(/\s/g, '') }, // mật khẩu ứng dụng Google hiển thị có dấu cách
      })
    : null;
const PROVIDER = env.mail.provider || (env.mail.brevoApiKey ? 'brevo' : smtpTransport ? 'smtp' : null);
const fromEmail = env.mail.fromEmail || env.smtp.user;

async function deliver(to, subject, html) {
  if (PROVIDER === 'brevo') {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.mail.brevoApiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ sender: { name: env.smtp.fromName, email: fromEmail }, to: [{ email: to }], subject, htmlContent: html }),
    });
    if (!res.ok) throw new Error(`Brevo ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return;
  }
  await smtpTransport.sendMail({ from: `"${env.smtp.fromName}" <${fromEmail}>`, to, subject, html });
}

// Nội dung do người dùng nhập (lý do hủy) được thoát ký tự HTML trước khi chèn vào email.
const escapeHtml = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = (n) => `${Number(n).toLocaleString('vi-VN')}đ`;

const layout = (title, body) => `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto">
    <h2 style="color:#0f766e">${title}</h2>
    ${body}
    <p style="color:#666;font-size:13px">${env.smtp.fromName} · Hotline ${env.clinicHotline}</p>
  </div>`;

// Phương thức và trạng thái thanh toán hiện trong email: online đã trả thì "Đã thanh toán online", tại quầy thì "Thanh toán tại quầy".
export function paymentLabel(a) {
  if (a.payment_method === 'ONLINE') return a.payment_status === 'PAID' ? 'Đã thanh toán online' : 'Thanh toán online (chưa thanh toán)';
  return a.payment_status === 'PAID' ? 'Đã thanh toán tại quầy' : 'Thanh toán tại quầy';
}

const appointmentTable = (a, services) => `
  <p>Thú cưng: <b>${a.pet_name}</b><br>Bác sĩ: <b>${a.doctor_name}</b><br>
  Thời gian: <b>${a.start_at.slice(0, 16)}</b> – ${a.end_at.slice(11, 16)}</p>
  <ul>${services.map((s) => `<li>${s.service_name} – ${money(s.price)}</li>`).join('')}</ul>
  <p>Tổng tiền: <b>${money(a.total_amount)}</b><br>Phương thức thanh toán: <b>${paymentLabel(a)}</b></p>`;

// Địa chỉ không có thật (dữ liệu demo, tài khoản kiểm thử): không gửi để tránh thư báo lỗi "không tìm thấy địa chỉ".
const NON_DELIVERABLE = /@(example\.(com|net|org)|localhost)$|\.(local|test|invalid|example|localhost)$/i;

// Gửi không chặn luồng chính; lỗi chỉ ghi log để không làm hỏng thao tác của người dùng.
function send(to, subject, html) {
  if (!to) return;
  if (NON_DELIVERABLE.test(to)) {
    console.log(`[mail] Bỏ qua địa chỉ demo/kiểm thử ${to}: ${subject}`);
    return;
  }
  if (!PROVIDER) {
    console.log(`[mail] (chưa cấu hình gửi mail) Gửi tới ${to}: ${subject}`);
    return;
  }
  deliver(to, subject, html).catch((err) => console.error(`[mail] Gửi tới ${to} thất bại:`, err.message));
}

export const MailService = {
  provider: () => PROVIDER,
  // Gửi và chờ kết quả (dùng cho lệnh gửi thử)
  sendNow: (to, subject, html) => deliver(to, subject, html),

  appointmentBooked(a, services) {
    send(
      a.customer_email,
      `Xác nhận lịch hẹn #${a.id}`,
      layout(
        'Đặt lịch thành công',
        `${appointmentTable(a, services)}
         ${a.payment_method === 'ONLINE' && a.payment_status !== 'PAID'
           ? `<p><a href="${env.frontendUrl}/lich-hen">Thanh toán bằng mã QR</a> để giữ lịch, hoặc trả tại quầy khi đến.</p>` : ''}
         <p><a href="${env.frontendUrl}/lich-hen">Xem lịch hẹn</a></p>`,
      ),
    );
  },

  // Lịch hẹn bị hủy (khách tự hủy hoặc hệ thống hủy vì khách không đến). Đã trả tiền thì báo phòng khám sẽ liên hệ hoàn tiền.
  appointmentCancelled(a, services) {
    send(
      a.customer_email,
      `Lịch hẹn #${a.id} đã được hủy`,
      layout(
        'Lịch hẹn đã hủy',
        `${appointmentTable(a, services)}
         ${a.cancel_reason ? `<p>Lý do: <b>${escapeHtml(a.cancel_reason)}</b></p>` : ''}
         ${a.payment_status === 'PAID'
           ? `<p>Lịch hẹn đã được thanh toán ${money(a.total_amount)}. Phòng khám sẽ liên hệ bạn để hoàn tiền trong 3–5 ngày làm việc.</p>` : ''}
         <p><a href="${env.frontendUrl}/dat-lich">Đặt lịch mới</a></p>`,
      ),
    );
  },

  // Phòng khám đổi ngày giờ hoặc bác sĩ của lịch hẹn: báo khách thông tin mới.
  appointmentChanged(a, services) {
    send(
      a.customer_email,
      `Lịch hẹn #${a.id} đã được đổi`,
      layout(
        'Lịch hẹn đã được đổi',
        `<p>Phòng khám đã cập nhật lịch hẹn của bạn. Thông tin mới:</p>
         ${appointmentTable(a, services)}
         <p>Nếu giờ mới không phù hợp, bạn gọi hotline ${env.clinicHotline} để được hỗ trợ.</p>
         <p><a href="${env.frontendUrl}/lich-hen/${a.id}">Xem lịch hẹn</a></p>`,
      ),
    );
  },

  paymentSucceeded(a, services) {
    send(
      a.customer_email,
      `Thanh toán thành công lịch hẹn #${a.id}`,
      layout('Thanh toán thành công', appointmentTable(a, services)),
    );
  },

  appointmentCompleted(a, services) {
    send(
      a.customer_email,
      `Hoàn tất dịch vụ lịch hẹn #${a.id}`,
      layout(
        'Dịch vụ đã hoàn tất',
        `${appointmentTable(a, services)}
         <p>Cảm ơn bạn đã tin tưởng. Xem hồ sơ khám tại <a href="${env.frontendUrl}/thu-cung/${a.pet_id}">trang thú cưng</a>.</p>
         <p>Bạn thấy dịch vụ thế nào? <a href="${env.frontendUrl}/lich-hen">Đánh giá dịch vụ</a> để phòng khám phục vụ tốt hơn.</p>`,
      ),
    );
  },
};
