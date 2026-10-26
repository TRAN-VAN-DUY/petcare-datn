import { useCallback, useEffect, useState } from 'react';

// Tải dữ liệu bất đồng bộ: const { data, loading, error, reload } = useFetch(() => api.get(...), [deps])
// Khi lỗi, data = fallback (mặc định []) để trang danh sách không bị crash; trang tự hiện error nếu cần.
export function useFetch(fn, deps = [], { fallback = [] } = {}) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(fn, deps);
  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    return load()
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((error) => setState({ data: fallback, loading: false, error }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { ...state, reload, setData: (data) => setState((s) => ({ ...s, data })) };
}
