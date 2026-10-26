import { Link as RouterLink, useParams, useSearchParams } from 'react-router';
import { Alert, Button, Paper, Typography } from '@mui/material';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks.js';
import Loading from '../../components/Loading.jsx';
import AppointmentInfo from '../../components/AppointmentInfo.jsx';
import RecordList from '../../components/RecordList.jsx';
import ReviewForm from '../../components/ReviewForm.jsx';

export default function AppointmentDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { data: a, loading, error } = useFetch(() => api.get(`/me/appointments/${id}`), [id]);

  if (loading) return <Loading />;
  if (error) return <Alert severity="error">{error.message}</Alert>;
  const canPay = a.payment_method === 'ONLINE' && a.payment_status === 'UNPAID' && a.status !== 'CANCELLED';

  return (
    <div className="grid gap-4">
      {params.get('payment') === 'cancel' && <Alert severity="warning">Bạn đã hủy thanh toán. Có thể thanh toán lại hoặc trả tại quầy.</Alert>}
      <AppointmentInfo a={a} />
      {canPay && (
        <Alert severity="info" action={<Button component={RouterLink} to={`/lich-hen/${a.id}/thanh-toan`}>Thanh toán ngay</Button>}>
          Lịch hẹn chưa được thanh toán.
        </Alert>
      )}
      {a.record && (
        <Paper className="p-5">
          <Typography fontWeight={700} className="!mb-2">Hồ sơ khám</Typography>
          <RecordList records={[{ ...a.record, start_at: a.start_at }]} />
        </Paper>
      )}
      {/* Chỉ lịch hẹn đã hoàn thành mới được đánh giá */}
      {a.status === 'COMPLETED' && <ReviewForm appointment={a} />}
    </div>
  );
}
