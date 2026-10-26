import { useState } from 'react';
import { Link as RouterLink, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import {
  AppBar, Avatar, Box, Button, Container, Dialog, DialogActions, DialogContent, DialogTitle, Divider,
  Drawer, IconButton, List, ListItemButton, ListItemText, Menu, MenuItem, Toolbar, Typography,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import PetsIcon from '@mui/icons-material/Pets';
import { useAuth } from '../context/AuthContext.jsx';
import ChatWidget from './ChatWidget.jsx';
import ErrorBoundary from './ErrorBoundary.jsx';
import PinnedPostBar from './PinnedPostBar.jsx';
import NotificationBell from './NotificationBell.jsx';

const NAV = {
  GUEST: [
    { to: '/', label: 'Trang chủ' },
    { to: '/dich-vu', label: 'Dịch vụ' },
    { to: '/tin-tuc', label: 'Tin tức' },
  ],
  CUSTOMER: [
    { to: '/', label: 'Trang chủ' },
    { to: '/dich-vu', label: 'Dịch vụ' },
    { to: '/dich-vu-da-chon', label: 'Dịch vụ đã chọn' },
    { to: '/lich-hen', label: 'Lịch hẹn' },
    { to: '/tin-tuc', label: 'Tin tức' },
  ],
  DOCTOR: [
    { to: '/bac-si/lich-hen', label: 'Lịch hẹn của tôi' },
    { to: '/bac-si/lich-lam-viec', label: 'Lịch làm việc' },
  ],
  NURSE: [
    { to: '/y-ta/lich-hen', label: 'Lịch hẹn' },
    { to: '/y-ta/lich-bac-si', label: 'Lịch bác sĩ' },
    { to: '/y-ta/ho-so', label: 'Hồ sơ bệnh án' },
    { to: '/y-ta/chat', label: 'Tư vấn chat' },
  ],
  ADMIN: [
    { to: '/admin/lich-hen', label: 'Lịch hẹn' },
    { to: '/admin/lich-bac-si', label: 'Lịch bác sĩ' },
    { to: '/admin/dich-vu', label: 'Dịch vụ' },
    { to: '/admin/khach-hang', label: 'Khách hàng' },
    { to: '/admin/nhan-vien', label: 'Nhân viên' },
    { to: '/admin/thu-cung', label: 'Thú cưng' },
    { to: '/admin/danh-gia', label: 'Đánh giá' },
    { to: '/admin/bai-viet', label: 'Bài viết' },
    { to: '/admin/noi-dung', label: 'Nội dung' },
    { to: '/y-ta/chat', label: 'Tư vấn chat' },
  ],
};

const CUSTOMER_MENU = [
  { to: '/tai-khoan', label: 'Thông tin cá nhân' },
  { to: '/thu-cung', label: 'Thú cưng của tôi' },
  { to: '/lich-hen', label: 'Lịch hẹn của tôi' },
  { to: '/thu-cung', label: 'Hồ sơ khám bệnh' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [anchor, setAnchor] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const nav = NAV[user?.role || 'GUEST'];
  const isCustomerSide = !user || user.role === 'CUSTOMER';

  const doLogout = async () => {
    setConfirmLogout(false);
    await logout();
    navigate('/');
  };

  return (
    <Box className="flex min-h-screen flex-col">
      <AppBar position="sticky" color="inherit" sx={{ borderBottom: '1px solid #e5e7eb' }}>
        <Toolbar className="gap-2">
          <IconButton className="md:!hidden" onClick={() => setDrawer(true)}>
            <MenuIcon />
          </IconButton>
          <RouterLink to="/" className="flex items-center gap-2 text-teal-700 no-underline">
            <PetsIcon />
            <Typography variant="h6" fontWeight={700}>
              Thú Cưng
            </Typography>
          </RouterLink>
          <Box className="ml-6 hidden flex-1 gap-1 md:flex">
            {nav.map((n) => (
              <Button key={n.to} component={NavLink} to={n.to} end={n.to === '/'} color="inherit" sx={{ '&.active': { color: 'primary.main', bgcolor: '#ecfdf5' } }}>
                {n.label}
              </Button>
            ))}
          </Box>
          <Box className="ml-auto">
            {user ? (
              <>
                {user.role === 'CUSTOMER' && <NotificationBell />}
                <IconButton onClick={(e) => setAnchor(e.currentTarget)}>
                  <Avatar src={user.avatarUrl} alt={user.fullName} sx={{ width: 34, height: 34 }} />
                </IconButton>
                <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} onClick={() => setAnchor(null)}>
                  <Box className="px-4 py-2">
                    <Typography fontWeight={600}>{user.fullName}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {user.email}
                    </Typography>
                  </Box>
                  <Divider />
                  {user.role === 'CUSTOMER' &&
                    CUSTOMER_MENU.map((m) => (
                      <MenuItem key={m.label} onClick={() => navigate(m.to)}>
                        {m.label}
                      </MenuItem>
                    ))}
                  <MenuItem onClick={() => setConfirmLogout(true)}>Đăng xuất</MenuItem>
                </Menu>
              </>
            ) : (
              <Button variant="contained" onClick={() => navigate('/dang-nhap')}>
                Đăng nhập
              </Button>
            )}
          </Box>
        </Toolbar>
      </AppBar>
      <PinnedPostBar />

      <Drawer open={drawer} onClose={() => setDrawer(false)}>
        <List sx={{ width: 240 }} onClick={() => setDrawer(false)}>
          {nav.map((n) => (
            <ListItemButton key={n.to} component={NavLink} to={n.to}>
              <ListItemText primary={n.label} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>

      <Container maxWidth="lg" className="flex-1 py-6">
        <ErrorBoundary resetKey={location.pathname}>
          <Outlet />
        </ErrorBoundary>
      </Container>

      <Box component="footer" className="border-t border-gray-200 bg-white py-6 text-center text-sm text-gray-500">
        Phòng khám Thú Cưng · Thứ Hai – Thứ Bảy, 08:00–16:00
      </Box>

      {isCustomerSide && <ChatWidget />}

      <Dialog open={confirmLogout} onClose={() => setConfirmLogout(false)}>
        <DialogTitle>Đăng xuất?</DialogTitle>
        <DialogContent>Bạn có chắc muốn đăng xuất khỏi tài khoản?</DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmLogout(false)}>Hủy</Button>
          <Button variant="contained" onClick={doLogout}>
            Đăng xuất
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
