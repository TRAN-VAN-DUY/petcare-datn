import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import {
  Alert, Avatar, Box, Button, Chip, FormControlLabel, MenuItem, Paper, Radio, RadioGroup, TextField, Typography,
} from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotify } from '../../context/NotifyContext.jsx';
import { addDays, money, toDateInput } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import Loading from '../../components/Loading.jsx';

const Section = ({ step, title, children }) => (
  <Paper className="p-5">
    <Typography fontWeight={700} className="!mb-3">
      {step}. {title}
    </Typography>
    {children}
  </Paper>
);

export default function Booking() {
  const [params] = useSearchParams();
  const serviceIds = useMemo(() => (params.get('services') || '').split(',').filter(Boolean), [params]);
  const { user, setUser } = useAuth();
  const notify = useNotify();
  const navigate = useNavigate();

  const pets = useFetch(() => api.get('/me/pets'), []);
  const services = useFetch(
    () => Promise.all(serviceIds.map((id) => api.get(`/services/${id}`))),
    [serviceIds.join(',')],
  );

  const [petId, setPetId] = useState('');
  const [contact, setContact] = useState({ phone: user.phone || '', address: user.address || '' });
  const [date, setDate] = useState(toDateInput());
  const [slots, setSlots] = useState(null);
  const [startTime, setStartTime] = useState('');
  const [doctors, setDoctors] = useState(null);
  const [doctorId, setDoctorId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('ONLINE');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const needContact = !user.phone || !user.address;

  useEffect(() => {
    if (pets.data?.length === 1) setPetId(pets.data[0].id);
  }, [pets.data]);

  // Giờ còn trống trong ngày
  useEffect(() => {
    if (!serviceIds.length || !date) return;
    setSlots(null);
    setStartTime('');
    setDoctors(null);
    setDoctorId('');
    api.get('/booking/slots', { date, serviceIds: serviceIds.join(',') }).then((d) => setSlots(d.slots)).catch((e) => notify(e.message, 'error'));
  }, [date, serviceIds, notify]);

  // Bác sĩ nhận được toàn bộ khoảng thời gian
  useEffect(() => {
    if (!startTime) return;
    setDoctors(null);
    setDoctorId('');
    api.get('/booking/doctors', { date, startTime, serviceIds: serviceIds.join(',') }).then(setDoctors).catch((e) => notify(e.message, 'error'));
  }, [startTime, date, serviceIds, notify]);

  if (!serviceIds.length) {
    return <Alert severity="info">Bạn chưa chọn dịch vụ. <RouterLink to="/dich-vu">Chọn dịch vụ</RouterLink></Alert>;
  }
  if (pets.loading || services.loading) return <Loading />;
  if (services.error) return <Alert severity="error">{services.error.message}</Alert>;
  if (!pets.data.length) {
    return (
      <Alert severity="warning" action={<Button component={RouterLink} to="/thu-cung">Thêm thú cưng</Button>}>
        Bạn cần thêm thú cưng trước khi đặt lịch.
      </Alert>
    );
  }

  const totalAmount = services.data.reduce((n, s) => n + s.price, 0);
  const totalDuration = services.data.reduce((n, s) => n + s.duration_minutes, 0);
  const doctor = doctors?.find((d) => d.id === doctorId);

  const submit = async () => {
    if (!petId || !startTime || !doctorId) return notify('Vui lòng chọn đầy đủ thú cưng, khung giờ và bác sĩ', 'warning');
    setSubmitting(true);
    try {
      const a = await api.post('/me/appointments', {
        petId, serviceIds, date, startTime, doctorId, paymentMethod, note, phone: contact.phone, address: contact.address,
      });
      if (needContact) setUser({ ...user, phone: contact.phone, address: contact.address });
      notify('Đặt lịch thành công. Email xác nhận đã được gửi.');
      navigate(paymentMethod === 'ONLINE' ? `/lich-hen/${a.id}/thanh-toan` : `/lich-hen/${a.id}`);
    } catch (e) {
      notify(e.message, 'error');
      if (e.status === 409) setStartTime('');
    } finally {
      setSubmitting(false);
    }
    return undefined;
  };

  return (
    <div className="grid gap-4">
      <PageHeader title="Đặt lịch hẹn" subtitle="Mỗi lượt đặt lịch dành cho một thú cưng" />

      <Section step={1} title="Dịch vụ đã chọn">
        <div className="flex flex-wrap gap-2">
          {services.data.map((s) => <Chip key={s.id} label={`${s.name} · ${money(s.price)} · ${s.duration_minutes}p`} />)}
        </div>
        <Typography className="!mt-3">Tổng: <b>{money(totalAmount)}</b> · {totalDuration} phút</Typography>
      </Section>

      <Section step={2} title="Thú cưng và thông tin liên hệ">
        <Box className="grid gap-3 md:grid-cols-3">
          <TextField select label="Thú cưng" value={petId} onChange={(e) => setPetId(e.target.value)}>
            {pets.data.map((p) => <MenuItem key={p.id} value={p.id}>{p.name} ({p.species})</MenuItem>)}
          </TextField>
          <TextField label="Chủ thú cưng" value={user.fullName} disabled />
          <TextField label="Email" value={user.email} disabled />
          <TextField label="Số điện thoại" required value={contact.phone} disabled={!needContact && Boolean(user.phone)} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
          <TextField label="Địa chỉ" required className="md:col-span-2" value={contact.address} disabled={!needContact && Boolean(user.address)} onChange={(e) => setContact({ ...contact, address: e.target.value })} />
        </Box>
        {needContact && <Typography variant="body2" color="warning.main" className="!mt-2">Lần đặt lịch đầu tiên: vui lòng bổ sung số điện thoại và địa chỉ, thông tin sẽ được lưu cho các lần sau.</Typography>}
      </Section>

      <Section step={3} title="Ngày và khung giờ">
        <TextField type="date" label="Ngày" value={date} onChange={(e) => setDate(e.target.value)} slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: toDateInput(), max: addDays(toDateInput(), 60) } }} />
        <Box className="mt-3 flex flex-wrap gap-2">
          {slots === null && <Typography color="text.secondary">Đang tải khung giờ…</Typography>}
          {slots?.length === 0 && <Alert severity="warning">Ngày này không còn bác sĩ khả dụng, vui lòng chọn ngày khác.</Alert>}
          {slots?.map((s) => (
            <Chip key={s.time} label={s.time} color={startTime === s.time ? 'primary' : 'default'} onClick={() => setStartTime(s.time)} />
          ))}
        </Box>
      </Section>

      {startTime && (
        <Section step={4} title="Chọn bác sĩ">
          {doctors === null && <Typography color="text.secondary">Đang tìm bác sĩ rảnh…</Typography>}
          {doctors?.length === 0 && <Alert severity="warning">Không có bác sĩ khả dụng, vui lòng chọn khung giờ khác.</Alert>}
          <Box className="grid gap-2 md:grid-cols-3">
            {doctors?.map((d) => (
              <Paper key={d.id} onClick={() => setDoctorId(d.id)} className={`flex cursor-pointer items-center gap-3 p-3 ${doctorId === d.id ? '!border-teal-600 !bg-teal-50' : ''}`}>
                <Avatar src={d.avatar_url} />
                <div>
                  <Typography fontWeight={600}>BS. {d.full_name}</Typography>
                  {d.experience_years != null && <Typography variant="body2" color="text.secondary">{d.experience_years} năm kinh nghiệm</Typography>}
                </div>
              </Paper>
            ))}
          </Box>
        </Section>
      )}

      {doctor && (
        <Section step={5} title="Xác nhận và thanh toán">
          <Typography>
            {pets.data.find((p) => p.id === petId)?.name || 'Chưa chọn thú cưng'} · BS. {doctor.full_name} · {startTime} ngày {date.split('-').reverse().join('/')}
          </Typography>
          <Typography className="!mb-2">Tổng tiền: <b className="text-teal-700">{money(totalAmount)}</b></Typography>
          <RadioGroup row value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            <FormControlLabel value="ONLINE" control={<Radio />} label="Thanh toán online (quét mã QR)" />
            <FormControlLabel value="COUNTER" control={<Radio />} label="Thanh toán tại quầy" />
          </RadioGroup>
          <TextField fullWidth label="Ghi chú cho phòng khám" multiline minRows={2} className="!my-3" value={note} onChange={(e) => setNote(e.target.value)} />
          <Button variant="contained" size="large" disabled={submitting} onClick={submit}>
            Xác nhận đặt lịch
          </Button>
        </Section>
      )}
    </div>
  );
}
