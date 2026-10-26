import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { Box, CircularProgress, Paper, Typography } from '@mui/material';
import PetsIcon from '@mui/icons-material/Pets';
import GoogleLoginButton from '../../components/GoogleLoginButton.jsx';
import { homeOf, useAuth } from '../../context/AuthContext.jsx';
import { useNotify } from '../../context/NotifyContext.jsx';

export default function Login() {
  const { user, loginWithGoogle } = useAuth();
  const notify = useNotify();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const next = params.get('next');

  if (user && !busy) return <Navigate to={next || homeOf(user.role)} replace />;

  const onCredential = async (credential) => {
    setBusy(true);
    try {
      const u = await loginWithGoogle(credential);
      notify('Đăng nhập thành công');
      navigate(u.role === 'CUSTOMER' && next ? next : homeOf(u.role), { replace: true });
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box className="flex justify-center py-10">
      <Paper className="w-full max-w-md p-8 text-center">
        <PetsIcon color="primary" sx={{ fontSize: 48 }} />
        <Typography variant="h5" fontWeight={700} className="!mt-2">
          Đăng nhập
        </Typography>
        <Typography color="text.secondary" className="!mb-6 !mt-1">
          Dùng tài khoản Google của bạn. Lần đầu đăng nhập, hệ thống tự tạo tài khoản.
        </Typography>
        <Box className="flex justify-center">{busy ? <CircularProgress /> : <GoogleLoginButton onCredential={onCredential} />}</Box>
      </Paper>
    </Box>
  );
}
