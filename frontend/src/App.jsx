import { Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import RequireRole from './components/RequireRole.jsx';
import Home from './pages/public/Home.jsx';
import Services from './pages/public/Services.jsx';
import ServiceDetail from './pages/public/ServiceDetail.jsx';
import Login from './pages/public/Login.jsx';
import NotFound from './pages/public/NotFound.jsx';
import Posts from './pages/public/Posts.jsx';
import PostDetail from './pages/public/PostDetail.jsx';
import Profile from './pages/customer/Profile.jsx';
import MyPets from './pages/customer/MyPets.jsx';
import PetDetail from './pages/customer/PetDetail.jsx';
import SelectedServices from './pages/customer/SelectedServices.jsx';
import Booking from './pages/customer/Booking.jsx';
import MyAppointments from './pages/customer/MyAppointments.jsx';
import AppointmentDetail from './pages/customer/AppointmentDetail.jsx';
import Payment from './pages/customer/Payment.jsx';
import DoctorAppointments from './pages/doctor/DoctorAppointments.jsx';
import DoctorAppointmentDetail from './pages/doctor/DoctorAppointmentDetail.jsx';
import DoctorSchedule from './pages/doctor/DoctorSchedule.jsx';
import StaffAppointments from './pages/staff/StaffAppointments.jsx';
import DoctorSchedules from './pages/staff/DoctorSchedules.jsx';
import Records from './pages/staff/Records.jsx';
import StaffChat from './pages/staff/StaffChat.jsx';
import AdminCustomers from './pages/admin/AdminCustomers.jsx';
import AdminStaff from './pages/admin/AdminStaff.jsx';
import AdminServices from './pages/admin/AdminServices.jsx';
import AdminSchedules from './pages/admin/AdminSchedules.jsx';
import AdminAppointments from './pages/admin/AdminAppointments.jsx';
import AdminPets from './pages/admin/AdminPets.jsx';
import AdminContents from './pages/admin/AdminContents.jsx';
import AdminReviews from './pages/admin/AdminReviews.jsx';
import AdminPosts from './pages/admin/AdminPosts.jsx';

const only = (roles, el) => <RequireRole roles={roles}>{el}</RequireRole>;
const CUSTOMER = ['CUSTOMER'];
const DOCTOR = ['DOCTOR'];
const STAFF = ['NURSE', 'ADMIN'];
const ADMIN = ['ADMIN'];

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="dich-vu" element={<Services />} />
        <Route path="dich-vu/:id" element={<ServiceDetail />} />
        <Route path="dang-nhap" element={<Login />} />
        <Route path="tin-tuc" element={<Posts />} />
        <Route path="tin-tuc/:id" element={<PostDetail />} />

        <Route path="tai-khoan" element={only(CUSTOMER, <Profile />)} />
        <Route path="thu-cung" element={only(CUSTOMER, <MyPets />)} />
        <Route path="thu-cung/:id" element={only(CUSTOMER, <PetDetail />)} />
        <Route path="dich-vu-da-chon" element={only(CUSTOMER, <SelectedServices />)} />
        <Route path="dat-lich" element={only(CUSTOMER, <Booking />)} />
        <Route path="lich-hen" element={only(CUSTOMER, <MyAppointments />)} />
        <Route path="lich-hen/:id" element={only(CUSTOMER, <AppointmentDetail />)} />
        <Route path="lich-hen/:id/thanh-toan" element={only(CUSTOMER, <Payment />)} />

        <Route path="bac-si/lich-hen" element={only(DOCTOR, <DoctorAppointments />)} />
        <Route path="bac-si/lich-hen/:id" element={only(DOCTOR, <DoctorAppointmentDetail />)} />
        <Route path="bac-si/lich-lam-viec" element={only(DOCTOR, <DoctorSchedule />)} />

        <Route path="y-ta/lich-hen" element={only(STAFF, <StaffAppointments />)} />
        <Route path="y-ta/lich-bac-si" element={only(STAFF, <DoctorSchedules />)} />
        <Route path="y-ta/ho-so" element={only(STAFF, <Records />)} />
        <Route path="y-ta/chat" element={only(STAFF, <StaffChat />)} />

        <Route path="admin/lich-hen" element={only(ADMIN, <AdminAppointments />)} />
        <Route path="admin/lich-bac-si" element={only(ADMIN, <AdminSchedules />)} />
        <Route path="admin/dich-vu" element={only(ADMIN, <AdminServices />)} />
        <Route path="admin/khach-hang" element={only(ADMIN, <AdminCustomers />)} />
        <Route path="admin/nhan-vien" element={only(ADMIN, <AdminStaff />)} />
        <Route path="admin/thu-cung" element={only(ADMIN, <AdminPets />)} />
        <Route path="admin/noi-dung" element={only(ADMIN, <AdminContents />)} />
        <Route path="admin/danh-gia" element={only(ADMIN, <AdminReviews />)} />
        <Route path="admin/bai-viet" element={only(ADMIN, <AdminPosts />)} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
