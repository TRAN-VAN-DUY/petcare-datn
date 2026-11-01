// Cache trong bộ nhớ: tokenHash -> user, để không phải tra DB ở mọi request.
// Giữ tối đa TTL_MS; bị xóa ngay khi đăng xuất, đăng nhập lại hoặc Admin khóa tài khoản.
const TTL_MS = 60 * 1000;
const cache = new Map();

export const sessionCache = {
  get(tokenHash) {
    const item = cache.get(tokenHash);
    if (!item) return null;
    if (Date.now() > item.expiresAt) {
      cache.delete(tokenHash);
      return null;
    }
    return item.user;
  },
  set(tokenHash, user) {
    cache.set(tokenHash, { user, expiresAt: Date.now() + TTL_MS });
  },
  invalidate(tokenHash) {
    cache.delete(tokenHash);
  },
  invalidateUser(userId) {
    for (const [key, item] of cache) if (item.user.id === userId) cache.delete(key);
  },
};
