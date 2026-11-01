import { useEffect, useRef } from "react";

const GOOGLE_SCRIPT_URL = "https://accounts.google.com/gsi/client";
const GOOGLE_CLIENT_ID = import.meta.env["VITE_GOOGLE_CLIENT_ID"] as string | undefined;

type GoogleIdApi = {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential: string }) => void;
  }) => void;
  renderButton: (element: HTMLElement, options: Record<string, string>) => void;
};

// Nút đăng nhập Google (Google Identity Services). Token được gửi lên backend để lấy phiên đăng nhập.
export function BackendLoginCard({
  title,
  error,
  onCredential,
}: {
  title: string;
  error: string | null;
  onCredential: (token: string) => void;
}) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined;

    const renderButton = () => {
      const googleId = (window as unknown as { google?: { accounts?: { id?: GoogleIdApi } } })
        .google?.accounts?.id;
      if (!googleId || !buttonRef.current) return false;
      googleId.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => callbackRef.current(response.credential),
      });
      googleId.renderButton(buttonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "signin_with",
        shape: "pill",
        locale: "vi",
      });
      return true;
    };

    if (renderButton()) return undefined;

    let script = document.querySelector<HTMLScriptElement>(`script[src="${GOOGLE_SCRIPT_URL}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = GOOGLE_SCRIPT_URL;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", renderButton);
    return () => script?.removeEventListener("load", renderButton);
  }, []);

  return (
    <section className="mx-auto mt-10 max-w-md rounded-[28px] border border-slate-200 bg-white p-6 text-center shadow-[0_12px_30px_rgba(15,23,42,0.05)] sm:p-8">
      <p className="text-[10px] uppercase tracking-[0.22em] text-slate-600">Đăng nhập</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">{title}</h1>
      <p className="mt-2 text-sm text-slate-700">
        Đăng nhập bằng tài khoản Google đã được phòng khám cấp quyền.
      </p>

      {GOOGLE_CLIENT_ID ? (
        <div ref={buttonRef} className="mt-6 flex min-h-11 justify-center" />
      ) : (
        <p className="mt-6 rounded-2xl border border-dashed border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Chưa cấu hình VITE_GOOGLE_CLIENT_ID trong file .env của frontend.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
