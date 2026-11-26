import { withTransaction } from '../config/db.js';
import { AppointmentModel } from '../models/appointmentModel.js';
import { ServiceModel } from '../models/serviceModel.js';
import { PetModel } from '../models/petModel.js';
import { UserModel } from '../models/userModel.js';
import { MedicalRecordModel } from '../models/medicalRecordModel.js';
import { AvailabilityService } from './availabilityService.js';
import { MailService } from './mailService.js';
import { AuthService } from './authService.js';
import { NotificationService } from './notificationService.js';
import { PaymentService } from './paymentService.js';
import { PaymentModel } from '../models/paymentModel.js';
import { isValidDateStr, isValidTimeStr, minutesToTime, timeToMinutes } from '../utils/time.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/httpError.js';

export const PHONE_REGEX = /^(0|\+84)\d{9,10}$/;

const uniqueIds = (ids) => [...new Set((ids || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))];

// Tổng thời lượng và tổng tiền của các dịch vụ đang hoạt động.
export async function loadServices(serviceIds) {
  const ids = uniqueIds(serviceIds);
  if (!ids.length) throw badRequest('Vui lòng chọn ít nhất một dịch vụ');
  const services = await ServiceModel.findActiveByIds(ids);
  if (services.length !== ids.length) throw badRequest('Có dịch vụ không tồn tại hoặc đã ngừng cung cấp');
  return {
    services,
    totalDuration: services.reduce((s, x) => s + x.duration_minutes, 0),
    totalAmount: services.reduce((s, x) => s + x.price, 0),
  };
}

// Chi tiết lịch hẹn kèm dịch vụ và hồ sơ bệnh án.
export async function getAppointmentDetail(id) {
  const a = await AppointmentModel.findById(id);
  if (!a) throw notFound('Không tìm thấy lịch hẹn');
  const [services, record] = await Promise.all([AppointmentModel.services(id), MedicalRecordModel.findByAppointment(id)]);
  return { ...a, services, record };
}

// Hồ sơ khám bệnh của thú cưng: mỗi lịch hẹn (mới nhất trước) kèm dịch vụ và ghi chú của bác sĩ nếu đã khám.
export async function getPetHistory(petId) {
  const appointments = await AppointmentModel.list({ petId });
  const [services, records] = await Promise.all([
    AppointmentModel.servicesOf(appointments.map((a) => a.id)),
    MedicalRecordModel.listByPet(petId),
  ]);
  return appointments.map((a) => ({
    ...a,
    services: services.filter((s) => s.appointment_id === a.id),
    record: records.find((r) => r.appointment_id === a.id) || null,
  }));
}

