import { io } from 'socket.io-client';

// Một kết nối Socket.IO dùng chung; cookie phiên được gửi kèm để server biết ai đang kết nối.
let socket = null;

export function getSocket() {
  if (!socket) socket = io(import.meta.env.VITE_API_URL || undefined, { withCredentials: true });
  return socket;
}

// Gọi khi đăng nhập/đăng xuất để kết nối lại với danh tính mới.
export function resetSocket() {
  socket?.disconnect();
  socket = null;
}
