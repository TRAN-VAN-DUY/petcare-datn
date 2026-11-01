# Kiến trúc frontend PetCare Clinic

Frontend xây dựng bằng ReactJS (TanStack Start, render phía server) theo **kiến trúc phân lớp**.
Mỗi lớp chỉ phụ thuộc lớp ngay bên dưới; luật ESLint trong `eslint.config.js` chặn import sai lớp.

```
┌──────────────────────────────────────────────────────────────┐
│ 1. Lớp TRANG          src/routes/                            │  định tuyến, ghép giao diện
├──────────────────────────────────────────────────────────────┤
│ 2. Lớp GIAO DIỆN      src/FE/components/                     │  hiển thị, nhận thao tác
├──────────────────────────────────────────────────────────────┤
│ 3. Lớp LOGIC          src/FE/hooks/                          │  trạng thái, cache, nghiệp vụ phía client
├──────────────────────────────────────────────────────────────┤
│ 4. Lớp DỮ LIỆU        src/FE/services/                       │  gọi REST API của backend
└──────────────────────────────────────────────────────────────┘
        dùng chung: src/FE/types (kiểu dữ liệu), src/FE/lib (hàm tiện ích)
```

Luồng xử lý một thao tác, ví dụ khách hủy lịch hẹn:

```
routes/lich-hen.tsx            trang ghép danh sách lịch hẹn
  └─ components/customer/cancel-appointment.tsx   nút Hủy, hộp xác nhận
       └─ hooks/queries/use-customer.ts           useCancelAppointment(): gọi service, làm mới cache
            └─ services/customer.service.ts       cancelAppointment(id, reason)
                 └─ services/http-client.ts       POST /api/me/appointments/:id/cancel
```

## 1. Lớp trang: `src/routes/`

- Mỗi file là một trang, theo quy ước định tuyến bằng tệp của TanStack Router
  (`lich-hen.tsx` là `/lich-hen`, `thu-cung_.$petId.tsx` là `/thu-cung/:petId`).
- Việc của trang: khai báo route và thẻ `<head>`, đọc tham số URL, kiểm tra quyền truy cập,
  gọi hook lấy dữ liệu, ghép các component.
- **Không** gọi API, **không** chứa khối giao diện dài: phần giao diện lớn tách thành component.

## 2. Lớp giao diện: `src/FE/components/`

| Thư mục      | Nội dung                                                        |
| ------------ | --------------------------------------------------------------- |
| `ui/`        | Thành phần nguyên tố (nút, ô nhập, hộp thoại…) dựa trên Radix UI |
| `layout/`    | Khung chung: header, footer                                     |
| `customer/`  | Giao diện phía khách: đặt lịch, thú cưng, lịch hẹn, thông báo    |
| `admin/`     | Giao diện quản trị: bảng, bộ lọc, thời khoá biểu dùng chung      |
| `doctor/`    | Cổng bác sĩ                                                     |
| `nurse/`     | Cổng y tá                                                       |
| (gốc)        | Thành phần trang trí, hiệu ứng dùng ở nhiều nơi                  |

- Nhận dữ liệu qua props hoặc hook; **không** import `services/`.
- Thông báo kết quả (toast), trạng thái tải, trạng thái rỗng, trạng thái lỗi nằm ở lớp này.

## 3. Lớp logic: `src/FE/hooks/`

- `queries/use-<vai trò>.ts`: hook dữ liệu viết bằng TanStack Query, mỗi vai trò một tệp
  (`use-public`, `use-customer`, `use-doctor`, `use-staff`, `use-admin`).
  - Hook đọc: `useXxx()` bọc `useQuery`, khai báo khoá cache và điều kiện chạy.
  - Hook ghi: `useXxxMutation()` bọc `useMutation`, gọi service rồi làm mới các khoá cache liên quan.
  - Khoá cache tập trung trong đối tượng `xxxKeys` của từng tệp.
- Các hook khác: `useAuth` (phiên đăng nhập), `use-favorites`, `use-scroll-reveal`, `use-debounced`.
- **Không** import component hay trang.

## 4. Lớp dữ liệu: `src/FE/services/`

- `http-client.ts`: điểm duy nhất gửi request: thêm địa chỉ backend, gắn token,
  đọc phản hồi `{ status, message, data }`, chuyển lỗi thành `ApiError`.
- `<miền>.service.ts`: hàm thuần, mỗi hàm ứng với một endpoint, có kiểu đầu vào và đầu ra:
  `auth`, `public`, `customer`, `chat`, `doctor`, `staff`, `admin`, `upload`.
- **Không** dùng React, không giữ trạng thái, không hiển thị gì.

## Dùng chung

- `src/FE/types/`: kiểu dữ liệu theo đặc tả OpenAPI của backend (`models.ts`) và kiểu riêng
  của cổng bác sĩ, y tá (`staff.ts`).
- `src/FE/lib/`: hàm tiện ích không phụ thuộc lớp nào: định dạng tiền, ngày (`format.ts`,
  `date.ts`, `staff-format.ts`), lỗi (`errors.ts`), `cn()` ghép class Tailwind (`utils.ts`).

## Ràng buộc bằng ESLint

| Tệp thuộc lớp                | Không được import                                   |
| ---------------------------- | --------------------------------------------------- |
| Trang, Giao diện             | `@/FE/services/*`                                   |
| Logic (`hooks/`)             | `@/FE/components/*`, `src/routes/*`                 |
| Dữ liệu (`services/`)        | `react`, `@tanstack/react-query`, components, hooks |
| Kiểu (`types/`)              | mọi module khác ngoài `types/`                      |

Chạy `npm run lint` để kiểm tra.
