import { useEffect, useState } from 'react';
import { Box, Button, Paper, TextField, Typography } from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { useNotify } from '../../context/NotifyContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Loading from '../../components/Loading.jsx';

const KEYS = [
  { key: 'intro', label: 'Giới thiệu (trang chủ)' },
  { key: 'hotline', label: 'Hotline' },
];

export default function AdminContents() {
  const notify = useNotify();
  const home = useFetch(() => api.get('/home'), [], { fallback: null });
  const [form, setForm] = useState({});

  useEffect(() => {
    if (home.data?.contents) setForm(Object.fromEntries(KEYS.map(({ key }) => [key, { title: home.data.contents[key]?.title || '', body: home.data.contents[key]?.body || '' }])));
  }, [home.data]);

  if (home.loading) return <Loading />;
  const save = async (key) => {
    try {
      await api.put(`/admin/contents/${key}`, form[key]);
      notify('Đã lưu nội dung');
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <div className="grid gap-4">
      <PageHeader title="Nội dung trang chủ" />
      {KEYS.map(({ key, label }) => (
        <Paper key={key} className="p-4">
          <Typography fontWeight={700} className="!mb-3">{label}</Typography>
          <Box className="grid gap-3">
            <TextField size="small" label="Tiêu đề" value={form[key]?.title || ''} onChange={(e) => setForm({ ...form, [key]: { ...form[key], title: e.target.value } })} />
            <TextField label="Nội dung" multiline minRows={2} value={form[key]?.body || ''} onChange={(e) => setForm({ ...form, [key]: { ...form[key], body: e.target.value } })} />
            <Box><Button variant="contained" onClick={() => save(key)}>Lưu</Button></Box>
          </Box>
        </Paper>
      ))}
    </div>
  );
}
