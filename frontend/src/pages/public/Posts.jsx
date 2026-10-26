import { Link as RouterLink } from 'react-router';
import { Box, Chip, Grid, Link, Typography } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import PushPinIcon from '@mui/icons-material/PushPin';
import PetsIcon from '@mui/icons-material/Pets';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { dateOnly } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import Loading from '../../components/Loading.jsx';
import EmptyState from '../../components/EmptyState.jsx';

// Bài viết đứng tên phòng khám (giống trang tin tức của các phòng khám), không hiện tên Admin đăng bài.
export const POST_AUTHOR = 'Thú Cưng';

// Thẻ bài viết: ảnh bìa, tiêu đề, tác giả | ngày đăng, mô tả ngắn, "Xem thêm". Dùng ở trang Tin tức và trang chủ.
export function PostCard({ p }) {
  const to = `/tin-tuc/${p.id}`;
  return (
    <Box className="flex h-full flex-col">
      <RouterLink to={to} className="block overflow-hidden rounded">
        {p.image_url ? (
          <img src={p.image_url} alt={p.title} className="aspect-[12/5] w-full object-cover transition-transform duration-300 hover:scale-105" />
        ) : (
          <Box className="flex aspect-[12/5] w-full items-center justify-center bg-gradient-to-r from-teal-700 to-emerald-500 text-white">
            <PetsIcon sx={{ fontSize: 48, opacity: 0.8 }} />
          </Box>
        )}
      </RouterLink>
      <Link component={RouterLink} to={to} underline="hover" color="text.primary" className="!mt-4">
        <Typography variant="h6" fontWeight={500} lineHeight={1.3} className="line-clamp-3">
          {p.title}
        </Typography>
      </Link>
      <Box className="mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-500">
        {Boolean(p.is_pinned) && <Chip size="small" color="warning" icon={<PushPinIcon />} label="Quan trọng" />}
        <span>{POST_AUTHOR}</span>
        <span className="text-gray-300">|</span>
        <span>{dateOnly(p.publish_at)}</span>
      </Box>
      <Typography color="text.secondary" className="!mt-3 line-clamp-4 flex-1">
        {p.summary || p.content}
      </Typography>
      <Link component={RouterLink} to={to} underline="hover" className="!mt-3 inline-flex items-center self-start">
        Xem thêm <ChevronRightIcon fontSize="small" />
      </Link>
    </Box>
  );
}

// Lưới bài viết: 4 cột trên màn hình rộng, 2 cột trên máy tính bảng, 1 cột trên điện thoại.
export function PostGrid({ posts }) {
  return (
    <Grid container spacing={4}>
      {posts.map((p) => (
        <Grid key={p.id} size={{ xs: 12, sm: 6, md: 3 }}>
          <PostCard p={p} />
        </Grid>
      ))}
    </Grid>
  );
}

export default function Posts() {
  const list = useFetch(() => api.get('/posts'), []);

  return (
    <div>
      <PageHeader title="Tin tức" subtitle="Kiến thức chăm sóc thú cưng, thông báo lịch nghỉ và tin tức từ phòng khám" />
      <ErrorAlert error={list.error} onRetry={list.reload} />
      {list.loading ? (
        <Loading />
      ) : list.data.length === 0 ? (
        <EmptyState text="Hiện chưa có bài viết nào." />
      ) : (
        <Box className="rounded-lg bg-white p-6">
          <PostGrid posts={list.data} />
        </Box>
      )}
    </div>
  );
}
