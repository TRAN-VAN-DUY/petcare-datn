import { Link as RouterLink, useNavigate, useParams } from 'react-router';
import { Alert, Box, Breadcrumbs, Button, Chip, Divider, Grid, Link, Paper, Rating, Typography } from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import PetsIcon from '@mui/icons-material/Pets';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import FolderSharedOutlinedIcon from '@mui/icons-material/FolderSharedOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { money, SPECIES_LABEL } from '../../utils/format.js';
import Loading from '../../components/Loading.jsx';
import ServiceCard, { SERVICE_PLACEHOLDER } from '../../components/ServiceCard.jsx';
import { useAddFavorite } from '../../useAddFavorite.js';
import { useAuth } from '../../context/AuthContext.jsx';
import ServiceReviews from '../../components/ServiceReviews.jsx';

// Quy trình, lưu ý: mỗi dòng một ý.
const lines = (text) => (text || '').split('\n').map((l) => l.trim()).filter(Boolean);

function Section({ title, subtitle, children }) {
  return (
    <Paper className="p-6">
      <Typography variant="h6" fontWeight={700}>
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="body2" color="text.secondary">
          {subtitle}
        </Typography>
      )}
      <Box className="mt-4">{children}</Box>
    </Paper>
  );
}

function Steps({ items }) {
  return (
    <Box component="ol" className="grid gap-0">
      {items.map((step, i) => (
        <Box component="li" key={i} className="flex gap-4">
          <Box className="flex flex-col items-center">
            <Box className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-600 text-sm font-semibold text-white">{i + 1}</Box>
            {i < items.length - 1 && <Box className="w-px flex-1 bg-teal-200" />}
          </Box>
          <Typography className="pb-5 pt-1 text-gray-800">{step}</Typography>
        </Box>
      ))}
    </Box>
  );
}

