import { Link as RouterLink } from 'react-router';
import { Button } from '@mui/material';
import EmptyState from '../../components/EmptyState.jsx';

export default function NotFound() {
  return <EmptyState text="Không tìm thấy trang." action={<Button component={RouterLink} to="/">Về trang chủ</Button>} />;
}
