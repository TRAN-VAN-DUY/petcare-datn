import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Link, MenuItem, Paper,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import PushPinIcon from '@mui/icons-material/PushPin';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { useNotify } from '../../context/NotifyContext.jsx';
import { postState, dateTime, toDateTimeInput } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import ImageUpload from '../../components/ImageUpload.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import Loading from '../../components/Loading.jsx';
import EmptyState from '../../components/EmptyState.jsx';

const EMPTY = { title: '', summary: '', content: '', imageUrl: '', isPinned: false, status: 'PUBLISHED', publishAt: '', expireAt: '' };
const fromPost = (a) => ({
  title: a.title, summary: a.summary || '', content: a.content, imageUrl: a.image_url || '', isPinned: Boolean(a.is_pinned), status: a.status,
  publishAt: toDateTimeInput(a.publish_at), expireAt: toDateTimeInput(a.expire_at),
});

export default function AdminPosts() {
  const notify = useNotify();
  const [editing, setEditing] = useState(null); // { id?, form }
  const [deleting, setDeleting] = useState(null);
  const list = useFetch(() => api.get('/admin/posts'), []);
  const set = (k) => (e) => setEditing({ ...editing, form: { ...editing.form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value } });

  const save = async () => {
    try {
      if (editing.id) await api.put(`/admin/posts/${editing.id}`, editing.form);
      else await api.post('/admin/posts', editing.form);
      notify(editing.form.status === 'DRAFT' ? 'Đã lưu bản nháp' : 'Đã lưu bài viết');
      setEditing(null);
      list.reload();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const remove = async () => {
    try {
      await api.del(`/admin/posts/${deleting.id}`);
      notify('Đã xóa bài viết');
      setDeleting(null);
      list.reload();
    } catch (e) {
      notify(e.message, 'error');
    }
  };

  const f = editing?.form;

  return (
    <div>
      <PageHeader
        title="Bài viết"
        subtitle="Tin tức, kiến thức chăm sóc thú cưng, thông báo lịch nghỉ. Khách xem ở trang Tin tức và trang chủ; bài ghim hiện thành thanh ở đầu mọi trang."
        action={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing({ form: EMPTY })}>Viết bài</Button>}
      />
      <ErrorAlert error={list.error} onRetry={list.reload} />
      {list.loading ? (
        <Loading />
      ) : list.data.length === 0 ? (
        <EmptyState text="Chưa có bài viết nào." />
      ) : (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Tiêu đề</TableCell>
                <TableCell>Đăng lúc</TableCell>
                <TableCell>Hết hạn</TableCell>
                <TableCell>Trạng thái</TableCell>
                <TableCell>Người đăng</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {list.data.map((a) => {
                const st = postState(a);
                return (
                  <TableRow key={a.id} hover sx={{ cursor: 'pointer' }} onClick={() => setEditing({ id: a.id, form: fromPost(a) })}>
                    <TableCell>
                      <Box className="flex items-center gap-1">
                        {Boolean(a.is_pinned) && <PushPinIcon fontSize="small" color="warning" titleAccess="Đang ghim" />}
                        <span className="font-medium">{a.title}</span>
                      </Box>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{dateTime(a.publish_at)}</TableCell>
                    <TableCell className="whitespace-nowrap">{a.expire_at ? dateTime(a.expire_at) : 'Không'}</TableCell>
                    <TableCell><Chip size="small" label={st.label} color={st.color} /></TableCell>
                    <TableCell className="whitespace-nowrap">{a.author_name || '—'}</TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()} className="whitespace-nowrap">
                      {st.label === 'Đang hiện' && (
                        <Button size="small" component={RouterLink} to={`/tin-tuc/${a.id}`}>Xem</Button>
                      )}
                      <Button size="small" color="error" onClick={() => setDeleting(a)}>Xóa</Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth="md">
        <DialogTitle>{editing?.id ? 'Sửa bài viết' : 'Viết bài'}</DialogTitle>
        {f && (
          <DialogContent className="grid gap-3 !pt-2 sm:grid-cols-2">
            <TextField label="Tiêu đề" required value={f.title} onChange={set('title')} className="sm:col-span-2" slotProps={{ htmlInput: { maxLength: 200 } }}
              placeholder="Ví dụ: Phòng khám nghỉ lễ Quốc khánh 2/9" />
            <TextField label="Mô tả ngắn" value={f.summary} onChange={set('summary')} className="sm:col-span-2" multiline minRows={2}
              slotProps={{ htmlInput: { maxLength: 300 } }}
              helperText={`Hiện trên thẻ bài viết, ${f.summary.length}/300 ký tự. Để trống thì lấy đoạn đầu nội dung.`} />
            <TextField label="Nội dung" required multiline minRows={8} value={f.content} onChange={set('content')} className="sm:col-span-2" />
            <TextField
              label="Đăng lúc"
              type="datetime-local"
              value={f.publishAt}
              onChange={set('publishAt')}
              helperText="Để trống: đăng ngay. Chọn giờ sau: tự hiện khi tới giờ."
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              label="Hết hạn lúc"
              type="datetime-local"
              value={f.expireAt}
              onChange={set('expireAt')}
              helperText="Để trống: không hết hạn (bài kiến thức). Hết hạn thì tự ẩn khỏi trang khách."
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField select label="Trạng thái" value={f.status} onChange={set('status')}>
              <MenuItem value="PUBLISHED">Đăng</MenuItem>
              <MenuItem value="DRAFT">Bản nháp (khách chưa thấy)</MenuItem>
            </TextField>
            <FormControlLabel
              control={<Checkbox checked={f.isPinned} onChange={set('isPinned')} />}
              label="Ghim: hiện thanh thông báo ở đầu mọi trang (dùng cho tin quan trọng như nghỉ, đóng cửa)"
            />
            <Box className="sm:col-span-2">
              <ImageUpload label="Ảnh bìa" folder="posts" variant="cover" value={f.imageUrl}
                onChange={(url) => setEditing((e) => ({ ...e, form: { ...e.form, imageUrl: url } }))} />
            </Box>
            {editing.id && (
              <Box className="text-sm text-gray-500 sm:col-span-2">
                Khách xem tại <Link component={RouterLink} to={`/tin-tuc/${editing.id}`}>/tin-tuc/{editing.id}</Link> khi bài viết đang hiện.
              </Box>
            )}
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Hủy</Button>
          <Button variant="contained" onClick={save}>{f?.status === 'DRAFT' ? 'Lưu nháp' : editing?.id ? 'Lưu' : 'Đăng'}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)}>
        <DialogTitle>Xóa bài viết?</DialogTitle>
        <DialogContent>Xóa hẳn bài viết “{deleting?.title}”. Không khôi phục được. Muốn ẩn tạm thời thì chuyển sang Bản nháp.</DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleting(null)}>Hủy</Button>
          <Button color="error" variant="contained" onClick={remove}>Xóa</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
