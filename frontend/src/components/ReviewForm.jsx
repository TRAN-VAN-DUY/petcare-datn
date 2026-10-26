import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { Alert, Box, Button, Paper, Rating, TextField, Typography } from '@mui/material';
import { api } from '../api/client.js';
import { useNotify } from '../context/NotifyContext.jsx';
import { dateTime } from '../utils/format.js';

const MAX_COMMENT = 1000;
const LABELS = { 1: 'Rất tệ', 2: 'Tệ', 3: 'Bình thường', 4: 'Tốt', 5: 'Rất tốt' };

const toForm = (services, reviews) =>
  Object.fromEntries(
    services.map((s) => {
      const r = reviews.find((x) => x.service_id === s.service_id);
      return [s.service_id, { rating: r?.rating || 0, comment: r?.comment || '' }];
    }),
  );

// Khách đánh giá từng dịch vụ của lịch hẹn đã hoàn thành (1–5 sao, kèm nhận xét). Gửi lại là sửa đánh giá cũ.
export default function ReviewForm({ appointment: a, onSaved }) {
  const notify = useNotify();
  const location = useLocation();
  const ref = useRef(null);
  const [reviews, setReviews] = useState(a.reviews || []);
  const [editing, setEditing] = useState(!(a.reviews || []).length);
  const [form, setForm] = useState(() => toForm(a.services, a.reviews || []));
  const [saving, setSaving] = useState(false);

  // Mở từ chuông thông báo hoặc link trong email (#danh-gia): cuộn tới phần đánh giá, kể cả khi đang ở sẵn trang này.
  useEffect(() => {
    if (location.hash === '#danh-gia') ref.current?.scrollIntoView({ behavior: 'smooth' });
  }, [location.key, location.hash]);

  const set = (serviceId, patch) => setForm((f) => ({ ...f, [serviceId]: { ...f[serviceId], ...patch } }));

  const save = async () => {
    const list = Object.entries(form)
      .filter(([, v]) => v.rating > 0)
      .map(([serviceId, v]) => ({ serviceId: Number(serviceId), rating: v.rating, comment: v.comment.trim() }));
    if (!list.length) return notify('Vui lòng chọn số sao cho ít nhất một dịch vụ', 'error');
    setSaving(true);
    try {
      const saved = await api.put(`/me/appointments/${a.id}/reviews`, { reviews: list });
      setReviews(saved);
      setForm(toForm(a.services, saved));
      setEditing(false);
      notify('Cảm ơn bạn đã đánh giá');
      onSaved?.(saved);
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Paper className="scroll-mt-24 p-5" id="danh-gia" ref={ref}>
      <Box className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Typography fontWeight={700}>Đánh giá dịch vụ</Typography>
        {!editing && (
          <Button size="small" onClick={() => setEditing(true)}>
            Sửa đánh giá
          </Button>
        )}
      </Box>
      {editing && !reviews.length && (
        <Typography variant="body2" color="text.secondary" className="!mb-3">
          Bạn thấy dịch vụ hôm nay thế nào? Đánh giá của bạn giúp phòng khám phục vụ tốt hơn và giúp khách khác chọn dịch vụ.
        </Typography>
      )}

      <Box className="grid gap-5">
        {a.services.map((s) => {
          const v = form[s.service_id];
          const saved = reviews.find((r) => r.service_id === s.service_id);
          return (
            <Box key={s.service_id} className="grid gap-2">
              <Box className="flex flex-wrap items-center gap-3">
                <Typography fontWeight={600} className="w-full sm:w-60">
                  {s.service_name}
                </Typography>
                <Rating
                  value={v.rating}
                  readOnly={!editing}
                  onChange={(_, val) => set(s.service_id, { rating: val || 0 })}
                />
                {v.rating > 0 && <Typography variant="body2" color="text.secondary">{LABELS[v.rating]}</Typography>}
              </Box>
              {editing ? (
                <TextField
                  size="small"
                  multiline
                  minRows={2}
                  placeholder="Chia sẻ trải nghiệm của bạn (không bắt buộc)"
                  value={v.comment}
                  onChange={(e) => set(s.service_id, { comment: e.target.value.slice(0, MAX_COMMENT) })}
                  helperText={`${v.comment.length}/${MAX_COMMENT}`}
                  disabled={!v.rating}
                />
              ) : (
                <>
                  {saved?.comment && <Typography className="whitespace-pre-line text-gray-700">{saved.comment}</Typography>}
                  {saved && (
                    <Typography variant="caption" color="text.secondary">
                      Đánh giá lúc {dateTime(saved.updated_at)}
                    </Typography>
                  )}
                  {!saved && <Typography variant="body2" color="text.secondary">Chưa đánh giá</Typography>}
                  {saved?.status === 'HIDDEN' && (
                    <Alert severity="warning" className="!py-0">
                      Nhận xét này đã bị phòng khám ẩn vì không phù hợp, nên không hiện công khai.
                    </Alert>
                  )}
                </>
              )}
            </Box>
          );
        })}
      </Box>

      {editing && (
        <Box className="mt-4 flex gap-2">
          <Button variant="contained" onClick={save} disabled={saving}>
            {reviews.length ? 'Lưu đánh giá' : 'Gửi đánh giá'}
          </Button>
          {reviews.length > 0 && (
            <Button
              onClick={() => {
                setForm(toForm(a.services, reviews));
                setEditing(false);
              }}
            >
              Hủy
            </Button>
          )}
        </Box>
      )}
    </Paper>
  );
}
