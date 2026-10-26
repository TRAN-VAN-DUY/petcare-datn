import { Alert, Button } from '@mui/material';

// Thông báo lỗi tải dữ liệu kèm nút thử lại
export default function ErrorAlert({ error, onRetry }) {
  if (!error) return null;
  return (
    <Alert severity="error" className="mb-4" action={onRetry && <Button onClick={onRetry}>Thử lại</Button>}>
      {[0, 502, 504].includes(error.status) ? 'Không kết nối được máy chủ. Kiểm tra backend đã chạy chưa.' : error.message}
    </Alert>
  );
}
