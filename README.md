# Trung tâm chăm sóc thú cưng

Ứng dụng quản lý phòng khám và chăm sóc thú cưng.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Cấu trúc FE/BE theo MVC

Mã nguồn được chia thành hai khu vực chính:

```text
src/
├── FE/
│   ├── assets/       # Hình ảnh và tài nguyên giao diện
│   ├── components/   # Component UI dùng lại
│   ├── hooks/        # React hooks và trạng thái phía trình duyệt
│   ├── pages/        # Toàn bộ giao diện của từng trang
│   └── lib/          # Utility và logic trình bày
├── BE/
│   ├── lib/          # Server functions và tiện ích server
│   ├── server.ts     # Server implementation
│   └── start.ts      # Middleware và khởi tạo server
├── routes/           # Route adapter của TanStack Start, bắt buộc đặt ở đây
├── server.ts         # Adapter trỏ vào BE/server.ts
└── start.ts          # Adapter trỏ vào BE/start.ts
```

`FE/pages/` là lớp View của MVC. `routes/` chỉ là route adapter để TanStack Start nhận diện URL và chuyển tiếp đến View tương ứng. Phần xử lý dữ liệu phía server đặt trong `BE/`; các module Supabase dùng chung vẫn ở `src/integrations/` để cả FE và BE có thể dùng đúng client tương ứng.
