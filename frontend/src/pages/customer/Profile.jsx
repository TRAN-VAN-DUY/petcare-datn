import { useState } from 'react';
import { Box, Button, Paper, TextField } from '@mui/material';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotify } from '../../context/NotifyContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import ImageUpload from '../../components/ImageUpload.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const notify = useNotify();
  const [form, setForm] = useState({
    fullName: user.fullName || '',
    phone: user.phone || '',
    address: user.address || '',
    avatarUrl: user.avatarUrl || '',
  });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async () => {
    try {
      setUser(await api.put('/me/profile', form));
      notify('Đã lưu thông tin');
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <div>
      <PageHeader title="Thông tin cá nhân" />
      <Paper className="max-w-xl p-6">
        <Box className="mb-5">
          <ImageUpload label="Ảnh đại diện" folder="avatars" value={form.avatarUrl} onChange={(url) => setForm({ ...form, avatarUrl: url })} fallback={form.fullName[0]} />
        </Box>
        <Box className="grid gap-4">
          <TextField label="Email (tài khoản Google)" value={user.email} disabled />
          <TextField label="Họ tên" required value={form.fullName} onChange={set('fullName')} />
          <TextField label="Số điện thoại" value={form.phone} onChange={set('phone')} />
          <TextField label="Địa chỉ" value={form.address} onChange={set('address')} />
          <Box>
            <Button variant="contained" onClick={save}>
              Lưu thông tin
            </Button>
          </Box>
        </Box>
      </Paper>
    </div>
  );
}
