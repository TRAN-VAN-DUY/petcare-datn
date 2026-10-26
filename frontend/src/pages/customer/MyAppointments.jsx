import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, MenuItem, Paper, TextField } from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { APPOINTMENT_STATUS } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import Loading from '../../components/Loading.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import AppointmentTable from '../../components/AppointmentTable.jsx';

export default function MyAppointments() {
  const [filter, setFilter] = useState({ petId: '', status: '', from: '', to: '' });
  const pets = useFetch(() => api.get('/me/pets'), []);
  const list = useFetch(() => api.get('/me/appointments', filter), [filter]);
  const navigate = useNavigate();
  const set = (k) => (e) => setFilter({ ...filter, [k]: e.target.value });

  return (
    <div>
      <PageHeader title="Lịch hẹn của tôi" />
      <Paper className="mb-4 p-4">
        <Box className="grid gap-3 md:grid-cols-4">
          <TextField select size="small" label="Thú cưng" value={filter.petId} onChange={set('petId')}>
            <MenuItem value="">Tất cả</MenuItem>
            {(pets.data || []).map((p) => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Trạng thái" value={filter.status} onChange={set('status')}>
            <MenuItem value="">Tất cả</MenuItem>
            {Object.entries(APPOINTMENT_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
          </TextField>
          <TextField size="small" type="date" label="Từ ngày" value={filter.from} onChange={set('from')} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField size="small" type="date" label="Đến ngày" value={filter.to} onChange={set('to')} slotProps={{ inputLabel: { shrink: true } }} />
        </Box>
      </Paper>
      <ErrorAlert error={list.error} onRetry={list.reload} />
      {list.loading ? (
        <Loading />
      ) : list.data.length ? (
        <AppointmentTable rows={list.data} showReview onRowClick={(a) => navigate(`/lich-hen/${a.id}`)} />
      ) : (
        <EmptyState text="Chưa có dữ liệu lịch hẹn." />
      )}
    </div>
  );
}
