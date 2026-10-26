import { useNavigate, useParams } from 'react-router';
import { Alert, Box, Button, Chip, Grid, Paper, Rating, Typography } from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { money } from '../../utils/format.js';
import Loading from '../../components/Loading.jsx';
import { SERVICE_PLACEHOLDER } from '../../components/ServiceCard.jsx';
import { useAddFavorite } from '../../useAddFavorite.js';
import { useAuth } from '../../context/AuthContext.jsx';
import ServiceReviews from '../../components/ServiceReviews.jsx';

export default function ServiceDetail() {
  const { id } = useParams();
  const { data: s, loading, error } = useFetch(() => api.get(`/services/${id}`), [id]);
  const addFavorite = useAddFavorite();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (loading) return <Loading />;
  if (error) return <Alert severity="error">{error.message}</Alert>;

  const bookNow = () =>
    user ? navigate(`/dat-lich?services=${s.id}`) : navigate(`/dang-nhap?next=${encodeURIComponent(`/dat-lich?services=${s.id}`)}`);

  return (
    <div className="grid gap-4">
      <Paper className="overflow-hidden">
        <Grid container>
          <Grid size={{ xs: 12, md: 5 }}>
            <img src={s.image_url || SERVICE_PLACEHOLDER} alt={s.name} className="h-full max-h-[380px] w-full object-cover" />
          </Grid>
          <Grid size={{ xs: 12, md: 7 }} className="p-6">
            <Chip label={s.category_name} size="small" />
            <Typography variant="h5" fontWeight={700} className="!mt-2">
              {s.name}
            </Typography>
            {s.rating_count > 0 && (
              <Box className="mt-1 flex items-center gap-2">
                <Rating value={Number(s.rating_avg)} precision={0.1} size="small" readOnly />
                <Typography variant="body2" color="text.secondary">
                  {Number(s.rating_avg)} · {s.rating_count} đánh giá
                </Typography>
              </Box>
            )}
            <Box className="my-3 flex gap-6">
              <Typography variant="h6" color="primary" fontWeight={700}>
                {money(s.price)}
              </Typography>
              <Typography className="self-center text-gray-600">Thời lượng: {s.duration_minutes} phút</Typography>
            </Box>
            <Typography className="whitespace-pre-line text-gray-700">{s.description}</Typography>
            <Box className="mt-6 flex gap-2">
              <Button variant="contained" onClick={bookNow}>
                Đặt lịch ngay
              </Button>
              <Button variant="outlined" onClick={() => addFavorite(s)}>
                Thêm vào dịch vụ đã chọn
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>
      <ServiceReviews serviceId={s.id} />
    </div>
  );
}
