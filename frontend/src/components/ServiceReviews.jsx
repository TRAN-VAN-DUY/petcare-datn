import { useEffect, useState } from 'react';
import { Avatar, Box, Button, LinearProgress, Paper, Rating, Typography } from '@mui/material';
import { api } from '../api/client.js';
import { dateOnly } from '../utils/format.js';
import ErrorAlert from './ErrorAlert.jsx';
import Loading from './Loading.jsx';

const PAGE = 5;

// Đánh giá công khai của một dịch vụ: điểm trung bình, số lượt theo từng mức sao và nhận xét mới nhất.
export default function ServiceReviews({ serviceId }) {
  const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState(null);

  const load = async (offset) => {
    setLoading(true);
    setError(null);
    try {
      const d = await api.get(`/services/${serviceId}/reviews`, { limit: PAGE, offset });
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
    load(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId]);

  return (
    <Paper className="p-6">
      <Typography variant="h6" fontWeight={700} className="!mb-4">
        Đánh giá của khách hàng
      </Typography>
      <ErrorAlert error={error} onRetry={() => load(0)} />
      {summary && (
        <Box className="mb-6 flex flex-wrap items-center gap-8">
          <Box className="text-center">
            <Typography variant="h3" fontWeight={700} color="primary">
              {summary.average ?? '–'}
            </Typography>
            <Rating value={summary.average || 0} precision={0.1} readOnly />
            <Typography variant="body2" color="text.secondary">
              {summary.count} lượt đánh giá
            </Typography>
          </Box>
          <Box className="grid min-w-[220px] flex-1 gap-1">
            {[5, 4, 3, 2, 1].map((star) => (
              <Box key={star} className="flex items-center gap-2 text-sm">
                <span className="w-10 text-gray-600">{star} sao</span>
                <LinearProgress
                  variant="determinate"
                  value={summary.count ? (summary.distribution[star] / summary.count) * 100 : 0}
                  className="flex-1"
                  sx={{ height: 8, borderRadius: 4, bgcolor: '#f3f4f6', '& .MuiLinearProgress-bar': { bgcolor: '#f59e0b' } }}
                />
                <span className="w-6 text-right text-gray-600">{summary.distribution[star]}</span>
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

      <Box className="grid gap-4">
        {items.map((r) => (
          <Box key={r.id} className="flex gap-3 border-t border-gray-100 pt-4">
            <Avatar src={r.customer_avatar || undefined}>{r.customer_name?.[0]}</Avatar>
            <Box className="flex-1">
              <Box className="flex flex-wrap items-center gap-x-3">
                <Typography fontWeight={600}>{r.customer_name}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {dateOnly(r.created_at)} · Bé {r.pet_name} ({r.pet_species})
                </Typography>
              </Box>
              <Rating value={r.rating} size="small" readOnly />
              {r.comment && <Typography className="whitespace-pre-line text-gray-700">{r.comment}</Typography>}
            </Box>
          </Box>
        ))}
      </Box>
      {loading && <Loading />}
      {more && !loading && (
        <Button className="!mt-4" onClick={() => load(items.length)}>
          Xem thêm đánh giá
        </Button>
      )}
    </Paper>
  );
}
