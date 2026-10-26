import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Box, Button, Chip, Link, MenuItem, Paper, Rating, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField,
} from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { useNotify } from '../../context/NotifyContext.jsx';
import { dateTime } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import Loading from '../../components/Loading.jsx';
import EmptyState from '../../components/EmptyState.jsx';

export default function AdminReviews() {
  const notify = useNotify();
  const [filter, setFilter] = useState({ serviceId: '', rating: '', status: '', keyword: '' });
  const services = useFetch(() => api.get('/admin/services'), []);
  const list = useFetch(() => api.get('/admin/reviews', filter), [filter]);
  const set = (k) => (e) => setFilter({ ...filter, [k]: e.target.value });

  const toggle = async (r) => {
    try {
      const updated = await api.put(`/admin/reviews/${r.id}/status`, { status: r.status === 'VISIBLE' ? 'HIDDEN' : 'VISIBLE' });
      list.setData(list.data.map((x) => (x.id === r.id ? updated : x)));
      notify(updated.status === 'HIDDEN' ? 'Đã ẩn đánh giá' : 'Đã hiện lại đánh giá');
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <div>
      <PageHeader title="Đánh giá dịch vụ" subtitle="Khách đánh giá sau khi lịch hẹn hoàn thành. Ẩn những nhận xét không phù hợp (quảng cáo, ngôn từ xấu)." />
      <Paper className="mb-4 flex flex-wrap gap-3 p-4">
        <TextField size="small" label="Tìm theo khách, nội dung" value={filter.keyword} onChange={set('keyword')} />
        <TextField select size="small" label="Dịch vụ" value={filter.serviceId} onChange={set('serviceId')} sx={{ minWidth: 200 }}>
          <MenuItem value="">Tất cả</MenuItem>
          {(services.data || []).map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Số sao" value={filter.rating} onChange={set('rating')} sx={{ minWidth: 120 }}>
          <MenuItem value="">Tất cả</MenuItem>
          {[5, 4, 3, 2, 1].map((n) => <MenuItem key={n} value={n}>{n} sao</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Trạng thái" value={filter.status} onChange={set('status')} sx={{ minWidth: 140 }}>
          <MenuItem value="">Tất cả</MenuItem>
          <MenuItem value="VISIBLE">Đang hiện</MenuItem>
          <MenuItem value="HIDDEN">Đã ẩn</MenuItem>
        </TextField>
      </Paper>
      <ErrorAlert error={list.error} onRetry={list.reload} />
      {list.loading ? (
        <Loading />
      ) : list.data.length === 0 ? (
        <EmptyState text="Không có đánh giá nào." />
      ) : (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Thời gian</TableCell>
                <TableCell>Khách hàng</TableCell>
                <TableCell>Dịch vụ</TableCell>
                <TableCell>Đánh giá</TableCell>
                <TableCell>Nhận xét</TableCell>
                <TableCell>Trạng thái</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {list.data.map((r) => (
                <TableRow key={r.id} sx={{ opacity: r.status === 'HIDDEN' ? 0.6 : 1 }}>
                  <TableCell className="whitespace-nowrap">{dateTime(r.created_at)}</TableCell>
                  <TableCell>
                    {r.customer_name}
                    <Box className="text-xs text-gray-500">{r.customer_email}</Box>
                  </TableCell>
                  <TableCell>
                    <Link component={RouterLink} to={`/dich-vu/${r.service_id}`}>{r.service_name}</Link>
                    <Box className="text-xs text-gray-500">Lịch hẹn #{r.appointment_id} · {r.pet_name}</Box>
                  </TableCell>
                  <TableCell><Rating value={r.rating} size="small" readOnly /></TableCell>
                  <TableCell sx={{ maxWidth: 360 }} className="whitespace-pre-line">{r.comment || <span className="text-gray-400">Không có nhận xét</span>}</TableCell>
                  <TableCell>
                    <Chip size="small" label={r.status === 'VISIBLE' ? 'Đang hiện' : 'Đã ẩn'} color={r.status === 'VISIBLE' ? 'success' : 'default'} />
                  </TableCell>
                  <TableCell>
                    <Button size="small" color={r.status === 'VISIBLE' ? 'error' : 'primary'} onClick={() => toggle(r)}>
                      {r.status === 'VISIBLE' ? 'Ẩn' : 'Hiện lại'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </div>
  );
}
