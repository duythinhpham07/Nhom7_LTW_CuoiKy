# Rentora — BTL Lập trình Web, Đề 4 (Nhóm 7)

Đọc trước khi sửa: `docs/PROGRESS.md` (đang ở đâu), `docs/DECISIONS.md` (vì sao làm vậy), `docs/REQUIREMENTS_MATRIX.md`.

## Cấu trúc

- `client/`: React 19 + TypeScript + Vite + Tailwind v4 + Redux Toolkit + React Router (`createBrowserRouter`, lazy). Route trong `src/router.tsx`, gọi API qua `src/lib/api.ts`.
- `server/`: Express 5 + Mongoose + Zod. `routes` → `controllers` → `services` (`billing.ts` là hàm thuần) → `models`. Lỗi về `middleware/error.ts`.

## Lệnh

```bash
cd server && npm run dev:mem      # API + MongoDB trong bộ nhớ (replica set), tự seed
cd client && npm run dev          # http://localhost:5173
cd server && npm test             # unit test tính tiền
cd server && npm run test:api     # 60 test API, cần dev:mem vừa bật lại (test ghi dữ liệu)
cd server && npm run typecheck && npm run build
cd client && npx tsc -b && npm run lint && npm run build
```

Trên Windows, tắt `dev:mem` bằng TaskStop không giết tiến trình node con: phải dừng các tiến trình có `dev-memory` trong dòng lệnh, nếu không server cũ vẫn giữ cổng 5000.

## Quy tắc nghiệp vụ không được phá

- Tiền chỉ tính ở server (`services/billing.ts`); hóa đơn lưu bản chụp giá; tiền là số nguyên đồng.
- Số điện nước cũ lấy từ server, không nhận từ client. Có dòng sai thì không lưu dòng nào, lỗi trả theo id phòng.
- Chặn trùng bằng index của database: `{ room, period }` unique trên invoices; partial unique `room` và `tenant` khi `status: 'active'` trên contracts. Chuyển trạng thái (thu tiền, sửa chữa) dùng `findOneAndUpdate` có điều kiện trạng thái hiện tại.
- Mọi truy vấn của chủ trọ lọc theo `owner`; truy cập theo id phải so chủ sở hữu, sai thì 403.

## Quy ước

- Code không có comment; giao diện và tài liệu tiếng Việt, tên biến tiếng Anh.
- Class Tailwind ghép bằng `cn()` (`components/ui/cn.ts`, có tailwind-merge biết token riêng).
- Khung cuộn ngang của bảng phải có `relative`, nếu không chữ `sr-only` trong bảng làm tràn cả trang.
- Commit dưới tên người thực hiện, không thêm dòng Co-Authored-By.
