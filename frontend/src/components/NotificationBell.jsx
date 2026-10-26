import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Badge, Box, Button, Divider, IconButton, Menu, MenuItem, Tooltip, Typography } from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import StarRateIcon from '@mui/icons-material/StarRate';
import { api } from '../api/client.js';
import { getSocket } from '../socket.js';
import { dateTime } from '../utils/format.js';

// Chuông thông báo của khách: lịch hẹn hoàn tất thì có thông báo mời đánh giá, bấm vào mở phần đánh giá.
export default function NotificationBell() {
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState(null);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);

  const load = () =>
    api
      .get('/me/notifications')
      .then((d) => {
        setItems(d.items);
        setUnread(d.unread);
      })
      .catch(() => {});

  useEffect(() => {
    load();
    // Bác sĩ bấm hoàn thành lịch hẹn: server đẩy thông báo mới qua Socket.IO, chuông cập nhật ngay.
    const socket = getSocket();
    const onNew = (n) => {
      setItems((cur) => [n, ...cur.filter((x) => x.id !== n.id)].slice(0, 20));
      setUnread((u) => u + 1);
    };
    socket.on('notification:new', onNew);
    // Mất kết nối rồi kết nối lại: tải lại để không sót thông báo.
    socket.on('connect', load);
    return () => {
      socket.off('notification:new', onNew);
      socket.off('connect', load);
    };
  }, []);

  const open = async (n) => {
    setAnchor(null);
    if (!n.is_read) {
      setItems((cur) => cur.map((x) => (x.id === n.id ? { ...x, is_read: 1 } : x)));
      setUnread((u) => Math.max(0, u - 1));
      api.put(`/me/notifications/${n.id}/read`).catch(() => {});
    }
    if (n.link) navigate(n.link);
  };

  const readAll = async () => {
    setItems((cur) => cur.map((x) => ({ ...x, is_read: 1 })));
    setUnread(0);
    api.put('/me/notifications/read-all').catch(() => {});
  };

  return (
    <>
      <Tooltip title="Thông báo">
        <IconButton
          aria-label={unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'}
          onClick={(e) => {
            setAnchor(e.currentTarget);
            load();
          }}
        >
          <Badge badgeContent={unread} color="error" max={9}>
            <NotificationsIcon />
          </Badge>
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 380, maxWidth: 'calc(100vw - 32px)', maxHeight: 480 } } }}
      >
        <Box className="flex items-center justify-between px-4 py-2">
          <Typography fontWeight={700}>Thông báo</Typography>
          {unread > 0 && (
            <Button size="small" onClick={readAll}>
              Đánh dấu đã đọc hết
            </Button>
          )}
        </Box>
        <Divider />
        {items.length === 0 && (
          <Box className="px-4 py-6 text-center text-sm text-gray-500">Chưa có thông báo nào.</Box>
        )}
        {items.map((n) => (
          <MenuItem
            key={n.id}
            onClick={() => open(n)}
            sx={{ whiteSpace: 'normal', alignItems: 'flex-start', gap: 1.5, py: 1.5, bgcolor: n.is_read ? 'transparent' : '#f0fdfa' }}
          >
            <StarRateIcon sx={{ color: '#f59e0b', mt: 0.3 }} />
            <Box className="flex-1">
              <Typography variant="body2" fontWeight={n.is_read ? 400 : 700}>
                {n.title}
              </Typography>
              {n.body && (
                <Typography variant="body2" color="text.secondary">
                  {n.body}
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary">
                {dateTime(n.created_at)}
              </Typography>
            </Box>
            {!n.is_read && <Box className="mt-2 h-2 w-2 shrink-0 rounded-full bg-teal-600" />}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
