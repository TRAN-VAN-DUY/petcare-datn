import { useState } from 'react';
import {
  Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper,
  Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { useNotify } from '../../context/NotifyContext.jsx';
import { LEAVE_STATUS, SESSION_LABEL, WEEKDAYS, dateOnly, mondayOf, toDateInput } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import Loading from '../../components/Loading.jsx';
import StatusChip from '../../components/StatusChip.jsx';
import WeekSchedule, { WeekNav } from '../../components/WeekSchedule.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';

// Sửa lịch tuần của một bác sĩ
function ScheduleDialog({ doctor, onClose, onSaved }) {
  const notify = useNotify();
  const [days, setDays] = useState(() =>
    [1, 2, 3, 4, 5, 6, 7].map((wd) => {
      const s = doctor.schedule.find((x) => x.weekday === wd);
      return { weekday: wd, on: Boolean(s), startTime: s?.start_time || '08:00', endTime: s?.end_time || '16:00' };
    }),
  );
  const set = (i, k, v) => setDays(days.map((d, j) => (j === i ? { ...d, [k]: v } : d)));
  const save = async () => {
    try {
      await api.put(`/admin/doctors/${doctor.doctorId}/schedule`, { days: days.filter((d) => d.on) });
      notify('Đã lưu lịch làm việc');
      onSaved();
    } catch (e) {
      notify(e.message, 'error');
    }
  };
  return (
    <Dialog open onClose={onClose}>
      <DialogTitle>Lịch làm việc · {doctor.doctorName}</DialogTitle>
      <DialogContent>
        {days.map((d, i) => (
          <Box key={d.weekday} className="flex items-center gap-2 py-1">
            <Checkbox checked={d.on} onChange={(e) => set(i, 'on', e.target.checked)} />
            <span className="w-20">{WEEKDAYS[d.weekday]}</span>
            <TextField size="small" type="time" disabled={!d.on} value={d.startTime} onChange={(e) => set(i, 'startTime', e.target.value)} />
            <TextField size="small" type="time" disabled={!d.on} value={d.endTime} onChange={(e) => set(i, 'endTime', e.target.value)} />
          </Box>
        ))}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" onClick={save}>Lưu</Button>
      </DialogActions>
    </Dialog>
  );
}

export default function AdminSchedules() {
  const notify = useNotify();
  const [weekStart, setWeekStart] = useState(mondayOf(toDateInput()));
  const [leaveStatus, setLeaveStatus] = useState('PENDING');
  const [editing, setEditing] = useState(null);
  const [review, setReview] = useState(null); // { leave, status, rejectReason }
  const schedules = useFetch(() => api.get('/staff/doctor-schedules', { weekStart }), [weekStart], { fallback: null });
  const leaves = useFetch(() => api.get('/admin/leaves', { status: leaveStatus }), [leaveStatus]);

  const submitReview = async () => {
    try {
      await api.put(`/admin/leaves/${review.leave.id}`, { status: review.status, rejectReason: review.rejectReason });
      notify(review.status === 'APPROVED' ? 'Đã duyệt yêu cầu nghỉ' : 'Đã từ chối yêu cầu nghỉ');
      setReview(null);
      leaves.reload();
      schedules.reload();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <div className="grid gap-4">
      <PageHeader title="Lịch làm việc và lịch nghỉ của bác sĩ" />

      <Paper className="p-4">
        <Box className="mb-2 flex items-center justify-between">
          <Typography fontWeight={700}>Yêu cầu nghỉ</Typography>
          <TextField select size="small" value={leaveStatus} onChange={(e) => setLeaveStatus(e.target.value)}>
            <MenuItem value="PENDING">Chờ duyệt</MenuItem>
            <MenuItem value="APPROVED">Đã duyệt</MenuItem>
            <MenuItem value="REJECTED">Từ chối</MenuItem>
            <MenuItem value="">Tất cả</MenuItem>
          </TextField>
        </Box>
        {leaves.loading ? <Loading /> : (
          <Table size="small">
            <TableHead>
              <TableRow><TableCell>Bác sĩ</TableCell><TableCell>Ngày</TableCell><TableCell>Buổi</TableCell><TableCell>Lý do</TableCell><TableCell>Trạng thái</TableCell><TableCell /></TableRow>
            </TableHead>
            <TableBody>
              {leaves.data.length === 0 && <TableRow><TableCell colSpan={6} align="center">Không có yêu cầu.</TableCell></TableRow>}
              {leaves.data.map((l) => (
                <TableRow key={l.id}>
                  <TableCell>{l.doctor_name}</TableCell>
                  <TableCell>{dateOnly(l.leave_date)}</TableCell>
                  <TableCell>{SESSION_LABEL[l.session]}</TableCell>
                  <TableCell>
                    {l.reason}
                    {l.hasAppointments && <div className="text-xs text-red-600">⚠ Đã có lịch hẹn của khách trong buổi này</div>}
                  </TableCell>
                  <TableCell><StatusChip map={LEAVE_STATUS} value={l.status} /></TableCell>
                  <TableCell align="right">
                    {l.status === 'PENDING' && <Button size="small" onClick={() => setReview({ leave: l, status: 'APPROVED', rejectReason: '' })}>Xử lý</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>

      <WeekNav weekStart={weekStart} onChange={setWeekStart} />
      <ErrorAlert error={schedules.error || leaves.error} onRetry={() => { schedules.reload(); leaves.reload(); }} />
      {schedules.loading ? <Loading /> : schedules.data && (
        <>
          <WeekSchedule weekStart={schedules.data.weekStart} doctors={schedules.data.doctors} />
          <Box className="flex flex-wrap gap-2">
            {schedules.data.doctors.map((d) => (
              <Button key={d.doctorId} size="small" variant="outlined" onClick={() => setEditing(d)}>Sửa lịch {d.doctorName}</Button>
            ))}
          </Box>
        </>
      )}

      {editing && <ScheduleDialog doctor={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); schedules.reload(); }} />}

      <Dialog open={Boolean(review)} onClose={() => setReview(null)} fullWidth maxWidth="sm">
        <DialogTitle>Xử lý yêu cầu nghỉ</DialogTitle>
        {review && (
          <DialogContent className="grid gap-3">
            <Typography>
              {review.leave.doctor_name} · {dateOnly(review.leave.leave_date)} · {SESSION_LABEL[review.leave.session]}
            </Typography>
            <Typography color="text.secondary">Lý do: {review.leave.reason}</Typography>
            {review.leave.hasAppointments && <Alert severity="warning">Bác sĩ đã có lịch hẹn của khách trong buổi này. Cân nhắc từ chối kèm lý do.</Alert>}
            <TextField select label="Quyết định" value={review.status} onChange={(e) => setReview({ ...review, status: e.target.value })}>
              <MenuItem value="APPROVED">Duyệt</MenuItem>
              <MenuItem value="REJECTED">Từ chối</MenuItem>
            </TextField>
            {review.status === 'REJECTED' && <TextField label="Lý do từ chối" value={review.rejectReason} onChange={(e) => setReview({ ...review, rejectReason: e.target.value })} />}
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setReview(null)}>Hủy</Button>
          <Button variant="contained" onClick={submitReview}>Xác nhận</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
