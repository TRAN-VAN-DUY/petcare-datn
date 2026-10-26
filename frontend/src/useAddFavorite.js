import { useNavigate } from 'react-router';
import { api } from './api/client.js';
import { useAuth } from './context/AuthContext.jsx';
import { useNotify } from './context/NotifyContext.jsx';

// Thêm dịch vụ vào "Dịch vụ đã chọn"; chưa đăng nhập thì chuyển tới trang đăng nhập.
export function useAddFavorite() {
  const { user } = useAuth();
  const notify = useNotify();
  const navigate = useNavigate();
  return async (service) => {
    if (!user) return navigate(`/dang-nhap?next=${encodeURIComponent(`/dich-vu/${service.id}`)}`);
    if (user.role !== 'CUSTOMER') return notify('Chức năng dành cho khách hàng', 'info');
    try {
      await api.post('/me/favorites', { serviceId: service.id });
      notify('Đã thêm dịch vụ vào danh sách đã chọn');
    } catch (e) {
      notify(e.message, 'error');
    }
    return undefined;
  };
}
