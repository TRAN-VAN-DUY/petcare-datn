import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Avatar, Button, Card, CardActionArea, CardContent, Grid, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { GENDER_LABEL } from '../../utils/format.js';
import PageHeader from '../../components/PageHeader.jsx';
import ErrorAlert from '../../components/ErrorAlert.jsx';
import Loading from '../../components/Loading.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import PetFormDialog from '../../components/PetFormDialog.jsx';

export default function MyPets() {
  const { data, loading, error, reload } = useFetch(() => api.get('/me/pets'), []);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div>
      <PageHeader
        title="Thú cưng của tôi"
        subtitle="Chọn một thú cưng để xem thông tin, lịch sử đặt lịch và hồ sơ khám bệnh"
        action={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>Thêm thú cưng</Button>}
      />
      <ErrorAlert error={error} onRetry={reload} />
      {loading ? (
        <Loading />
      ) : data.length === 0 ? (
        <EmptyState text="Bạn chưa có thú cưng nào." />
      ) : (
        <Grid container spacing={2}>
          {data.map((p) => (
            <Grid key={p.id} size={{ xs: 12, sm: 6, md: 3 }}>
              <Card>
                <CardActionArea onClick={() => navigate(`/thu-cung/${p.id}`)}>
                  <CardContent className="text-center">
                    <Avatar src={p.avatar_url} sx={{ width: 72, height: 72, mx: 'auto', mb: 1 }}>
                      {p.name[0]}
                    </Avatar>
                    <Typography fontWeight={600}>{p.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {p.species} · {GENDER_LABEL[p.gender]} {p.breed ? `· ${p.breed}` : ''}
                    </Typography>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
      <PetFormDialog open={open} pet={null} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); reload(); }} />
    </div>
  );
}
