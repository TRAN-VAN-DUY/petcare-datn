import { Link as RouterLink, useParams } from 'react-router';
import { Alert, Box, Button, Chip, Paper, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PushPinIcon from '@mui/icons-material/PushPin';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { dateTime } from '../../utils/format.js';
import { POST_AUTHOR } from './Posts.jsx';
import Loading from '../../components/Loading.jsx';

export default function PostDetail() {
  const { id } = useParams();
  const { data: a, loading, error } = useFetch(() => api.get(`/posts/${id}`), [id], { fallback: null });

  const back = (
    <Button component={RouterLink} to="/tin-tuc" startIcon={<ArrowBackIcon />} className="!mb-3">
      Tất cả bài viết
    </Button>
  );
  if (loading) return <Loading />;
  if (error) return <div>{back}<Alert severity="warning">{error.message}</Alert></div>;

  return (
    <div className="mx-auto max-w-3xl">
      {back}
      <Paper className="overflow-hidden">
        {a.image_url && <img src={a.image_url} alt={a.title} className="max-h-[360px] w-full object-cover" />}
        <Box className="p-6">
          <Box className="mb-2 flex flex-wrap items-center gap-2 text-sm text-gray-500">
            {Boolean(a.is_pinned) && <Chip size="small" color="warning" icon={<PushPinIcon />} label="Quan trọng" />}
            {POST_AUTHOR} · Đăng lúc {dateTime(a.publish_at)}
            {a.expire_at && <span>· Hiệu lực đến {dateTime(a.expire_at)}</span>}
          </Box>
          <Typography variant="h5" fontWeight={700} className="!mb-4">
            {a.title}
          </Typography>
          {a.summary && <Typography className="!mb-4 font-medium text-gray-700">{a.summary}</Typography>}
          <Typography className="whitespace-pre-line text-gray-800">{a.content}</Typography>
        </Box>
      </Paper>
    </div>
  );
}
