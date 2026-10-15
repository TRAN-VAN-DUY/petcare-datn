import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";

const inputSchema = z.object({
  appointmentId: z.string().uuid(),
  accessToken: z.string().min(20),
});

type AppointmentRow = {
  id: string;
  scheduled_at: string;
  duration_minutes: number;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  note: string | null;
  pets: { name: string } | null;
  doctors: { full_name: string } | null;
  appointment_services: { price: number; services: { name: string } | null }[];
};

// Biến môi trường chỉ có trên máy chủ (không có tiền tố VITE_ nên không lộ ra trình duyệt).
// Khi chạy "npm run dev" trên máy, đọc thêm từ .env.local nếu chưa có.
function readEnv(name: string): string | undefined {
  if (!process.env[name]) {
    try {
      process.loadEnvFile(".env.local");
    } catch {
      // Không có file .env.local: bỏ qua
    }
  }
  return process.env[name] || undefined;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

const vnd = (value: number) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);

const timeRange = (startIso: string, minutes: number) => {
  const format = (date: Date) =>
    new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).format(date);
  const start = new Date(startIso);
  const end = new Date(start.getTime() + minutes * 60_000);
  const day = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(start);
  return `${format(start)} – ${format(end)}, ${day}`;
};

/**
 * Gửi email xác nhận đặt lịch về đúng email tài khoản đã đăng ký.
 * Gửi qua Gmail SMTP bằng mật khẩu ứng dụng (GMAIL_USER, GMAIL_APP_PASSWORD trong .env.local).
 * Chỉ gửi khi: trả tại quầy (gửi ngay) hoặc thanh toán online đã xong.
 */
export const sendBookingEmail = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const gmailUser = readEnv("GMAIL_USER");
    const gmailPassword = readEnv("GMAIL_APP_PASSWORD");
    if (!gmailUser || !gmailPassword) {
      return { sent: false as const, reason: "Chưa cấu hình Gmail gửi thư (GMAIL_USER, GMAIL_APP_PASSWORD)." };
    }

    // Đọc dữ liệu bằng chính phiên đăng nhập của khách: RLS bảo đảm chỉ xem được lịch hẹn của mình
    const supabase = createClient(
      readEnv("SUPABASE_URL") ?? readEnv("VITE_SUPABASE_URL")!,
      readEnv("SUPABASE_PUBLISHABLE_KEY") ?? readEnv("VITE_SUPABASE_PUBLISHABLE_KEY")!,
      {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${data.accessToken}` } },
      },
    );

    const { data: userData, error: userError } = await supabase.auth.getUser(data.accessToken);
    const email = userData.user?.email;
    if (userError || !email) {
      return { sent: false as const, reason: "Không xác định được email tài khoản." };
    }

    const { data: appt, error } = await supabase
      .from("appointments")
      .select(
        "id,scheduled_at,duration_minutes,total_amount,payment_method,payment_status,note,pets(name),doctors(full_name),appointment_services(price,services(name))",
      )
      .eq("id", data.appointmentId)
      .single<AppointmentRow>();
    if (error || !appt) {
      return { sent: false as const, reason: "Không tìm thấy lịch hẹn." };
    }

    const paidOnline = appt.payment_method === "online" && appt.payment_status === "paid";
    if (appt.payment_method === "online" && !paidOnline) {
      return { sent: false as const, reason: "Lịch hẹn chưa thanh toán." };
    }

    const paymentText = paidOnline ? "Đã thanh toán online" : "Thanh toán tại quầy khi đến khám (chưa thanh toán)";
    const code = appt.id.slice(0, 8).toUpperCase();
    const rows = appt.appointment_services
      .map(
        (item) =>
          `<tr><td style="padding:6px 0">${escapeHtml(item.services?.name ?? "Dịch vụ")}</td><td style="padding:6px 0;text-align:right">${vnd(item.price)}</td></tr>`,
      )
      .join("");

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#0D1A17">
        <h2 style="color:#0C8E6C;margin-bottom:4px">PetCare Clinic</h2>
        <p style="margin-top:0">Chúng tôi đã nhận lịch hẹn của bạn. Mã lịch hẹn: <b>${code}</b></p>
        <table style="width:100%;border-collapse:collapse;font-size:14px">
          <tr><td style="padding:6px 0;color:#5C6F69">Bé cưng</td><td style="padding:6px 0;text-align:right"><b>${escapeHtml(appt.pets?.name ?? "")}</b></td></tr>
          <tr><td style="padding:6px 0;color:#5C6F69">Bác sĩ</td><td style="padding:6px 0;text-align:right">${escapeHtml(appt.doctors?.full_name ?? "")}</td></tr>
          <tr><td style="padding:6px 0;color:#5C6F69">Thời gian</td><td style="padding:6px 0;text-align:right">${escapeHtml(timeRange(appt.scheduled_at, appt.duration_minutes))}</td></tr>
          <tr><td style="padding:6px 0;color:#5C6F69">Địa chỉ</td><td style="padding:6px 0;text-align:right">120 Nguyễn Trãi, Thanh Xuân, Hà Nội</td></tr>
        </table>
        <h3 style="margin-bottom:4px">Dịch vụ</h3>
        <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}
          <tr><td style="padding:10px 0;border-top:1px solid #DCE6E1"><b>Tổng</b></td><td style="padding:10px 0;border-top:1px solid #DCE6E1;text-align:right"><b>${vnd(appt.total_amount)}</b></td></tr>
        </table>
        <p style="font-size:14px">Trạng thái thanh toán: <b>${paymentText}</b></p>
        ${appt.note ? `<p style="font-size:14px">Ghi chú: ${escapeHtml(appt.note)}</p>` : ""}
        <p style="font-size:13px;color:#5C6F69">Cần đổi lịch, bạn gọi hotline 1900 6868. Hẹn gặp bé cưng!</p>
      </div>`;

    try {
      const nodemailer = await import("nodemailer");
      const transporter = nodemailer.default.createTransport({
        service: "gmail",
        auth: { user: gmailUser, pass: gmailPassword },
      });
      await transporter.sendMail({
        from: `"PetCare Clinic" <${gmailUser}>`,
        to: email,
        subject: `Xác nhận lịch hẹn ${code} — PetCare Clinic`,
        html,
      });
      return { sent: true as const };
    } catch (sendError) {
      console.error("Gửi email đặt lịch thất bại", sendError);
      return { sent: false as const, reason: "Gửi email thất bại." };
    }
  });
