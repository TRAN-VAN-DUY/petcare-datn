// Gọi API backend bằng Fetch. credentials: 'include' để gửi kèm cookie phiên sessionToken.
const BASE = `${import.meta.env.VITE_API_URL || ''}/api`;

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(method, path, body) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    // Không gửi được request: mất mạng, frontend dev server hoặc backend đã tắt
    throw new ApiError(0, 'Không kết nối được máy chủ. Kiểm tra mạng hoặc server đã chạy chưa.');
  }
  let json = null;
  try {
    json = await res.json();
  } catch {
    // phản hồi không phải JSON
  }
  if (!res.ok || json?.status === false) throw new ApiError(res.status, json?.message || 'Có lỗi xảy ra, vui lòng thử lại');
  return json?.data;
}

// Tạo query string, bỏ qua giá trị rỗng
export const qs = (params = {}) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') p.append(k, v);
  });
  const s = p.toString();
  return s ? `?${s}` : '';
};

// Tải ảnh lên (multipart). folder: pets | services | avatars. Trả về { url }.
export async function uploadImage(file, folder) {
  const fd = new FormData();
  fd.append('file', file);
  let res;
  try {
    res = await fetch(`${BASE}/uploads/image?folder=${folder}`, { method: 'POST', credentials: 'include', body: fd });
  } catch {
    throw new ApiError(0, 'Không kết nối được máy chủ. Kiểm tra mạng hoặc server đã chạy chưa.');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.status === false) throw new ApiError(res.status, json?.message || 'Không tải được ảnh lên');
  return json.data;
}

export const api = {
  get: (path, params) => request('GET', `${path}${qs(params)}`),
  post: (path, body = {}) => request('POST', path, body),
  put: (path, body = {}) => request('PUT', path, body),
  del: (path) => request('DELETE', path),
};
