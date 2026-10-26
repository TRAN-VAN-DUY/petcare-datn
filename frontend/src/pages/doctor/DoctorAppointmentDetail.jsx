import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Alert, Box, Button, Checkbox, FormControlLabel, Paper, TextField, Typography } from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { useNotify } from '../../context/NotifyContext.jsx';
import Loading from '../../components/Loading.jsx';
import AppointmentInfo from '../../components/AppointmentInfo.jsx';
import RecordList from '../../components/RecordList.jsx';

export default function DoctorAppointmentDetail() {
  const { id } = useParams();
  const notify = useNotify();
  const { data: a, loading, error, setData } = useFetch(() => api.get(`/doctor/appointments/${id}`), [id]);
  const [form, setForm] = useState({ notes: '', healthStatus: '', weightKg: '' });
  const [done, setDone] = useState([]);

  useEffect(() => {
    if (!a) return;
    setForm({ notes: a.record?.notes || '', healthStatus: a.record?.health_status || '', weightKg: a.record?.weight_kg ?? '' });
    setDone(a.services.filter((s) => s.is_done).map((s) => s.id));
  }, [a]);

  if (loading) return <Loading />;
  if (error) return <Alert severity="error">{error.message}</Alert>;
  const locked = ['COMPLETED', 'CANCELLED'].includes(a.status);
  const allDone = done.length === a.services.length;

  const save = async (complete) => {
    try {
      const updated = await api.put(`/doctor/appointments/${id}/record`, { ...form, doneServiceIds: done, complete });
      setData({ ...a, ...updated });
      notify(complete ? 'Lịch hẹn đã hoàn thành, email đã gửi cho khách' : 'Đã lưu hồ sơ bệnh án');
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <div className="grid gap-4">
      <AppointmentInfo a={a} showCustomer />
      <Paper className="p-5">
        <Typography fontWeight={700} className="!mb-3">Hồ sơ bệnh án</Typography>
        <Box className="grid gap-3 md:grid-cols-2">
          <TextField label="Ghi chú khám chữa bệnh" required multiline minRows={4} className="md:col-span-2" disabled={locked} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <TextField label="Tình trạng sức khỏe" disabled={locked} value={form.healthStatus} onChange={(e) => setForm({ ...form, healthStatus: e.target.value })} />
          <TextField label="Cân nặng tại lần khám (kg)" type="number" disabled={locked} value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} />
        </Box>
        <Typography fontWeight={600} className="!mt-4">Dịch vụ đã thực hiện xong</Typography>
        {a.services.map((s) => (
          <FormControlLabel
            key={s.id}
            className="!flex"
            disabled={locked}
            control={<Checkbox checked={done.includes(s.id)} onChange={() => setDone((d) => (d.includes(s.id) ? d.filter((x) => x !== s.id) : [...d, s.id]))} />}
            label={s.service_name}
          />
        ))}
        {!locked && (
          <Box className="mt-3 flex gap-2">
            <Button variant="outlined" onClick={() => save(false)}>Lưu hồ sơ</Button>
            <Button variant="contained" color="success" disabled={!allDone} onClick={() => save(true)}>
              Hoàn thành lịch hẹn (COMPLETED)
            </Button>
          </Box>
        )}
      </Paper>
      <Paper className="p-5">
        <Typography fontWeight={700} className="!mb-2">Lịch sử khám trước đó</Typography>
        <RecordList records={a.history} emptyText="Chưa có lần khám trước." />
      </Paper>
    </div>
  );
}
