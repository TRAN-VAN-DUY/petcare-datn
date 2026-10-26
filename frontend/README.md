# Thú Cưng – Frontend

Giao diện web: ReactJS (Vite), Material UI, Tailwind CSS, gọi API bằng Fetch.

## Chạy trên máy

Cần Node.js 22 trở lên. Backend chạy trước ở cổng 4000.

```bash
cp .env.example .env      # điền VITE_GOOGLE_CLIENT_ID
npm install
npm run dev               # http://localhost:5173
```

Khi chạy dev, Vite chuyển tiếp `/api` và `/socket.io` sang backend (`VITE_BACKEND_URL`).
Vì vậy cookie phiên đăng nhập hoạt động trên cùng `localhost:5173`.

Trong Google Cloud Console, thêm `http://localhost:5173` vào "Authorized JavaScript origins" của OAuth Client ID.

## Các khu vực

| Vai trò | Đường dẫn chính |
| --- | --- |
| Khách | `/`, `/dich-vu`, `/dich-vu-da-chon`, `/dat-lich`, `/lich-hen`, `/thu-cung`, `/tai-khoan` |
| Bác sĩ | `/bac-si/lich-hen`, `/bac-si/lich-lam-viec` |
| Y tá | `/y-ta/lich-hen`, `/y-ta/lich-bac-si`, `/y-ta/ho-so`, `/y-ta/chat` |
| Admin | `/admin/lich-hen`, `/admin/lich-bac-si`, `/admin/dich-vu`, `/admin/khach-hang`, `/admin/nhan-vien`, `/admin/thu-cung`, `/admin/noi-dung` |
