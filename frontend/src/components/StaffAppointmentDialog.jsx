import { useEffect, useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, MenuItem, TextField } from '@mui/material';
import { api } from '../api/client.js';
import { useNotify } from '../context/NotifyContext.jsx';
import AppointmentInfo from './AppointmentInfo.jsx';
import PaymentQr from './PaymentQr.jsx';
import Loading from './Loading.jsx';

// Chi tiết lịch hẹn cho Y tá/Admin: check-in, thu tiền tại quầy; Admin thêm đổi trạng thái/hủy.
export default function StaffAppointmentDialog({ id, onClose, onChanged, admin = false }) {
  const notify = useNotify();
  const [a, setA] = useState(null);
  const [qr, setQr] = useState(null);
  const [status, setStatus] = useState({ value: '', reason: '' });

  useEffect(() => {
    setA(null);
    setQr(null);
    if (id) api.get(`/staff/appointments/${id}`).then(setA).catch((e) => notify(e.message, 'error'));
  }, [id, notify]);

  // Đang hiện QR tại quầy: hỏi lại trạng thái mỗi 5 giây, khách chuyển xong thì tự cập nhật.
  useEffect(() => {
    if (!qr || !a || a.payment_status === 'PAID') return undefined;
    const timer = setInterval(async () => {
      const updated = await api.get(`/staff/appointments/${a.id}`).catch(() => null);
      if (updated?.payment_status === 'PAID') {
        setA(updated);
        setQr(null);
        notify('Đã nhận được tiền, lịch hẹn chuyển sang Đã thanh toán');
        onChanged?.();
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [qr, a, notify, onChanged]);

  const run = async (fn, msg) => {
    try {
      const updated = await fn();
      if (updated) setA(updated);
      notify(msg);
      onChanged?.();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const open = Boolean(id);
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogContent>
        {!a ? (
          <Loading />
        ) : (
          <div className="grid gap-4">
            <AppointmentInfo a={a} showCustomer />
            {qr && a.payment_status === 'UNPAID' && <PaymentQr qr={qr} />}
            {admin && a.status !== 'COMPLETED' && (
              <Box className="grid gap-2 md:grid-cols-[200px_1fr_auto]">
                <TextField select size="small" label="Đổi trạng thái" value={status.value} onChange={(e) => setStatus({ ...status, value: e.target.value })}>
                  <MenuItem value="BOOKED">Đã đặt</MenuItem>
                  <MenuItem value="CHECKED_IN">Đã check-in</MenuItem>
                  <MenuItem value="IN_PROGRESS">Đang thực hiện</MenuItem>
                  <MenuItem value="CANCELLED">Hủy lịch hẹn</MenuItem>
                </TextField>
                <TextField size="small" label="Lý do hủy" disabled={status.value !== 'CANCELLED'} value={status.reason} onChange={(e) => setStatus({ ...status, reason: e.target.value })} />
                <Button variant="outlined" disabled={!status.value} onClick={() => run(() => api.put(`/admin/appointments/${a.id}/status`, { status: status.value, cancelReason: status.reason }), 'Đã cập nhật lịch hẹn')}>
                  Lưu
                </Button>
              </Box>
            )}
          </div>
        )}
      </DialogContent>
      <DialogActions>
        {a?.status === 'BOOKED' && (
          <Button onClick={() => run(() => api.post(`/staff/appointments/${a.id}/check-in`), 'Đã check-in')}>Check-in</Button>
        )}
        {a && a.payment_status === 'UNPAID' && a.status !== 'CANCELLED' && (
          <>
            <Button onClick={() => api.post(`/staff/appointments/${a.id}/payment-qr`).then(setQr).catch((e) => notify(e.message, 'error'))}>
              Thanh toán (hiện QR)
            </Button>
            <Button variant="contained" onClick={() => run(() => api.post(`/staff/appointments/${a.id}/confirm-payment`), 'Đã xác nhận thanh toán')}>
              Xác nhận thanh toán
            </Button>
          </>
        )}
        <Button onClick={onClose}>Đóng</Button>
      </DialogActions>
    </Dialog>
  );
}
