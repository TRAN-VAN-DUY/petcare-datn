import { useState } from 'react';
import { Box, MenuItem, TextField } from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { mondayOf, toDateInput } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import Loading from '../../components/Loading.jsx';
import WeekSchedule, { WeekNav } from '../../components/WeekSchedule.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';

export default function DoctorSchedules() {
  const [weekStart, setWeekStart] = useState(mondayOf(toDateInput()));
  const [doctorId, setDoctorId] = useState('');
  const doctors = useFetch(() => api.get('/doctors'), []);
  const data = useFetch(() => api.get('/staff/doctor-schedules', { weekStart, doctorId }), [weekStart, doctorId], { fallback: null });

  return (
    <div className="grid gap-4">
      <PageHeader title="Lịch làm việc của bác sĩ" subtitle="Các buổi nghỉ đã được Admin duyệt được đánh dấu màu vàng" />
      <Box className="flex flex-wrap items-center gap-3">
        <WeekNav weekStart={weekStart} onChange={setWeekStart} />
        <TextField select size="small" label="Bác sĩ" value={doctorId} onChange={(e) => setDoctorId(e.target.value)} sx={{ minWidth: 200 }}>
          <MenuItem value="">Tất cả</MenuItem>
          {(doctors.data || []).map((d) => <MenuItem key={d.id} value={d.id}>{d.full_name}</MenuItem>)}
        </TextField>
      </Box>
      <ErrorAlert error={data.error} onRetry={data.reload} />
      {data.loading ? <Loading /> : data.data && <WeekSchedule weekStart={data.data.weekStart} doctors={data.data.doctors} />}
    </div>
  );
}
