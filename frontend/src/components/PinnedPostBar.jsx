import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Alert, Box, Button } from '@mui/material';
import CampaignIcon from '@mui/icons-material/Campaign';
import { api } from '../api/client.js';
import { useFetch } from '../hooks.js';

const KEY = 'thu-cung:an-bai-ghim';

// sessionStorage có thể bị chặn (cửa sổ ẩn danh, chặn cookie): khi đó chỉ ẩn tới lúc tải lại trang.
const readHidden = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
};

// Bài viết ghim (ví dụ thông báo nghỉ) hiện thành thanh ở đầu mọi trang. Bấm × để ẩn trong phiên làm việc này.
export default function PinnedPostBar() {
  const { data } = useFetch(() => api.get('/posts', { pinned: 1 }), []);
  const [hidden, setHidden] = useState(readHidden);

  const hide = (id) => {
    const next = [...hidden, id];
    setHidden(next);
    try {
      sessionStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // bỏ qua: vẫn ẩn trên màn hình hiện tại
    }
  };

  const shown = (data || []).filter((a) => !hidden.includes(a.id));
  if (!shown.length) return null;
  return (
    <Box className="grid">
      {shown.map((a) => (
        <Alert
          key={a.id}
          severity="warning"
          icon={<CampaignIcon />}
          onClose={() => hide(a.id)}
          sx={{ borderRadius: 0, justifyContent: 'center', '& .MuiAlert-message': { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 } }}
        >
          <b>{a.title}</b>
          <Button size="small" color="inherit" component={RouterLink} to={`/tin-tuc/${a.id}`} sx={{ textDecoration: 'underline', py: 0 }}>
            Xem chi tiết
          </Button>
        </Alert>
      ))}
    </Box>
  );
}
