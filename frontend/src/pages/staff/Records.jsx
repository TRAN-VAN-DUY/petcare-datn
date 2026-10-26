import { useState } from 'react';
import { Box, Dialog, DialogContent, MenuItem, Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField } from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { PAYMENT_STATUS, dateTime } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import Loading from '../../components/Loading.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import StatusChip from '../../components/StatusChip.jsx';
import StaffAppointmentDialog from '../../components/StaffAppointmentDialog.jsx';

export default function Records() {
  const [filter, setFilter] = useState({ keyword: '', doctorId: '', paymentStatus: '', from: '', to: '' });
  const [openId, setOpenId] = useState(null);
  const doctors = useFetch(() => api.get('/doctors'), []);
  const list = useFetch(() => api.get('/staff/records', filter), [filter]);
  const set = (k) => (e) => setFilter({ ...filter, [k]: e.target.value });

  return (
    <div>
      <PageHeader title="Hồ sơ bệnh án" />
      <Paper className="mb-4 p-4">
        <Box className="grid gap-3 md:grid-cols-5">
          <TextField size="small" label="Tên chủ, tên thú cưng, mã hồ sơ" value={filter.keyword} onChange={set('keyword')} />
          <TextField size="small" type="date" label="Từ ngày" value={filter.from} onChange={set('from')} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField size="small" type="date" label="Đến ngày" value={filter.to} onChange={set('to')} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField select size="small" label="Bác sĩ" value={filter.doctorId} onChange={set('doctorId')}>
            <MenuItem value="">Tất cả</MenuItem>
            {(doctors.data || []).map((d) => <MenuItem key={d.id} value={d.id}>{d.full_name}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Thanh toán" value={filter.paymentStatus} onChange={set('paymentStatus')}>
            <MenuItem value="">Tất cả</MenuItem>
            <MenuItem value="UNPAID">Chưa thanh toán</MenuItem>
            <MenuItem value="PAID">Đã thanh toán</MenuItem>
          </TextField>
        </Box>
      </Paper>
      <ErrorAlert error={list.error} onRetry={list.reload} />
      {list.loading ? (
        <Loading />
      ) : list.data.length ? (
        <Paper>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Mã hồ sơ</TableCell><TableCell>Ngày khám</TableCell><TableCell>Chủ</TableCell><TableCell>Thú cưng</TableCell>
                <TableCell>Bác sĩ</TableCell><TableCell>Ghi chú</TableCell><TableCell>Thanh toán</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {list.data.map((r) => (
                <TableRow key={r.id} hover sx={{ cursor: 'pointer' }} onClick={() => setOpenId(r.appointment_id)}>
                  <TableCell>HS{r.id}</TableCell>
                  <TableCell>{dateTime(r.start_at)}</TableCell>
                  <TableCell>{r.owner_name}</TableCell>
                  <TableCell>{r.pet_name}</TableCell>
                  <TableCell>{r.doctor_name}</TableCell>
                  <TableCell className="max-w-xs truncate">{r.notes}</TableCell>
                  <TableCell><StatusChip map={PAYMENT_STATUS} value={r.payment_status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      ) : (
        <EmptyState text="Không có kết quả." />
      )}
      <StaffAppointmentDialog id={openId} onClose={() => setOpenId(null)} onChanged={list.reload} />
    </div>
  );
}
