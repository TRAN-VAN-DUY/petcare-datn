import { useEffect, useState } from "react";

/** Trả về giá trị sau khi ngừng thay đổi `delay` ms (dùng cho ô tìm kiếm gọi API) */
export function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
