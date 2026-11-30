import { Router } from 'express';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import { requireAuth, optionalAuth, requireRole } from '../middlewares/auth.js';
import { AuthController } from '../controllers/authController.js';
import { PublicController } from '../controllers/publicController.js';
import { CustomerController } from '../controllers/customerController.js';
import { DoctorController } from '../controllers/doctorController.js';
import { StaffController } from '../controllers/staffController.js';
import { AdminController } from '../controllers/adminController.js';
import { ChatController } from '../controllers/chatController.js';
import { PaymentController } from '../controllers/paymentController.js';
import { UploadController } from '../controllers/uploadController.js';
import { ProfileController } from '../controllers/profileController.js';

const r = Router();

// ---- Đăng nhập (theo cơ chế voting-backend) ----
r.post('/auth/google', h(AuthController.google));
r.get('/auth/check-login', h(AuthController.checkLogin));
r.post('/auth/logout', h(AuthController.logout));

// ---- Không cần đăng nhập ----
r.get('/home', h(PublicController.home));
r.get('/services', h(PublicController.services));
r.get('/services/:id', h(PublicController.serviceDetail));
r.get('/services/:id/reviews', h(PublicController.serviceReviews));
r.get('/services/:id/often-with', h(PublicController.oftenWith));
r.get('/posts', h(PublicController.posts));
r.get('/posts/:id', h(PublicController.postDetail));
r.get('/categories', h(PublicController.categories));
r.get('/doctors', h(PublicController.doctors));
r.get('/booking/slots', h(PublicController.slots));
r.get('/booking/doctors', h(PublicController.freeDoctors));
r.post('/payments/webhook', h(PaymentController.payosWebhook));
r.post('/payments/sepay-webhook', h(PaymentController.sepayWebhook));

// ---- Chat (khách vãng lai hoặc đã đăng nhập) ----
r.get('/chat/conversations', optionalAuth, h(ChatController.history));
r.post('/chat/conversations', optionalAuth, h(ChatController.open));
r.get('/chat/conversations/:id/messages', optionalAuth, h(ChatController.conversationMessages));
r.post('/chat/conversations/:id/messages', optionalAuth, h(ChatController.send));
r.post('/chat/conversations/:id/actions', optionalAuth, h(ChatController.bookingAction));
r.post('/chat/conversations/:id/request-staff', optionalAuth, h(ChatController.requestStaff));
r.post('/chat/conversations/:id/close', optionalAuth, h(ChatController.close));

// ---- Tải ảnh (mọi tài khoản đã đăng nhập; quyền lưu URL vào đâu do API tương ứng kiểm tra) ----
r.post('/uploads/image', requireAuth, UploadController.parse, h(UploadController.image));

// ---- Khách (chủ thú cưng) ----
const customer = Router();
customer.use(requireAuth, requireRole('CUSTOMER'));
customer.put('/profile', h(CustomerController.updateProfile));
customer.get('/pets', h(CustomerController.listPets));
customer.post('/pets', h(CustomerController.createPet));
customer.get('/pets/:id', h(CustomerController.petDetail));
customer.put('/pets/:id', h(CustomerController.updatePet));
customer.get('/favorites', h(CustomerController.listFavorites));
customer.post('/favorites', h(CustomerController.addFavorite));
customer.delete('/favorites/:serviceId', h(CustomerController.removeFavorite));
customer.post('/appointments', h(CustomerController.book));
customer.get('/appointments', h(CustomerController.myAppointments));
customer.get('/appointments/:id', h(CustomerController.appointmentDetail));
customer.delete('/appointments/:id', h(CustomerController.discardUnpaid));
customer.post('/appointments/:id/cancel', h(CustomerController.cancelAppointment));
customer.post('/appointments/:id/payment-qr', h(CustomerController.createPaymentQr));
customer.get('/appointments/:id/payment-status', h(CustomerController.paymentStatus));
customer.put('/appointments/:id/reviews', h(CustomerController.saveReviews));
customer.get('/chats', h(CustomerController.chatHistory));
customer.get('/chats/:id', h(CustomerController.chatDetail));
customer.get('/notifications', h(CustomerController.notifications));
customer.put('/notifications/read-all', h(CustomerController.readAllNotifications));
customer.put('/notifications/:id/read', h(CustomerController.readNotification));
r.use('/me', customer);

