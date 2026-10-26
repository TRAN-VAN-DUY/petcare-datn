import { useState } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { GENDER_LABEL } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import Loading from '../../components/Loading.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import AppointmentTable from '../../components/AppointmentTable.jsx';

export default function AdminPets() {
  const [keyword, setKeyword] = useState('');
  const [detail, setDetail] = useState(null);
  const list = useFetch(() => api.get('/admin/pets', { keyword }), [keyword]);

  return (
    <div>
      <PageHeader title="Thông tin thú cưng" />
      <Paper className="mb-4 p-4"><TextField size="small" label="Tên thú cưng hoặc tên chủ" value={keyword} onChange={(e) => setKeyword(e.target.value)} /></Paper>
      <ErrorAlert error={list.error} onRetry={list.reload} />
      {list.loading ? <Loading /> : list.data.length === 0 ? <EmptyState text="Không có kết quả." /> : (
        <Paper>
          <Table size="small">
            <TableHead><TableRow><TableCell>Tên</TableCell><TableCell>Loài</TableCell><TableCell>Giới tính</TableCell><TableCell>Chủ sở hữu</TableCell></TableRow></TableHead>
            <TableBody>
              {list.data.map((p) => (
                <TableRow key={p.id} hover sx={{ cursor: 'pointer' }} onClick={() => api.get(`/admin/pets/${p.id}`).then(setDetail)}>
                  <TableCell>{p.name}</TableCell>
                  <TableCell>{p.species}</TableCell>
                  <TableCell>{GENDER_LABEL[p.gender]}</TableCell>
                  <TableCell>{p.owner_name} · {p.owner_email}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}
      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} fullWidth maxWidth="md">
        {detail && (
          <>
            <DialogTitle>{detail.pet.name} · {detail.pet.species}</DialogTitle>
            <DialogContent className="grid gap-3">
              <Typography>Chủ: {detail.pet.owner_name} · {detail.pet.owner_email} · {detail.pet.owner_phone || ''}</Typography>
              <Typography fontWeight={600}>Lịch sử sử dụng dịch vụ</Typography>
              {detail.appointments.length ? <AppointmentTable rows={detail.appointments} showPet={false} /> : <Typography color="text.secondary">Chưa có.</Typography>}
            </DialogContent>
            <DialogActions><Button onClick={() => setDetail(null)}>Đóng</Button></DialogActions>
          </>
        )}
      </Dialog>
    </div>
  );
}
