import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, MenuItem, Paper, TextField } from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { APPOINTMENT_STATUS, addDays, toDateInput } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import Loading from '../../components/Loading.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import AppointmentTable from '../../components/AppointmentTable.jsx';

export default function DoctorAppointments() {
  const today = toDateInput();
  const [filter, setFilter] = useState({ from: today, to: today, status: '' });
  const list = useFetch(() => api.get('/doctor/appointments', filter), [filter]);
  const navigate = useNavigate();
  const set = (k) => (e) => setFilter({ ...filter, [k]: e.target.value });

  return (
    <div>
      <PageHeader title="Lịch hẹn được phân công" />
      <Paper className="mb-4 p-4">
        <Box className="grid gap-3 md:grid-cols-4">
          <TextField size="small" type="date" label="Từ ngày" value={filter.from} onChange={set('from')} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField size="small" type="date" label="Đến ngày" value={filter.to} onChange={set('to')} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField select size="small" label="Trạng thái" value={filter.status} onChange={set('status')}>
            <MenuItem value="">Tất cả</MenuItem>
            {Object.entries(APPOINTMENT_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Nhanh" value="" onChange={(e) => setFilter({ ...filter, from: today, to: e.target.value === 'week' ? addDays(today, 6) : today })}>
            <MenuItem value="day">Hôm nay</MenuItem>
            <MenuItem value="week">7 ngày tới</MenuItem>
          </TextField>
        </Box>
      </Paper>
      <ErrorAlert error={list.error} onRetry={list.reload} />
      {list.loading ? (
        <Loading />
      ) : list.data.length ? (
        <AppointmentTable rows={list.data} showCustomer onRowClick={(a) => navigate(`/bac-si/lich-hen/${a.id}`)} />
      ) : (
        <EmptyState text="Không có lịch hẹn." />
      )}
    </div>
  );
}
