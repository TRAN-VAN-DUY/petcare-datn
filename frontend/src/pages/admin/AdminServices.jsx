import { useState } from 'react';
import {
  Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Paper,
  Table, TableBody, TableCell, TableHead, TableRow, TextField,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { useNotify } from '../../context/NotifyContext.jsx';
import { money, SPECIES_LABEL } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import ImageUpload from '../../components/ImageUpload.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import Loading from '../../components/Loading.jsx';

const EMPTY = {
  name: '', categoryId: '', description: '', processSteps: '', preparationNotes: '', aftercareNotes: '', targetSpecies: 'ALL', price: '',
  durationMinutes: '', imageUrl: '', isFeatured: false, status: 'ACTIVE',
};
const fromService = (s) => ({
  name: s.name, categoryId: s.category_id, description: s.description || '', processSteps: s.process_steps || '',
  preparationNotes: s.preparation_notes || '', aftercareNotes: s.aftercare_notes || '', targetSpecies: s.target_species || 'ALL',
  price: s.price, durationMinutes: s.duration_minutes, imageUrl: s.image_url || '', isFeatured: Boolean(s.is_featured), status: s.status,
});

export default function AdminServices() {
  const notify = useNotify();
  const [keyword, setKeyword] = useState('');
  const [editing, setEditing] = useState(null); // { id?, form }
  const [newCategory, setNewCategory] = useState('');
  const categories = useFetch(() => api.get('/categories'), []);
  const list = useFetch(() => api.get('/admin/services', { keyword }), [keyword]);
  const set = (k) => (e) => setEditing({ ...editing, form: { ...editing.form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value } });

  const save = async () => {
    try {
      if (editing.id) await api.put(`/admin/services/${editing.id}`, editing.form);
      else await api.post('/admin/services', editing.form);
      notify('Đã lưu dịch vụ. Lịch hẹn đã tạo vẫn giữ giá cũ.');
      setEditing(null);
      list.reload();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const addCategory = async () => {
    try {
      await api.post('/admin/categories', { name: newCategory });
      setNewCategory('');
      categories.reload();
      notify('Đã thêm loại dịch vụ');
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  return (
    <div>
      <PageHeader title="Quản lý dịch vụ" action={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing({ form: EMPTY })}>Thêm dịch vụ</Button>} />
      <Paper className="mb-4 flex flex-wrap gap-3 p-4">
        <TextField size="small" label="Tìm theo tên" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        <Box className="ml-auto flex gap-2">
          <TextField size="small" label="Loại dịch vụ mới" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
          <Button onClick={addCategory} disabled={!newCategory.trim()}>Thêm loại</Button>
        </Box>
      </Paper>
      <ErrorAlert error={list.error} onRetry={list.reload} />
      {list.loading ? <Loading /> : (
        <Paper>
          <Table size="small">
            <TableHead>
              <TableRow><TableCell>Tên</TableCell><TableCell>Loại</TableCell><TableCell align="right">Giá</TableCell><TableCell align="right">Thời lượng</TableCell><TableCell>Áp dụng</TableCell><TableCell>Đánh giá</TableCell><TableCell>Nổi bật</TableCell><TableCell>Trạng thái</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {list.data.map((s) => (
                <TableRow key={s.id} hover sx={{ cursor: 'pointer' }} onClick={() => setEditing({ id: s.id, form: fromService(s) })}>
                  <TableCell>{s.name}</TableCell>
                  <TableCell>{s.category_name}</TableCell>
                  <TableCell align="right">{money(s.price)}</TableCell>
                  <TableCell align="right">{s.duration_minutes} phút</TableCell>
                  <TableCell>{SPECIES_LABEL[s.target_species] || SPECIES_LABEL.ALL}</TableCell>
                  <TableCell className="whitespace-nowrap">{s.rating_count > 0 ? `${Number(s.rating_avg)} ★ (${s.rating_count})` : ''}</TableCell>
                  <TableCell>{s.is_featured ? 'Có' : ''}</TableCell>
                  <TableCell>{s.status === 'ACTIVE' ? 'Đang cung cấp' : 'Ngừng'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth="md">
        <DialogTitle>{editing?.id ? 'Sửa dịch vụ' : 'Thêm dịch vụ'}</DialogTitle>
        {editing && (
          <DialogContent className="grid gap-3 !pt-2 sm:grid-cols-2">
            <TextField label="Tên dịch vụ" required className="sm:col-span-2" value={editing.form.name} onChange={set('name')} />
            <TextField select label="Loại" required value={editing.form.categoryId} onChange={set('categoryId')}>
              {(categories.data || []).map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
            </TextField>
            <TextField select label="Trạng thái" value={editing.form.status} onChange={set('status')}>
              <MenuItem value="ACTIVE">Đang cung cấp</MenuItem>
              <MenuItem value="INACTIVE">Ngừng cung cấp</MenuItem>
            </TextField>
            <TextField label="Giá (đồng)" type="number" required value={editing.form.price} onChange={set('price')} />
            <TextField label="Thời lượng (phút)" type="number" required value={editing.form.durationMinutes} onChange={set('durationMinutes')} />
            <TextField select label="Áp dụng cho" value={editing.form.targetSpecies} onChange={set('targetSpecies')}>
              {Object.entries(SPECIES_LABEL).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
            </TextField>
            <Box className="sm:col-span-2">
              <ImageUpload label="Ảnh dịch vụ" folder="services" variant="cover" value={editing.form.imageUrl} onChange={(url) => setEditing((e) => ({ ...e, form: { ...e.form, imageUrl: url } }))} />
            </Box>
            <TextField label="Mô tả" multiline minRows={3} className="sm:col-span-2" value={editing.form.description} onChange={set('description')} />
            <TextField label="Quy trình thực hiện" helperText="Mỗi bước một dòng" multiline minRows={4} className="sm:col-span-2"
              value={editing.form.processSteps} onChange={set('processSteps')} />
            <TextField label="Chuẩn bị trước khi đến" helperText="Mỗi ý một dòng" multiline minRows={3}
              value={editing.form.preparationNotes} onChange={set('preparationNotes')} />
            <TextField label="Chăm sóc sau dịch vụ" helperText="Mỗi ý một dòng" multiline minRows={3}
              value={editing.form.aftercareNotes} onChange={set('aftercareNotes')} />
            <FormControlLabel control={<Checkbox checked={editing.form.isFeatured} onChange={set('isFeatured')} />} label="Hiện ở trang chủ (nổi bật)" />
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Hủy</Button>
          <Button variant="contained" onClick={save}>Lưu</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
