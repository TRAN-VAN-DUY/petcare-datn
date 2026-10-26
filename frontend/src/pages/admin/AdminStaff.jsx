import { useState } from 'react';
import {
  Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, InputAdornment, MenuItem, Paper,
  Table, TableBody, TableCell, TableHead, TableRow, TextField,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotify } from '../../context/NotifyContext.jsx';
import { ROLE_LABEL } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import Loading from '../../components/Loading.jsx';
import ImageUpload from '../../components/ImageUpload.jsx';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = ['ADMIN', 'DOCTOR', 'NURSE', 'CUSTOMER'];
const EMPTY = { email: '', fullName: '', phone: '', role: 'DOCTOR', experienceYears: '', achievements: '', avatarUrl: '', status: 'ACTIVE' };
const fromUser = (u, role = u.role) => ({
  email: u.email, fullName: u.full_name || '', phone: u.phone || '', role, experienceYears: u.experience_years ?? '',
  achievements: u.achievements || '', avatarUrl: u.avatar_url || '', status: u.status,
});

export default function AdminStaff() {
  const notify = useNotify();
  const { user: me } = useAuth();
  const [keyword, setKeyword] = useState('');
  const [editing, setEditing] = useState(null); // { id?, form, existing? }
  const [checking, setChecking] = useState(false);
  const list = useFetch(() => api.get('/admin/staff', { keyword }), [keyword]);
  const set = (k) => (e) => setEditing({ ...editing, form: { ...editing.form, [k]: e.target.value } });

  // Nhập email xong: nếu đã có tài khoản thì điền sẵn thông tin từ DB.
  const lookup = async () => {
    const email = editing.form.email.trim().toLowerCase();
    if (editing.id || !EMAIL_REGEX.test(email) || editing.existing?.email === email) return;
    setChecking(true);
    try {
      const u = await api.get('/admin/users/lookup', { email });
      setEditing((cur) =>
        u ? { ...cur, existing: u, form: fromUser(u, cur.form.role) } : { ...cur, existing: null },
      );
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setChecking(false);
    }
  };

  const save = async () => {
    try {
      if (editing.id) await api.put(`/admin/staff/${editing.id}`, editing.form);
      else await api.post('/admin/staff', editing.form);
      notify(
        editing.id
          ? 'Đã lưu tài khoản'
          : editing.existing
            ? `Đã chuyển ${editing.form.fullName} sang vai trò ${ROLE_LABEL[editing.form.role]}. Người này cần đăng nhập lại.`
            : 'Đã tạo tài khoản. Người này đăng nhập bằng Google với đúng email đã nhập.',
      );
      setEditing(null);
      list.reload();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const f = editing?.form;
  const ex = editing?.existing;
  const isSelf = editing?.id === me.id;

  return (
    <div>
      <PageHeader
        title="Tài khoản nhân viên"
        subtitle="Admin, bác sĩ, y tá đăng nhập bằng tài khoản Google trùng email đã khai báo"
        action={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing({ form: EMPTY })}>Thêm tài khoản</Button>}
      />
      <Paper className="mb-4 p-4"><TextField size="small" label="Tìm theo tên, email" value={keyword} onChange={(e) => setKeyword(e.target.value)} /></Paper>
      <ErrorAlert error={list.error} onRetry={list.reload} />
      {list.loading ? <Loading /> : (
        <Paper>
          <Table size="small">
            <TableHead><TableRow><TableCell>Họ tên</TableCell><TableCell>Email</TableCell><TableCell>Vai trò</TableCell><TableCell>Liên kết Google</TableCell><TableCell>Trạng thái</TableCell></TableRow></TableHead>
            <TableBody>
              {list.data.map((u) => (
                <TableRow key={u.id} hover sx={{ cursor: 'pointer' }} onClick={() => setEditing({ id: u.id, form: fromUser(u) })}>
                  <TableCell>{u.full_name}{u.id === me.id && <span className="ml-1 text-xs text-gray-500">(bạn)</span>}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{ROLE_LABEL[u.role]}</TableCell>
                  <TableCell>{u.google_id ? 'Đã đăng nhập' : 'Chưa đăng nhập lần nào'}</TableCell>
                  <TableCell>{u.status === 'ACTIVE' ? 'Hoạt động' : <span className="text-red-600">Vô hiệu hóa</span>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        <DialogTitle>{editing?.id ? 'Sửa tài khoản' : 'Thêm tài khoản'}</DialogTitle>
        {f && (
          <DialogContent className="grid gap-3 !pt-2 sm:grid-cols-2">
            <TextField
              label="Email Google"
              required
              disabled={Boolean(editing.id)}
              value={f.email}
              onChange={(e) => setEditing({ ...editing, existing: null, form: { ...f, email: e.target.value } })}
              onBlur={lookup}
              onKeyDown={(e) => e.key === 'Enter' && lookup()}
              className="sm:col-span-2"
              slotProps={{ input: { endAdornment: checking ? <InputAdornment position="end"><CircularProgress size={18} /></InputAdornment> : null } }}
            />
            {ex && (
              <Alert severity={ex.role === f.role ? 'info' : 'warning'} className="sm:col-span-2">
                Email này đã có tài khoản <b>{ex.full_name}</b> với vai trò <b>{ROLE_LABEL[ex.role]}</b>
                {ex.role === 'CUSTOMER' && ` (${ex.petCount} thú cưng, ${ex.upcomingAppointmentCount} lịch hẹn sắp tới)`}.
                {' '}Thông tin đã được điền sẵn từ hệ thống.
                {ex.role !== f.role && ` Bấm Lưu sẽ chuyển sang vai trò ${ROLE_LABEL[f.role]}.`}
                {ex.role === 'CUSTOMER' && f.role !== 'CUSTOMER' && ' Sau khi chuyển, tài khoản không dùng được các chức năng của khách hàng nữa.'}
              </Alert>
            )}
            <TextField label="Họ tên" required value={f.fullName} onChange={set('fullName')} />
            <TextField label="Số điện thoại" value={f.phone} onChange={set('phone')} />
            <TextField select label="Vai trò" value={f.role} onChange={set('role')} disabled={isSelf} helperText={isSelf ? 'Không thể tự đổi vai trò của mình' : ''}>
              {ROLES.map((r) => <MenuItem key={r} value={r}>{ROLE_LABEL[r]}</MenuItem>)}
            </TextField>
            {editing.id && (
              <TextField select label="Trạng thái" value={f.status} onChange={set('status')} disabled={isSelf}>
                <MenuItem value="ACTIVE">Hoạt động</MenuItem>
                <MenuItem value="LOCKED">Vô hiệu hóa</MenuItem>
              </TextField>
            )}
            <Box className="sm:col-span-2">
              <ImageUpload label="Ảnh đại diện" folder="avatars" value={f.avatarUrl} onChange={(url) => setEditing((e) => ({ ...e, form: { ...e.form, avatarUrl: url } }))} fallback={f.fullName[0]} />
            </Box>
            {f.role === 'DOCTOR' && (
              <>
                <TextField label="Số năm kinh nghiệm" type="number" value={f.experienceYears} onChange={set('experienceYears')} />
                <TextField label="Thành tựu" multiline minRows={2} className="sm:col-span-2" value={f.achievements} onChange={set('achievements')} />
              </>
            )}
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Hủy</Button>
          <Button variant="contained" onClick={save} disabled={checking}>
            {ex && ex.role !== f?.role ? 'Lưu và đổi vai trò' : 'Lưu'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
