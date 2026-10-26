import { Paper, Typography } from '@mui/material';
import { dateTime } from '../utils/format.js';

// Danh sách hồ sơ bệnh án theo từng lần khám
export default function RecordList({ records, emptyText = 'Chưa có hồ sơ khám bệnh.' }) {
  if (!records?.length) return <Typography color="text.secondary">{emptyText}</Typography>;
  return (
    <div className="grid gap-3">
      {records.map((r) => (
        <Paper key={r.id} className="p-4">
          <Typography fontWeight={600}>
            {dateTime(r.start_at)} · BS. {r.doctor_name}
          </Typography>
          {r.weight_kg != null && <Typography variant="body2">Cân nặng: {r.weight_kg} kg</Typography>}
          {r.health_status && <Typography variant="body2">Tình trạng: {r.health_status}</Typography>}
          <Typography variant="body2" className="mt-1 whitespace-pre-line">
            {r.notes}
          </Typography>
        </Paper>
      ))}
    </div>
  );
}