export const AppointmentService = {
  // Khách đặt lịch: kiểm tra dữ liệu, khóa lịch bác sĩ trong ngày, kiểm tra lại giờ rảnh rồi mới lưu.
  // source: 'WEB' (form đặt lịch) hoặc 'CHAT' (chatbot); do server truyền, không lấy từ body.
  async book(user, body, { source = 'WEB' } = {}) {
    const { petId, serviceIds, date, startTime, doctorId, paymentMethod, phone, address, note } = body;
    if (!isValidDateStr(date) || !isValidTimeStr(startTime)) throw badRequest('Vui lòng chọn ngày và khung giờ');
    if (!['ONLINE', 'COUNTER'].includes(paymentMethod)) throw badRequest('Vui lòng chọn phương thức thanh toán');

    const pet = await PetModel.findById(petId);
    if (!pet || pet.owner_id !== user.id) throw badRequest('Vui lòng chọn thú cưng của bạn');

    // Lần đặt lịch đầu tiên: bắt buộc bổ sung số điện thoại và địa chỉ.
    const contact = { phone: (phone || user.phone || '').trim(), address: (address || user.address || '').trim() };
    if (!contact.phone || !contact.address) throw badRequest('Vui lòng nhập số điện thoại và địa chỉ');
    if (!PHONE_REGEX.test(contact.phone)) throw badRequest('Số điện thoại không đúng định dạng');

    const { services, totalDuration, totalAmount } = await loadServices(serviceIds);
    const startMin = timeToMinutes(startTime);
    const endTime = minutesToTime(startMin + totalDuration);

    const id = await withTransaction(async (conn) => {
      // Khóa dòng bác sĩ để hai lượt đặt cùng bác sĩ chạy lần lượt, không trùng giờ.
      await conn.query("SELECT id FROM users WHERE id = ? AND role = 'DOCTOR' FOR UPDATE", [Number(doctorId)]);
      const free = await AvailabilityService.freeDoctors(date, startTime, totalDuration, conn);
      if (!free.some((d) => d.id === Number(doctorId))) {
        throw conflict('Bác sĩ không còn trống khung giờ này, vui lòng chọn khung giờ hoặc bác sĩ khác');
      }
      // Trùng lịch của bệnh nhân: cùng một thú cưng không có hai lịch hẹn chồng giờ (kể cả với bác sĩ khác).
      const clash = await AppointmentModel.activeByPetOverlapping(pet.id, `${date} ${startTime}:00`, `${date} ${endTime}:00`, conn);
      if (clash.length) {
        const c = clash[0];
        throw conflict(`Bé ${pet.name} đã có lịch hẹn #${c.id} lúc ${c.start_at.slice(11, 16)}–${c.end_at.slice(11, 16)} ngày này, vui lòng chọn giờ khác`);
      }
      if (contact.phone !== user.phone || contact.address !== user.address) {
        await UserModel.updateContact(conn, user.id, contact);
      }
      return AppointmentModel.create(
        conn,
        {
          userId: user.id,
          petId: pet.id,
          doctorId: Number(doctorId),
          startAt: `${date} ${startTime}:00`,
          endAt: `${date} ${endTime}:00`,
          totalDuration,
          totalAmount,
          paymentMethod,
          note,
          source,
        },
        services,
      );
    });
    AuthService.refreshCachedUser(user.id);

    const detail = await getAppointmentDetail(id);
    // Thanh toán online: lịch chỉ được giữ khi khách trả tiền xong, email xác nhận gửi lúc nhận được tiền (MailService.paymentSucceeded).
    if (paymentMethod === 'COUNTER') MailService.appointmentBooked(detail, detail.services);
    return detail;
  },

  // Bác sĩ ghi hồ sơ và đánh dấu dịch vụ đã xong. complete = true để chuyển lịch hẹn sang COMPLETED.
  async updateRecord(doctor, appointmentId, { notes, healthStatus, weightKg, doneServiceIds, complete }) {
    const a = await AppointmentModel.findById(appointmentId);
    if (!a) throw notFound('Không tìm thấy lịch hẹn');
    if (a.doctor_id !== doctor.id) throw forbidden('Lịch hẹn không thuộc phân công của bạn');
    if (['CANCELLED', 'COMPLETED'].includes(a.status)) throw badRequest('Lịch hẹn đã kết thúc, không thể cập nhật');
    if (!notes || !notes.trim()) throw badRequest('Vui lòng nhập ghi chú khám chữa bệnh');
    if (weightKg !== undefined && weightKg !== null && weightKg !== '' && !(Number(weightKg) > 0)) {
      throw badRequest('Cân nặng không hợp lệ');
    }

    const services = await AppointmentModel.services(appointmentId);
    const validIds = new Set(services.map((s) => s.id));
    const done = uniqueIds(doneServiceIds).filter((id) => validIds.has(id));
    if (complete && done.length !== services.length) throw badRequest('Cần hoàn thành tất cả dịch vụ trước khi kết thúc lịch hẹn');

    await MedicalRecordModel.upsert({
      appointmentId,
      petId: a.pet_id,
      doctorId: doctor.id,
      notes: notes.trim(),
      healthStatus,
      weightKg: weightKg === '' ? null : weightKg,
    });
    await AppointmentModel.setServicesDone(appointmentId, done);

    if (complete) {
      await AppointmentModel.setStatus(appointmentId, 'COMPLETED');
      const detail = await getAppointmentDetail(appointmentId);
      MailService.appointmentCompleted(detail, detail.services);
      await NotificationService.reviewRequest(detail, detail.services);
      return detail;
    }
    if (a.status === 'BOOKED' || a.status === 'CHECKED_IN') await AppointmentModel.setStatus(appointmentId, 'IN_PROGRESS');
    return getAppointmentDetail(appointmentId);
  },

  // Admin đổi ngày giờ hoặc bác sĩ (lịch chưa bắt đầu khám). Kiểm tra lại giờ rảnh của bác sĩ và trùng lịch của thú cưng.
  async adminReschedule(appointmentId, { date, startTime, doctorId }) {
    if (!isValidDateStr(date) || !isValidTimeStr(startTime)) throw badRequest('Vui lòng chọn ngày và giờ');
    const a = await AppointmentModel.findById(appointmentId);
    if (!a) throw notFound('Không tìm thấy lịch hẹn');
    if (!['BOOKED', 'CHECKED_IN'].includes(a.status)) throw badRequest('Chỉ đổi được lịch hẹn chưa bắt đầu khám');
    const endTime = minutesToTime(timeToMinutes(startTime) + a.total_duration);
    const startAt = `${date} ${startTime}:00`;
    const endAt = `${date} ${endTime}:00`;
    await withTransaction(async (conn) => {
      await conn.query("SELECT id FROM users WHERE id = ? AND role = 'DOCTOR' FOR UPDATE", [Number(doctorId)]);
      const free = await AvailabilityService.freeDoctors(date, startTime, a.total_duration, conn, a.id);
      if (!free.some((d) => d.id === Number(doctorId))) {
        throw conflict('Bác sĩ không làm việc hoặc đã có lịch khác trong khung giờ này (hoặc giờ đã qua)');
      }
      const clash = await AppointmentModel.activeByPetOverlapping(a.pet_id, startAt, endAt, conn, a.id);
      if (clash.length) throw conflict(`Bé ${a.pet_name} đã có lịch hẹn #${clash[0].id} trùng khung giờ này`);
      await AppointmentModel.reschedule(conn, a.id, { doctorId: Number(doctorId), startAt, endAt });
    });
    const detail = await getAppointmentDetail(appointmentId);
    await NotificationService.appointmentChanged(detail);
    return detail;
  },

  // Admin sửa hồ sơ khám (ghi chú bác sĩ ghi nhầm). Lịch hẹn phải đang khám hoặc đã xong.
  async adminUpdateRecord(appointmentId, { notes, healthStatus, weightKg }) {
    const a = await AppointmentModel.findById(appointmentId);
    if (!a) throw notFound('Không tìm thấy lịch hẹn');
    if (!['IN_PROGRESS', 'COMPLETED'].includes(a.status)) throw badRequest('Lịch hẹn chưa được khám');
    if (!notes?.trim()) throw badRequest('Vui lòng nhập ghi chú khám');
    if (weightKg !== undefined && weightKg !== null && weightKg !== '' && !(Number(weightKg) > 0 && Number(weightKg) < 200)) {
      throw badRequest('Cân nặng không hợp lệ');
    }
    await MedicalRecordModel.upsert({
      appointmentId, petId: a.pet_id, doctorId: a.doctor_id, notes: notes.trim(), healthStatus, weightKg: weightKg === '' ? null : weightKg,
    });
    return getAppointmentDetail(appointmentId);
  },

  // Admin cập nhật trạng thái hoặc hủy (giải phóng giờ của bác sĩ vì lịch hủy không còn tính khi kiểm tra rảnh).
  async adminUpdateStatus(appointmentId, { status, cancelReason }) {
    const allowed = ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS', 'CANCELLED'];
    if (!allowed.includes(status)) throw badRequest('Trạng thái không hợp lệ');
    const a = await AppointmentModel.findById(appointmentId);
    if (!a) throw notFound('Không tìm thấy lịch hẹn');
    if (a.status === 'COMPLETED') throw badRequest('Lịch hẹn đã hoàn thành, không thể thay đổi');
    if (status === 'CANCELLED' && !cancelReason?.trim()) throw badRequest('Vui lòng nhập lý do hủy');
    await AppointmentModel.setStatus(appointmentId, status, status === 'CANCELLED' ? cancelReason.trim() : null);
    return getAppointmentDetail(appointmentId);
  },

  // Khách tự hủy lịch hẹn chưa check-in, bắt buộc có lý do.
  async customerCancel(user, appointmentId, reason) {
    const text = String(reason || '').trim();
    if (!text) throw badRequest('Vui lòng nhập lý do hủy lịch');
    if (text.length > 500) throw badRequest('Lý do hủy tối đa 500 ký tự');
    const a = await AppointmentModel.findById(appointmentId);
    if (!a) throw notFound('Không tìm thấy lịch hẹn');
    if (a.user_id !== user.id) throw forbidden();
    if (a.status !== 'BOOKED') throw badRequest('Chỉ hủy được lịch hẹn chưa check-in');
    await AppointmentModel.setStatus(a.id, 'CANCELLED', `Khách hủy: ${text}`);
    await PaymentModel.cancelPendingByAppointment(a.id);
    const detail = await getAppointmentDetail(a.id);
    MailService.appointmentCancelled(detail, detail.services);
    return detail;
  },

  // Khách đóng mã QR khi chưa trả tiền: bỏ hẳn lịch hẹn vừa tạo (không lưu lại), giờ của bác sĩ được trả lại.
  // Hỏi lại nhà cung cấp trước khi xóa để không bỏ lịch của người đã chuyển tiền.
  async discardUnpaid(user, appointmentId) {
    const a = await AppointmentModel.findById(appointmentId);
    if (!a) throw notFound('Không tìm thấy lịch hẹn');
    if (a.user_id !== user.id) throw forbidden();
    if (a.status !== 'BOOKED' || a.payment_method !== 'ONLINE' || a.payment_status !== 'UNPAID') {
      throw badRequest('Chỉ bỏ được lịch hẹn thanh toán online chưa trả tiền');
    }
    await PaymentService.syncWithProvider(a.id, { force: true });
    const latest = await AppointmentModel.findById(a.id);
    if (latest.payment_status === 'PAID') throw conflict('Phòng khám đã nhận được tiền, lịch hẹn được giữ lại');
    await withTransaction(async (conn) => {
      for (const table of ['notifications', 'payments', 'appointment_services']) {
        await conn.query(`DELETE FROM ${table} WHERE appointment_id = ?`, [a.id]);
      }
      await conn.query("DELETE FROM appointments WHERE id = ? AND payment_status = 'UNPAID'", [a.id]);
    });
    return { id: a.id, discarded: true };
  },

  // Tự hủy lịch hẹn quá giờ hẹn mà chưa check-in (chạy định kỳ trong jobs/autoCancel.js).
  async autoCancelNoShow(graceMinutes) {
    const due = await AppointmentModel.dueForNoShowCancel(graceMinutes);
    for (const a of due) {
      const reason = `Tự động hủy: quá ${graceMinutes} phút sau giờ hẹn chưa check-in`;
      const changed = await AppointmentModel.cancelIfStillBooked(a.id, reason);
      if (!changed) continue;
      await PaymentModel.cancelPendingByAppointment(a.id);
      const detail = await AppointmentModel.findById(a.id);
      await NotificationService.appointmentCancelled(detail, reason).catch(() => {});
    }
    return due.length;
  },

  // Y tá check-in khi khách đến cơ sở.
  async checkIn(appointmentId) {
    const a = await AppointmentModel.findById(appointmentId);
    if (!a) throw notFound('Không tìm thấy lịch hẹn');
    if (a.status !== 'BOOKED') throw badRequest('Chỉ check-in được lịch hẹn đang chờ');
    await AppointmentModel.setStatus(appointmentId, 'CHECKED_IN');
    return getAppointmentDetail(appointmentId);
  },
};