function Checklist({ items, icon, color }) {
  return (
    <Box component="ul" className="grid gap-3">
      {items.map((t, i) => (
        <Box component="li" key={i} className="flex gap-2">
          <Box sx={{ color, display: 'flex', pt: '2px' }}>{icon}</Box>
          <Typography variant="body2" className="text-gray-800">
            {t}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

function Fact({ icon, label, value }) {
  return (
    <Box className="flex items-start gap-3">
      <Box className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">{icon}</Box>
      <Box>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="body2" fontWeight={600}>
          {value}
        </Typography>
      </Box>
    </Box>
  );
}

export default function ServiceDetail() {
  const { id } = useParams();
  const { data: s, loading, error } = useFetch(() => api.get(`/services/${id}`), [id], { fallback: null });
  const related = useFetch(
    () => (s ? api.get('/services', { categoryId: s.category_id }) : Promise.resolve([])),
    [s?.category_id],
  );
  const addFavorite = useAddFavorite();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (loading) return <Loading />;
  if (error || !s) return <Alert severity="error">{error?.message || 'Không tìm thấy dịch vụ'}</Alert>;

  const bookNow = () =>
    user ? navigate(`/dat-lich?services=${s.id}`) : navigate(`/dang-nhap?next=${encodeURIComponent(`/dat-lich?services=${s.id}`)}`);

  const steps = lines(s.process_steps);
  const prepare = lines(s.preparation_notes);
  const aftercare = lines(s.aftercare_notes);
  const others = (related.data || []).filter((x) => x.id !== s.id).slice(0, 4);
  const species = SPECIES_LABEL[s.target_species] || SPECIES_LABEL.ALL;

  return (
    <div className="grid gap-4">
      <Breadcrumbs>
        <Link component={RouterLink} to="/dich-vu" underline="hover" color="inherit">
          Dịch vụ
        </Link>
        <Typography color="text.secondary">{s.category_name}</Typography>
        <Typography color="text.primary">{s.name}</Typography>
      </Breadcrumbs>

      <Paper className="overflow-hidden">
        <Grid container>
          <Grid size={{ xs: 12, md: 5 }}>
            <img src={s.image_url || SERVICE_PLACEHOLDER} alt={s.name} className="h-full max-h-[420px] w-full object-cover" />
          </Grid>
          <Grid size={{ xs: 12, md: 7 }} className="p-6">
            <Box className="flex flex-wrap gap-2">
              <Chip label={s.category_name} size="small" />
              {Boolean(s.is_featured) && <Chip label="Nổi bật" size="small" color="primary" variant="outlined" />}
            </Box>
            <Typography variant="h5" fontWeight={700} className="!mt-2">
              {s.name}
            </Typography>
            {s.rating_count > 0 ? (
              <Link href="#danh-gia" underline="none" className="mt-1 flex items-center gap-2">
                <Rating value={Number(s.rating_avg)} precision={0.1} size="small" readOnly />
                <Typography variant="body2" color="text.secondary">
                  <b>{Number(s.rating_avg)}</b>/5 · {s.rating_count.toLocaleString('vi-VN')} đánh giá
                </Typography>
              </Link>
            ) : (
              <Typography variant="body2" color="text.secondary" className="!mt-1">
                Chưa có đánh giá
              </Typography>
            )}
            <Typography variant="h5" color="primary" fontWeight={700} className="!my-3">
              {money(s.price)}
            </Typography>
            <Typography className="whitespace-pre-line text-gray-700">{s.description}</Typography>

            <Box className="mt-5 grid gap-4 sm:grid-cols-2">
              <Fact icon={<AccessTimeIcon fontSize="small" />} label="Thời lượng dự kiến" value={`${s.duration_minutes} phút`} />
              <Fact icon={<PetsIcon fontSize="small" />} label="Áp dụng cho" value={species} />
              <Fact icon={<PaymentsOutlinedIcon fontSize="small" />} label="Thanh toán" value="Chuyển khoản QR hoặc tại quầy" />
              <Fact icon={<FolderSharedOutlinedIcon fontSize="small" />} label="Kết quả" value="Lưu trong hồ sơ khám của bé" />
            </Box>

            <Box className="mt-6 flex flex-wrap gap-2">
              <Button variant="contained" size="large" startIcon={<EventAvailableIcon />} onClick={bookNow}>
                Đặt lịch ngay
              </Button>
              <Button variant="outlined" size="large" startIcon={<FavoriteBorderIcon />} onClick={() => addFavorite(s)}>
                Thêm vào dịch vụ đã chọn
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }} className="grid content-start gap-4">
          {steps.length > 0 && (
            <Section title="Quy trình thực hiện" subtitle={`Tổng thời gian khoảng ${s.duration_minutes} phút, có thể thay đổi theo tình trạng của bé`}>
              <Steps items={steps} />
            </Section>
          )}
          {aftercare.length > 0 && (
            <Section title="Chăm sóc sau dịch vụ" subtitle="Bác sĩ sẽ dặn dò thêm tùy tình trạng thực tế của bé">
              <Checklist items={aftercare} icon={<CheckCircleOutlinedIcon fontSize="small" />} color="#0d9488" />
            </Section>
          )}
        </Grid>
        <Grid size={{ xs: 12, md: 5 }} className="grid content-start gap-4">
          {prepare.length > 0 && (
            <Section title="Chuẩn bị trước khi đến" subtitle="Giúp buổi hẹn diễn ra nhanh và chính xác hơn">
              <Checklist items={prepare} icon={<WarningAmberIcon fontSize="small" />} color="#d97706" />
            </Section>
          )}
          <Paper className="p-6">
            <Typography fontWeight={700}>Đặt lịch như thế nào?</Typography>
            <Box component="ol" className="mt-3 grid list-decimal gap-1 pl-5 text-sm text-gray-700">
              <li>Chọn thú cưng, bác sĩ và khung giờ còn trống</li>
              <li>Thanh toán online qua mã QR hoặc chọn trả tại quầy</li>
              <li>Nhận email xác nhận, đến đúng giờ để được phục vụ ngay</li>
              <li>Xem kết quả trong hồ sơ khám và đánh giá dịch vụ</li>
            </Box>
            <Divider className="!my-4" />
            <Button fullWidth variant="contained" onClick={bookNow}>
              Đặt lịch {s.name.toLowerCase()}
            </Button>
          </Paper>
        </Grid>
      </Grid>

      <Box id="danh-gia" sx={{ scrollMarginTop: 80 }}>
        <ServiceReviews serviceId={s.id} />
      </Box>

      {others.length > 0 && (
        <Box>
          <Typography variant="h6" fontWeight={700} className="!mb-3">
            Dịch vụ cùng nhóm {s.category_name.toLowerCase()}
          </Typography>
          <Grid container spacing={2}>
            {others.map((x) => (
              <Grid key={x.id} size={{ xs: 12, sm: 6, md: 3 }}>
                <ServiceCard s={x} onAdd={addFavorite} />
              </Grid>
            ))}
          </Grid>
        </Box>
      )}
    </div>
  );
}
