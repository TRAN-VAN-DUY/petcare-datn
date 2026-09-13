# Trung tâm chăm sóc thú cưng

Hãy tạo cho tôi 1 hệ thống từ đầu đến cuối

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://petcare-datn.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/46b9f581-0be2-4ffa-9d27-3f5577f04d2d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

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
