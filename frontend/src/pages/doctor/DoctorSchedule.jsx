import { useState } from 'react';
import { Box, Button, MenuItem, Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { useNotify } from '../../context/NotifyContext.jsx';
import { LEAVE_STATUS, SESSION_LABEL, addDays, dateOnly, mondayOf, toDateInput } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import Loading from '../../components/Loading.jsx';
import StatusChip from '../../components/StatusChip.jsx';
import WeekSchedule, { WeekNav } from '../../components/WeekSchedule.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';

export default function DoctorSchedule() {
  const notify = useNotify();
  const [weekStart, setWeekStart] = useState(mondayOf(toDateInput()));
  const { data, loading, error, reload } = useFetch(() => api.get('/doctor/schedule', { weekStart }), [weekStart], { fallback: null });
  const nextMonday = addDays(mondayOf(toDateInput()), 7);
  const [form, setForm] = useState({ leaveDate: nextMonday, session: 'MORNING', reason: '' });

  const submit = async () => {
    try {
      const leave = await api.post('/doctor/leaves', form);
      notify(leave.hasAppointments ? 'Đã gửi yêu cầu. Lưu ý: buổi này đã có lịch hẹn, Admin sẽ cân nhắc.' : 'Đã gửi yêu cầu nghỉ, chờ Admin duyệt', leave.hasAppointments ? 'warning' : 'success');
      setForm({ ...form, reason: '' });
      reload();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <div className="grid gap-4">
      <PageHeader title="Lịch làm việc" subtitle="Mặc định thứ Hai – thứ Bảy, 08:00–16:00. Nghỉ thêm tối đa một buổi mỗi tuần, cần Admin duyệt." />

      {data?.requests?.length > 0 && (
        <Paper className="p-4">
          <Typography fontWeight={700} className="!mb-2">Yêu cầu nghỉ của tôi</Typography>
          <Table size="small">
            <TableHead>
              <TableRow><TableCell>Ngày</TableCell><TableCell>Buổi</TableCell><TableCell>Lý do</TableCell><TableCell>Trạng thái</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {data.requests.slice(0, 6).map((l) => (
                <TableRow key={l.id}>
                  <TableCell>{dateOnly(l.leave_date)}</TableCell>
                  <TableCell>{SESSION_LABEL[l.session]}</TableCell>
                  <TableCell>{l.reason}{l.reject_reason && <div className="text-xs text-red-600">Từ chối: {l.reject_reason}</div>}</TableCell>
                  <TableCell><StatusChip map={LEAVE_STATUS} value={l.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}

      <Box className="flex flex-wrap items-center justify-between gap-2">
        <WeekNav weekStart={weekStart} onChange={setWeekStart} />
      </Box>
      <ErrorAlert error={error} onRetry={reload} />
      {loading ? <Loading /> : data && <WeekSchedule weekStart={data.weekStart} doctors={[{ doctorId: 0, ...data.doctors[0] }]} showName={false} />}

      <Paper className="p-4">
        <Typography fontWeight={700} className="!mb-3">Đăng ký lịch nghỉ</Typography>
        <Box className="grid gap-3 md:grid-cols-[180px_180px_1fr_auto]">
          <TextField size="small" type="date" label="Ngày nghỉ" value={form.leaveDate} onChange={(e) => setForm({ ...form, leaveDate: e.target.value })} slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: nextMonday } }} />
          <TextField size="small" select label="Buổi" value={form.session} onChange={(e) => setForm({ ...form, session: e.target.value })}>
            <MenuItem value="MORNING">Buổi sáng (08–12h)</MenuItem>
            <MenuItem value="AFTERNOON">Buổi chiều (12–16h)</MenuItem>
          </TextField>
          <TextField size="small" label="Lý do" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          <Button variant="contained" onClick={submit}>Gửi yêu cầu</Button>
        </Box>
      </Paper>
    </div>
  );
}
