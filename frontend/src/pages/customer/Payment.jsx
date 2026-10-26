import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Alert, Box, Button, CircularProgress, Paper, Typography } from '@mui/material';
import { api } from '../../api/client.js';
import { useNotify } from '../../context/NotifyContext.jsx';
import PaymentQr from '../../components/PaymentQr.jsx';

export default function Payment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useNotify();
  const [qr, setQr] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.post(`/me/appointments/${id}/payment-qr`).then(setQr).catch(setError);
  }, [id]);

  // Hệ thống nhận webhook từ payOS; trang này hỏi lại trạng thái mỗi 3 giây.
  useEffect(() => {
    if (!qr) return undefined;
    const timer = setInterval(async () => {
      const s = await api.get(`/me/appointments/${id}/payment-status`).catch(() => null);
      if (s?.paymentStatus === 'PAID') {
        clearInterval(timer);
        notify('Thanh toán thành công. Email xác nhận đã được gửi.');
        navigate('/lich-hen');
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [qr, id, navigate, notify]);

  return (
    <Box className="flex justify-center">
      <Paper className="w-full max-w-md p-6">
        <Typography variant="h6" fontWeight={700} align="center" className="!mb-4">
          Thanh toán lịch hẹn #{id}
        </Typography>
        {error && (
          <Alert severity="error" action={<Button onClick={() => navigate(`/lich-hen/${id}`)}>Xem lịch hẹn</Button>}>
            {error.message}
          </Alert>
        )}
        {!qr && !error && <Box className="flex justify-center py-10"><CircularProgress /></Box>}
        {qr && (
          <>
            <PaymentQr qr={qr} />
            <Box className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-500">
              <CircularProgress size={16} /> Đang chờ xác nhận thanh toán…
            </Box>
            <Button fullWidth className="!mt-4" onClick={() => navigate(`/lich-hen/${id}`)}>
              Để sau, thanh toán tại quầy
            </Button>
          </>
        )}
      </Paper>
    </Box>
  );
}