// ---- Bác sĩ ----
const doctor = Router();
doctor.use(requireAuth, requireRole('DOCTOR'));
doctor.get('/profile', h(ProfileController.me));
doctor.put('/profile', h(ProfileController.updateDoctor));
doctor.get('/schedule', h(DoctorController.schedule));
doctor.post('/leaves', h(DoctorController.registerLeave));
doctor.get('/appointments', h(DoctorController.appointments));
doctor.get('/appointments/:id', h(DoctorController.appointmentDetail));
doctor.put('/appointments/:id/record', h(DoctorController.updateRecord));
doctor.get('/notifications', h(DoctorController.notifications));
doctor.put('/notifications/read-all', h(DoctorController.readAllNotifications));
doctor.put('/notifications/:id/read', h(DoctorController.readNotification));
r.use('/doctor', doctor);

// ---- Y tá (Admin cũng dùng được) ----
const staff = Router();
staff.use(requireAuth, requireRole('NURSE', 'ADMIN'));
staff.get('/profile', h(ProfileController.me));
staff.put('/profile', h(ProfileController.updateStaff));
staff.get('/appointments', h(StaffController.appointments));
staff.get('/appointments/:id', h(StaffController.appointmentDetail));
staff.post('/appointments/:id/check-in', h(StaffController.checkIn));
staff.post('/appointments/:id/payment-qr', h(StaffController.createCounterQr));
staff.post('/appointments/:id/confirm-payment', h(StaffController.confirmPayment));
staff.get('/doctor-schedules', h(StaffController.doctorSchedules));
staff.get('/records', h(StaffController.records));
staff.get('/chats', h(StaffController.chats));
staff.get('/chats/history', h(StaffController.chatHistory));
staff.get('/chats/:id', h(StaffController.chatDetail));
staff.get('/chats/:id/messages', h(StaffController.chatMessages));
staff.post('/chats/:id/claim', h(StaffController.claimChat));
staff.post('/chats/:id/messages', h(StaffController.sendChat));
staff.post('/chats/:id/close', h(StaffController.closeChat));
staff.post('/chats/:id/return-bot', h(StaffController.returnChatToBot));
r.use('/staff', staff);

// ---- Admin ----
const admin = Router();
admin.use(requireAuth, requireRole('ADMIN'));
admin.get('/customers', h(AdminController.customers));
admin.get('/customers/:id', h(AdminController.customerDetail));
admin.put('/customers/:id/status', h(AdminController.setCustomerStatus));
admin.put('/customers/:id', h(AdminController.updateCustomer));
admin.get('/users/lookup', h(AdminController.lookupUser));
admin.get('/staff', h(AdminController.staff));
admin.post('/staff', h(AdminController.createStaff));
admin.put('/staff/:id', h(AdminController.updateStaff));
admin.get('/services', h(AdminController.services));
admin.post('/services', h(AdminController.createService));
admin.put('/services/:id', h(AdminController.updateService));
admin.post('/categories', h(AdminController.createCategory));
admin.put('/categories/:id', h(AdminController.renameCategory));
admin.put('/doctors/:id/schedule', h(AdminController.updateSchedule));
admin.get('/leaves', h(AdminController.leaves));
admin.put('/leaves/:id', h(AdminController.reviewLeave));
admin.get('/appointments', h(AdminController.appointments));
admin.put('/appointments/:id/status', h(AdminController.updateAppointmentStatus));
admin.put('/appointments/:id/schedule', h(AdminController.rescheduleAppointment));
admin.put('/appointments/:id/record', h(AdminController.updateRecord));
admin.get('/pets', h(AdminController.pets));
admin.post('/pets', h(AdminController.createPet));
admin.get('/pets/:id', h(AdminController.petDetail));
admin.put('/pets/:id', h(AdminController.updatePet));
admin.delete('/pets/:id', h(AdminController.deletePet));
admin.put('/contents/:key', h(AdminController.updateContent));
admin.get('/reviews', h(AdminController.reviews));
admin.put('/reviews/:id/status', h(AdminController.setReviewStatus));
admin.put('/reviews/:id/reply', h(AdminController.replyReview));
admin.get('/posts', h(AdminController.posts));
admin.post('/posts', h(AdminController.createPost));
admin.put('/posts/:id', h(AdminController.updatePost));
admin.delete('/posts/:id', h(AdminController.deletePost));
r.use('/admin', admin);

export default r;
