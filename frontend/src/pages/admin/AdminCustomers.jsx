import { useState } from 'react';
import { Avatar, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { useNotify } from '../../context/NotifyContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import Loading from '../../components/Loading.jsx';
import EmptyState from '../../components/EmptyState.jsx';

export default function AdminCustomers() {
  const notify = useNotify();
  const [filter, setFilter] = useState({ keyword: '', status: '' });
  const [detail, setDetail] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const list = useFetch(() => api.get('/admin/customers', filter), [filter]);

  const changeStatus = async () => {
    try {
      const u = await api.put(`/admin/customers/${confirm.id}/status`, { status: confirm.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE' });
      notify(u.status === 'LOCKED' ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản');
      setConfirm(null);
      setDetail(null);
      list.reload();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <div>
      <PageHeader title="Tài khoản khách hàng" />
      <Paper className="mb-4 flex flex-wrap gap-3 p-4">
        <TextField size="small" label="Tên, email, số điện thoại" value={filter.keyword} onChange={(e) => setFilter({ ...filter, keyword: e.target.value })} />
        <TextField select size="small" label="Trạng thái" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })} sx={{ minWidth: 160 }}>
          <MenuItem value="">Tất cả</MenuItem>
          <MenuItem value="ACTIVE">Hoạt động</MenuItem>
          <MenuItem value="LOCKED">Đã khóa</MenuItem>
        </TextField>
      </Paper>
      <ErrorAlert error={list.error} onRetry={list.reload} />
      {list.loading ? <Loading /> : list.data.length === 0 ? <EmptyState text="Không có kết quả." /> : (
        <Paper>
          <Table size="small">
            <TableHead><TableRow><TableCell>Họ tên</TableCell><TableCell>Email</TableCell><TableCell>Số điện thoại</TableCell><TableCell>Trạng thái</TableCell></TableRow></TableHead>
            <TableBody>
              {list.data.map((u) => (
                <TableRow key={u.id} hover sx={{ cursor: 'pointer' }} onClick={() => api.get(`/admin/customers/${u.id}`).then(setDetail)}>
                  <TableCell>{u.full_name}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{u.phone}</TableCell>
                  <TableCell>{u.status === 'ACTIVE' ? 'Hoạt động' : <span className="text-red-600">Đã khóa</span>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}

      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} fullWidth maxWidth="sm">
        {detail && (
          <>
            <DialogTitle className="flex items-center gap-3"><Avatar src={detail.avatar_url} />{detail.full_name}</DialogTitle>
            <DialogContent>
              <Typography>Email: {detail.email}</Typography>
              <Typography>Số điện thoại: {detail.phone || '—'}</Typography>
              <Typography>Địa chỉ: {detail.address || '—'}</Typography>
              <Typography className="!mt-2" fontWeight={600}>Thú cưng: {detail.pets.map((p) => p.name).join(', ') || 'chưa có'}</Typography>
            </DialogContent>
            <DialogActions>
              <Button color={detail.status === 'ACTIVE' ? 'error' : 'primary'} onClick={() => setConfirm(detail)}>
                {detail.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa'}
              </Button>
              <Button onClick={() => setDetail(null)}>Đóng</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
      <Dialog open={Boolean(confirm)} onClose={() => setConfirm(null)}>
        <DialogTitle>{confirm?.status === 'ACTIVE' ? 'Khóa tài khoản này?' : 'Mở khóa tài khoản này?'}</DialogTitle>
        <DialogContent>{confirm?.status === 'ACTIVE' && 'Người dùng sẽ bị đăng xuất và không đăng nhập được nữa.'}</DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(null)}>Hủy</Button>
          <Button variant="contained" onClick={changeStatus}>Xác nhận</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
