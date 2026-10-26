import { Box, Checkbox, List, ListItem, ListItemIcon, ListItemText, Paper, Typography } from '@mui/material';
import { APPOINTMENT_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, dateTime, money } from '../utils/format.js';
import StatusChip from './StatusChip.jsx';

// Thông tin lịch hẹn + danh sách dịch vụ kèm trạng thái hoàn thành
export default function AppointmentInfo({ a, showCustomer = false }) {
  return (
    <Paper className="p-5">
      <Box className="mb-3 flex flex-wrap items-center gap-2">
        <Typography variant="h6" fontWeight={700} className="flex-1">
          Lịch hẹn #{a.id}
        </Typography>
        <StatusChip map={APPOINTMENT_STATUS} value={a.status} />
        <StatusChip map={PAYMENT_STATUS} value={a.payment_status} />
      </Box>
      <Box className="grid gap-2 text-sm md:grid-cols-2">
        <div>Thời gian: <b>{dateTime(a.start_at)}</b> – {a.end_at.slice(11, 16)}</div>
        <div>Bác sĩ: <b>{a.doctor_name}</b></div>
        <div>Thú cưng: <b>{a.pet_name}</b> ({a.pet_species})</div>
        <div>Thanh toán: {PAYMENT_METHOD[a.payment_method]}</div>
        {showCustomer && <div>Khách hàng: <b>{a.customer_name}</b> · {a.customer_phone || a.customer_email}</div>}
        {a.note && <div className="md:col-span-2">Ghi chú: {a.note}</div>}
        {a.cancel_reason && <div className="text-red-600 md:col-span-2">Lý do hủy: {a.cancel_reason}</div>}
      </Box>
      <List dense className="mt-2">
        {a.services.map((s) => (
          <ListItem key={s.id} disableGutters secondaryAction={money(s.price)}>
            <ListItemIcon sx={{ minWidth: 36 }}>
              <Checkbox edge="start" checked={Boolean(s.is_done)} disabled size="small" />
            </ListItemIcon>
            <ListItemText primary={s.service_name} secondary={`${s.duration_minutes} phút · ${s.is_done ? 'Đã hoàn thành' : 'Chưa thực hiện'}`} />
          </ListItem>
        ))}
      </List>
      <Typography align="right" className="border-t border-gray-200 pt-2">
        Tổng tiền: <b className="text-teal-700">{money(a.total_amount)}</b>
      </Typography>
    </Paper>
  );
}
