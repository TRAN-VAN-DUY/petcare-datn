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

export const AppointmentService = {
  // Khách đặt lịch: kiểm tra dữ liệu, khóa lịch bác sĩ trong ngày, kiểm tra lại giờ rảnh rồi mới lưu.
  async book(user, body) {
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
        },
        services,
      );
    });
    AuthService.refreshCachedUser(user.id);

    const detail = await getAppointmentDetail(id);
    MailService.appointmentBooked(detail, detail.services);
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

  // Y tá check-in khi khách đến cơ sở.
  async checkIn(appointmentId) {
    const a = await AppointmentModel.findById(appointmentId);
    if (!a) throw notFound('Không tìm thấy lịch hẹn');
    if (a.status !== 'BOOKED') throw badRequest('Chỉ check-in được lịch hẹn đang chờ');
    await AppointmentModel.setStatus(appointmentId, 'CHECKED_IN');
    return getAppointmentDetail(appointmentId);
  },
};
