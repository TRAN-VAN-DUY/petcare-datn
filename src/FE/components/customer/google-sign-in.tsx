import { useEffect, useRef, useState } from "react";

/**
 * Nút "Đăng nhập bằng Google" (Google Identity Services).
 * Dùng cùng GOOGLE_CLIENT_ID với backend; địa chỉ frontend phải có trong
 * "Authorized JavaScript origins" của OAuth Client trên Google Cloud.
 */
export const GOOGLE_CLIENT_ID =
  (import.meta.env["VITE_GOOGLE_CLIENT_ID"] as string | undefined) ??
  "557951793502-12cjt24eulaq3ru0j191fdfg1bpbif97.apps.googleusercontent.com";

type GoogleId = {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential: string }) => void;
    ux_mode?: "popup";
  }) => void;
  renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const SCRIPT_SRC = "https://accounts.google.com/gsi/client";
let scriptPromise: Promise<void> | null = null;

function loadScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const el = document.createElement("script");
    el.src = SCRIPT_SRC;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => {
      scriptPromise = null;
      reject(new Error("Không tải được Google"));
    };
    document.head.appendChild(el);
  });
  return scriptPromise;
}

export function GoogleSignInButton({
  onCredential,
  width = 320,
}: {
  onCredential: (credential: string) => void;
  width?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  callback.current = onCredential;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadScript()
      .then(() => {
        const google = window.google?.accounts.id;
        if (cancelled || !google || !ref.current) return;
        google.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (res) => callback.current(res.credential),
          ux_mode: "popup",
        });
        google.renderButton(ref.current, {
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "signin_with",
          locale: "vi",
          width,
        });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [width]);

  if (failed) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Không tải được nút đăng nhập Google. Bạn kiểm tra mạng rồi tải lại trang nhé.
      </p>
    );
  }
  // Khung giữ chỗ cao 44px để nút không làm nhảy bố cục khi tải xong
  return <div ref={ref} className="flex min-h-11 justify-center" />;
}
