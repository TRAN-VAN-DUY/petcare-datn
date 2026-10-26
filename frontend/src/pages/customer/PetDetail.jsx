import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Alert, Avatar, Box, Button, Grid, Paper, Typography } from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import { GENDER_LABEL, dateOnly } from '../../utils/format.js';
import Loading from '../../components/Loading.jsx';
import AppointmentTable from '../../components/AppointmentTable.jsx';
import RecordList from '../../components/RecordList.jsx';
import PetFormDialog from '../../components/PetFormDialog.jsx';

const Info = ({ label, value }) => (
  <div>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    <Typography>{value || '—'}</Typography>
  </div>
);

export default function PetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(() => api.get(`/me/pets/${id}`), [id]);
  const [edit, setEdit] = useState(false);

  if (loading) return <Loading />;
  if (error) return <Alert severity="error">{error.message}</Alert>;
  const { pet, appointments, records } = data;

  return (
    <div className="grid gap-6">
      <Paper className="p-6">
        <Box className="flex flex-wrap items-center gap-4">
          <Avatar src={pet.avatar_url} sx={{ width: 88, height: 88 }}>
            {pet.name[0]}
          </Avatar>
          <div className="flex-1">
            <Typography variant="h5" fontWeight={700}>
              {pet.name}
            </Typography>
            <Typography color="text.secondary">
              {pet.species} · {GENDER_LABEL[pet.gender]}
            </Typography>
          </div>
          <Button variant="outlined" onClick={() => setEdit(true)}>
            Sửa thông tin
          </Button>
        </Box>
        <Grid container spacing={2} className="mt-4">
          {[
            ['Giống', pet.breed],
            ['Ngày sinh', dateOnly(pet.birth_date)],
            ['Cân nặng', pet.weight_kg != null ? `${pet.weight_kg} kg` : ''],
            ['Triệt sản', pet.is_neutered ? 'Đã triệt sản' : 'Chưa'],
            ['Đặc điểm nhận dạng', pet.identifying_marks],
            ['Ghi chú', pet.note],
          ].map(([label, value]) => (
            <Grid key={label} size={{ xs: 6, md: 4 }}>
              <Info label={label} value={value} />
            </Grid>
          ))}
        </Grid>
      </Paper>

      <div>
        <Typography variant="h6" fontWeight={700} className="!mb-2">
          Lịch sử đặt lịch
        </Typography>
        {appointments.length ? (
          <AppointmentTable rows={appointments} showPet={false} showReview onRowClick={(a) => navigate(`/lich-hen/${a.id}`)} />
        ) : (
          <Typography color="text.secondary">Thú cưng chưa có lịch sử đặt lịch.</Typography>
        )}
      </div>

      <div>
        <Typography variant="h6" fontWeight={700} className="!mb-2">
          Hồ sơ bệnh án
        </Typography>
        <RecordList records={records} />
      </div>

      <PetFormDialog open={edit} pet={pet} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); reload(); }} />
    </div>
  );
}
