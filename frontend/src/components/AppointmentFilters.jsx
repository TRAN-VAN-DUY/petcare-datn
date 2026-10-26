import { Box, MenuItem, Paper, TextField } from '@mui/material';
import { api } from '../api/client.js';
import { useFetch } from '../hooks.js';
import { APPOINTMENT_STATUS } from '../utils/format.js';

// Bộ lọc lịch hẹn cho Y tá/Admin: ngày, bác sĩ, trạng thái, tên khách/thú cưng
export default function AppointmentFilters({ filter, onChange }) {
  const doctors = useFetch(() => api.get('/doctors'), []);
  const set = (k) => (e) => onChange({ ...filter, [k]: e.target.value });
  return (
    <Paper className="mb-4 p-4">
      <Box className="grid gap-3 md:grid-cols-5">
        <TextField size="small" type="date" label="Từ ngày" value={filter.from} onChange={set('from')} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField size="small" type="date" label="Đến ngày" value={filter.to} onChange={set('to')} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField select size="small" label="Bác sĩ" value={filter.doctorId} onChange={set('doctorId')}>
          <MenuItem value="">Tất cả</MenuItem>
          {(doctors.data || []).map((d) => <MenuItem key={d.id} value={d.id}>{d.full_name}</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Trạng thái" value={filter.status} onChange={set('status')}>
          <MenuItem value="">Tất cả</MenuItem>
          {Object.entries(APPOINTMENT_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
        </TextField>
        <TextField size="small" label="Tên khách / thú cưng" value={filter.keyword} onChange={set('keyword')} />
      </Box>
    </Paper>
  );
}
