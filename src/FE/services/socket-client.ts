/**
 * Kết nối Socket.IO tới backend (backend/src/sockets/index.js) để nhận dữ liệu thời gian thực:
 * - notification:new   thông báo mới cho chính tài khoản đang đăng nhập (chuông)
 * - chat:message       tin nhắn mới trong hội thoại đang mở
 * - chat:conversation  hội thoại đổi trạng thái (đã đóng)
 *
 * Chỉ có MỘT kết nối cho cả trang. Backend nhận ra người dùng lúc bắt tay (handshake) bằng
 * token đăng nhập hoặc mã khách vãng lai, nên khi hai giá trị này đổi thì kết nối lại.
 * Mất kết nối thì thư viện tự nối lại; các nơi dùng vẫn giữ hỏi lại định kỳ để dự phòng.
 */
import { io, type Socket } from "socket.io-client";
import { API_BASE_URL, REMOTE_API_URL, guestKeyStore, tokenStore } from "./http-client";

/**
 * Dev gọi API qua proxy của Vite (/api) thì socket cũng đi qua proxy /socket.io (vite.config.ts),
 * tức là cùng địa chỉ với trang. Bản build nối thẳng tới địa chỉ backend (bỏ phần /api).
 */
const SOCKET_URL = API_BASE_URL.startsWith("/") ? undefined : new URL(REMOTE_API_URL).origin;

let socket: Socket | null = null;
/** Danh tính đã dùng lúc bắt tay, để biết khi nào cần kết nối lại */
let identity = "";

const currentIdentity = () => `${tokenStore.get() ?? ""}|${guestKeyStore.get() ?? ""}`;

/** Lấy kết nối dùng chung (tạo khi gọi lần đầu). Chỉ gọi trên trình duyệt, không gọi lúc render phía server */
export function getSocket(): Socket {
  if (!socket) {
    identity = currentIdentity();
    socket = io(SOCKET_URL, {
      withCredentials: true,
      // Hàm thay vì object: mỗi lần nối lại đều đọc token, mã khách mới nhất
      auth: (cb) => cb({ token: tokenStore.get(), guestKey: guestKeyStore.get() }),
    });
  }
  return socket;
}

/**
 * Đăng nhập, đăng xuất hoặc khách vãng lai vừa nhận mã khách: kết nối lại để backend
 * xếp vào đúng phòng (user:<id>) và cho vào đúng hội thoại.
 */
export function refreshSocketIdentity() {
  const s = getSocket();
  const next = currentIdentity();
  if (next === identity) return s;
  identity = next;
  s.disconnect().connect();
  return s;
}

/**
 * Vào phòng của một hội thoại để nhận tin nhắn mới. Tự vào lại sau mỗi lần nối lại
 * (nối lại là phiên socket mới, backend đã quên các phòng cũ). Trả hàm rời phòng.
 */
export function joinConversation(conversationId: number) {
  const s = refreshSocketIdentity();
  const join = () => s.emit("conversation:join", conversationId);
  if (s.connected) join();
  s.on("connect", join);
  return () => {
    s.off("connect", join);
    if (s.connected) s.emit("conversation:leave", conversationId);
  };
}
