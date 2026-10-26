import { Link as RouterLink } from 'react-router';
import { Avatar, Box, Button, Card, CardContent, Grid, Paper, Typography } from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import ServiceCard from '../../components/ServiceCard.jsx';
import Loading from '../../components/Loading.jsx';
import { useAddFavorite } from '../../useAddFavorite.js';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import { PostGrid } from './Posts.jsx';

export default function Home() {
  const { data, loading, error, reload } = useFetch(() => api.get('/home'), [], { fallback: null });
  const addFavorite = useAddFavorite();
  const intro = data?.contents?.intro;

  return (
    <div>
      <Paper className="mb-8 overflow-hidden !border-0 !bg-gradient-to-r from-teal-700 to-emerald-500 p-8 text-white md:p-12">
        <Typography variant="h4" fontWeight={700}>
          {intro?.title || 'Phòng khám thú y Thú Cưng'}
        </Typography>
        <Typography className="mt-3 max-w-2xl opacity-90">
          {intro?.body || 'Chăm sóc toàn diện cho thú cưng của bạn: khám bệnh, tiêm phòng, spa và xét nghiệm.'}
        </Typography>
        <Box className="mt-6 flex flex-wrap gap-3">
          <Button variant="contained" color="secondary" component={RouterLink} to="/dich-vu">
            Xem dịch vụ & đặt lịch
          </Button>
          <Typography className="self-center text-sm opacity-90">Thứ Hai – Thứ Bảy, 08:00–16:00 · Hotline {data?.contents?.hotline?.body || '1900 0000'}</Typography>
        </Box>
      </Paper>

      <ErrorAlert error={error} onRetry={reload} />
      {loading ? (
        <Loading />
      ) : !data ? null : (
        <>
          <Typography variant="h6" fontWeight={700} className="!mb-3">
            Dịch vụ nổi bật
          </Typography>
          <Grid container spacing={2} className="mb-10">
            {data.featured.map((s) => (
              <Grid key={s.id} size={{ xs: 12, sm: 6, md: 3 }}>
                <ServiceCard s={s} onAdd={addFavorite} />
              </Grid>
            ))}
          </Grid>

          <Typography variant="h6" fontWeight={700} className="!mb-3">
            Đội ngũ bác sĩ
          </Typography>
          {data.doctors.length === 0 && <Typography color="text.secondary">Đang cập nhật.</Typography>}
          <Grid container spacing={2}>
            {data.doctors.map((d) => (
              <Grid key={d.id} size={{ xs: 12, sm: 6, md: 3 }}>
                <Card className="h-full text-center">
                  <CardContent>
                    <Avatar src={d.avatar_url} sx={{ width: 72, height: 72, mx: 'auto', mb: 1 }} />
                    <Typography fontWeight={600}>BS. {d.full_name}</Typography>
                    {d.experience_years != null && (
                      <Typography variant="body2" color="text.secondary">
                        {d.experience_years} năm kinh nghiệm
                      </Typography>
                    )}
                    {d.achievements && <Typography variant="body2" className="mt-2">{d.achievements}</Typography>}
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {data.posts?.length > 0 && (
            <Box className="mt-10 rounded-lg bg-white p-6">
              <Box className="mb-5 flex items-center justify-between">
                <Typography variant="h6" fontWeight={700}>
                  Tin tức & kiến thức
                </Typography>
                <Button component={RouterLink} to="/tin-tuc">
                  Xem tất cả
                </Button>
              </Box>
              <PostGrid posts={data.posts} />
            </Box>
          )}
        </>
      )}
    </div>
  );
}
