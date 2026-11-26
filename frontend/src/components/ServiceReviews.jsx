import { useEffect, useState } from 'react';
import { Avatar, Box, Button, Chip, LinearProgress, MenuItem, Paper, Rating, TextField, Typography } from '@mui/material';
import VerifiedIcon from '@mui/icons-material/Verified';
import StorefrontIcon from '@mui/icons-material/Storefront';
import { api } from '../api/client.js';
import { dateOnly } from '../utils/format.js';
import ErrorAlert from './ErrorAlert.jsx';
import Loading from './Loading.jsx';

const PAGE = 5;
const SORTS = [
  ['newest', 'Mới nhất'],
  ['highest', 'Điểm cao nhất'],
  ['lowest', 'Điểm thấp nhất'],
];
const vn = (n) => Number(n || 0).toLocaleString('vi-VN');

// Đánh giá công khai của một dịch vụ: tổng quan điểm, lọc theo số sao hoặc có nhận xét, sắp xếp, phản hồi của phòng khám.
export default function ServiceReviews({ serviceId }) {
  const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState({ rating: '', withComment: false, sort: 'newest' });
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState(null);

  const load = async (offset) => {
    setLoading(true);
    setError(null);
    try {
      const d = await api.get(`/services/${serviceId}/reviews`, {
        limit: PAGE,
        offset,
        rating: filter.rating,
        withComment: filter.withComment ? 1 : '',
        sort: filter.sort,
      });
      setSummary(d.summary);
      setItems((cur) => (offset ? [...cur, ...d.items] : d.items));
      setMore(d.items.length === PAGE);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setItems([]);
    load(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId, filter]);

  const pickRating = (star) => setFilter((f) => ({ ...f, rating: f.rating === star ? '' : star, withComment: false }));
  const filtered = filter.rating || filter.withComment;

  return (
    <Paper className="p-6">
      <Typography variant="h6" fontWeight={700}>
        Đánh giá của khách hàng
      </Typography>
      <Typography variant="body2" color="text.secondary" className="!mb-4">
        Chỉ khách đã hoàn thành lịch hẹn có dịch vụ này mới được đánh giá.
      </Typography>
      <ErrorAlert error={error} onRetry={() => load(0)} />

      {summary && summary.count > 0 && (
        <Box className="mb-6 grid gap-6 rounded-xl bg-amber-50/60 p-5 md:grid-cols-[200px_1fr]">
          <Box className="text-center">
            <Typography variant="h3" fontWeight={700} color="primary">
              {summary.average}
              <Typography component="span" variant="h6" color="text.secondary">
                /5
              </Typography>
            </Typography>
            <Rating value={summary.average || 0} precision={0.1} readOnly />
            <Typography variant="body2" color="text.secondary">
              {vn(summary.count)} lượt đánh giá
            </Typography>
            {summary.satisfiedPercent !== null && (
              <Typography variant="body2" className="!mt-1 text-teal-700">
                <b>{summary.satisfiedPercent}%</b> khách hài lòng (4–5 sao)
              </Typography>
            )}
          </Box>
          <Box className="grid content-center gap-1">
            {[5, 4, 3, 2, 1].map((star) => (
              <Box
                key={star}
                role="button"
                tabIndex={0}
                onClick={() => pickRating(star)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && pickRating(star)}
                className={`flex cursor-pointer items-center gap-2 rounded px-1 text-sm hover:bg-amber-100 ${filter.rating === star ? 'bg-amber-100' : ''}`}
              >
                <span className="w-10 text-gray-600">{star} sao</span>
                <LinearProgress
                  variant="determinate"
                  value={(summary.distribution[star] / summary.count) * 100}
                  className="flex-1"
                  sx={{ height: 8, borderRadius: 4, bgcolor: '#f3f4f6', '& .MuiLinearProgress-bar': { bgcolor: '#f59e0b' } }}
                />
                <span className="w-12 text-right text-gray-600">{vn(summary.distribution[star])}</span>
              </Box>
            ))}
          </Box>
        </Box>
      )}

      {summary?.count === 0 && (
        <Typography color="text.secondary">
          Chưa có đánh giá. Khách đã dùng dịch vụ này có thể đánh giá trong trang chi tiết lịch hẹn.
        </Typography>
      )}

      {summary?.count > 0 && (
        <Box className="mb-2 flex flex-wrap items-center gap-2">
          <Chip label="Tất cả" color={!filtered ? 'primary' : 'default'} variant={!filtered ? 'filled' : 'outlined'}
            onClick={() => setFilter((f) => ({ ...f, rating: '', withComment: false }))} />
          <Chip label={`Có nhận xét (${vn(summary.withComment)})`} color={filter.withComment ? 'primary' : 'default'}
            variant={filter.withComment ? 'filled' : 'outlined'} onClick={() => setFilter((f) => ({ ...f, rating: '', withComment: !f.withComment }))} />
          {[5, 4, 3, 2, 1].map((star) => (
            <Chip key={star} label={`${star} sao (${vn(summary.distribution[star])})`} color={filter.rating === star ? 'primary' : 'default'}
              variant={filter.rating === star ? 'filled' : 'outlined'} onClick={() => pickRating(star)} />
          ))}
          <TextField select size="small" label="Sắp xếp" value={filter.sort} className="!ml-auto" sx={{ minWidth: 160 }}
            onChange={(e) => setFilter((f) => ({ ...f, sort: e.target.value }))}>
            {SORTS.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
          </TextField>
        </Box>
      )}

      <Box className="grid">
        {items.map((r) => (
          <Box key={r.id} className="flex gap-3 border-t border-gray-100 py-4">
            <Avatar src={r.customer_avatar || undefined}>{r.customer_name?.[0]}</Avatar>
            <Box className="min-w-0 flex-1">
              <Box className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Typography fontWeight={600}>{r.customer_name}</Typography>
                <Chip size="small" icon={<VerifiedIcon />} label="Đã sử dụng dịch vụ" color="success" variant="outlined" sx={{ height: 22 }} />
              </Box>
              <Box className="mt-0.5 flex flex-wrap items-center gap-x-2">
                <Rating value={r.rating} size="small" readOnly />
                <Typography variant="body2" color="text.secondary">
                  {dateOnly(r.created_at)} · Bé {r.pet_name} ({r.pet_species}) · {r.doctor_name}
                </Typography>
              </Box>
              {r.comment && <Typography className="!mt-1 whitespace-pre-line text-gray-800">{r.comment}</Typography>}
              {r.reply && (
                <Box className="mt-3 rounded-lg border-l-4 border-teal-500 bg-teal-50 px-4 py-3">
                  <Box className="mb-1 flex flex-wrap items-center gap-2">
                    <StorefrontIcon fontSize="small" className="text-teal-700" />
                    <Typography variant="body2" fontWeight={600} className="text-teal-800">
                      Phản hồi từ phòng khám
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {dateOnly(r.replied_at)}
                    </Typography>
                  </Box>
                  <Typography variant="body2" className="whitespace-pre-line text-gray-800">
                    {r.reply}
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>
        ))}
      </Box>
      {!loading && summary?.count > 0 && items.length === 0 && (
        <Typography color="text.secondary" className="py-4">
          Không có đánh giá phù hợp với bộ lọc.
        </Typography>
      )}
      {loading && <Loading />}
      {more && !loading && (
        <Button className="!mt-2" variant="outlined" onClick={() => load(items.length)}>
          Xem thêm đánh giá
        </Button>
      )}
    </Paper>
  );
}
