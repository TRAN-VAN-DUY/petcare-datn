import { Link as RouterLink } from 'react-router';
import { Box, Button, Card, CardActions, CardContent, CardMedia, Chip, Typography } from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import StarIcon from '@mui/icons-material/Star';
import { money } from '../utils/format.js';

export const SERVICE_PLACEHOLDER = 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=600&q=60';

export default function ServiceCard({ s, onAdd }) {
  return (
    <Card className="flex h-full flex-col">
      <CardMedia component="img" height="150" image={s.image_url || SERVICE_PLACEHOLDER} alt={s.name} sx={{ height: 150, objectFit: 'cover' }} />
      <CardContent className="flex-1">
        <Chip size="small" label={s.category_name} className="!mb-2" />
        <Typography fontWeight={600}>{s.name}</Typography>
        {s.rating_count > 0 && (
          <Box className="mt-0.5 flex items-center gap-1 text-sm text-gray-600">
            <StarIcon fontSize="inherit" sx={{ color: '#f59e0b' }} />
            {Number(s.rating_avg)} <span className="text-gray-400">({s.rating_count})</span>
          </Box>
        )}
        <Box className="mt-1 flex items-center justify-between text-sm text-gray-600">
          <span className="font-semibold text-teal-700">{money(s.price)}</span>
          <span className="flex items-center gap-1">
            <AccessTimeIcon fontSize="inherit" /> {s.duration_minutes} phút
          </span>
        </Box>
      </CardContent>
      <CardActions>
        <Button size="small" component={RouterLink} to={`/dich-vu/${s.id}`}>
          Chi tiết
        </Button>
        {onAdd && (
          <Button size="small" variant="outlined" onClick={() => onAdd(s)}>
            Chọn dịch vụ
          </Button>
        )}
      </CardActions>
    </Card>
  );
}
