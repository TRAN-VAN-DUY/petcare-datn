import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { Box, Button, Checkbox, IconButton, Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { useNotify } from '../../context/NotifyContext.jsx';
import { money } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import Loading from '../../components/Loading.jsx';
import EmptyState from '../../components/EmptyState.jsx';

export default function SelectedServices() {
  const { data, loading, error, reload } = useFetch(() => api.get('/me/favorites'), []);
  const [checked, setChecked] = useState([]);
  const notify = useNotify();
  const navigate = useNavigate();

  useEffect(() => {
    if (data) setChecked(data.filter((s) => s.status === 'ACTIVE').map((s) => s.id));
  }, [data]);

  if (loading) return <Loading />;
  if (error) return <ErrorAlert error={error} onRetry={reload} />;
  const selected = data.filter((s) => checked.includes(s.id));
  const totalPrice = selected.reduce((n, s) => n + s.price, 0);
  const totalDuration = selected.reduce((n, s) => n + s.duration_minutes, 0);
  const toggle = (id) => setChecked((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  const remove = async (id) => {
    await api.del(`/me/favorites/${id}`);
    notify('Đã xóa khỏi danh sách');
    reload();
  };

  return (
    <div>
      <PageHeader title="Dịch vụ đã chọn" subtitle="Tick các dịch vụ muốn làm rồi bấm Đặt lịch. Danh sách được giữ lại để dùng cho thú cưng khác." />
      {data.length === 0 ? (
        <EmptyState text="Bạn chưa chọn dịch vụ nào." action={<Button component={RouterLink} to="/dich-vu">Xem dịch vụ</Button>} />
      ) : (
        <Paper>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox" />
                <TableCell>Dịch vụ</TableCell>
                <TableCell>Loại</TableCell>
                <TableCell align="right">Thời lượng</TableCell>
                <TableCell align="right">Giá</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {data.map((s) => (
                <TableRow key={s.id}>
                  <TableCell padding="checkbox">
                    <Checkbox checked={checked.includes(s.id)} disabled={s.status !== 'ACTIVE'} onChange={() => toggle(s.id)} />
                  </TableCell>
                  <TableCell>
                    {s.name} {s.status !== 'ACTIVE' && <Typography component="span" color="error" variant="caption">(ngừng cung cấp)</Typography>}
                  </TableCell>
                  <TableCell>{s.category_name}</TableCell>
                  <TableCell align="right">{s.duration_minutes} phút</TableCell>
                  <TableCell align="right">{money(s.price)}</TableCell>
                  <TableCell align="right">
                    <IconButton onClick={() => remove(s.id)}>
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Box className="flex flex-wrap items-center justify-end gap-6 border-t border-gray-200 p-4">
            <Typography>Tổng thời lượng: <b>{totalDuration} phút</b></Typography>
            <Typography>Tổng tiền: <b className="text-teal-700">{money(totalPrice)}</b></Typography>
            <Button variant="contained" disabled={!selected.length} onClick={() => navigate(`/dat-lich?services=${checked.join(',')}`)}>
              Đặt lịch
            </Button>
          </Box>
        </Paper>
      )}
    </div>
  );
}
