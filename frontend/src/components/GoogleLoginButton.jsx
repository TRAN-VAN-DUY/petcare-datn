import { useEffect, useRef } from 'react';
import { Alert } from '@mui/material';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// Nút "Đăng nhập bằng Google" của Google Identity Services. onCredential nhận Google ID token.
export default function GoogleLoginButton({ onCredential }) {
  const ref = useRef(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;

  useEffect(() => {
    if (!CLIENT_ID) return undefined;
    let timer;
    const render = () => {
      const gsi = window.google?.accounts?.id;
      if (!gsi || !ref.current) {
        timer = setTimeout(render, 200); // chờ script gsi/client tải xong
        return;
      }
      gsi.initialize({ client_id: CLIENT_ID, callback: (res) => callbackRef.current(res.credential) });
      gsi.renderButton(ref.current, { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', locale: 'vi' });
    };
    render();
    return () => clearTimeout(timer);
  }, []);

  if (!CLIENT_ID) return <Alert severity="warning">Chưa cấu hình VITE_GOOGLE_CLIENT_ID</Alert>;
  return <div ref={ref} />;
}
