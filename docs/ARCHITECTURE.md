# Kiến trúc

## Tổng thể

```mermaid
flowchart LR
  B[Trình duyệt<br/>React SPA] -- "REST JSON<br/>Bearer JWT" --> A[Express API]
  A -- Mongoose --> M[(MongoDB Atlas<br/>replica set)]
  A -- "multer" --> U[/uploads/]
  A -- "nodemailer" --> E[SMTP hoặc Ethereal]
  A -- "pdfkit" --> P[PDF hóa đơn]
```

Client và server là hai ứng dụng riêng, chạy hai cổng khi phát triển (5173 và 5000) và deploy ở hai nơi (Vercel và Render). Client chỉ nói chuyện với server qua REST, không truy cập database.

## Server

```
server/src/
  index.ts          kết nối DB, chép ảnh mẫu, mở cổng
  app.ts            helmet, cors theo CLIENT_URL, json, rate limit, /uploads tĩnh, /api, middleware lỗi
  config/           đọc biến môi trường, kết nối Mongo
  routes/           mỗi tài nguyên một router; khai báo middleware xác thực, phân quyền, validate
  controllers/      nhận request, kiểm tra chủ sở hữu, gọi model và service, trả response
  services/         nghiệp vụ không phụ thuộc HTTP: billing (tính tiền), pdf, mail
  models/           schema, index
  validators/       schema Zod cho từng body
  middleware/       auth (requireAuth, requireRole), validate, upload, error
  utils/            AppError, phân trang, escape regex, ObjectId
```

Một request đi qua: `router` → `requireAuth` (giải JWT, đọc user từ DB) → `requireRole` → `validateBody` (Zod, bỏ trường lạ) → controller (kiểm tra chủ sở hữu, nghiệp vụ) → response. Bất kỳ lỗi nào ném ra đều về `middleware/error.ts`, nơi đổi `AppError`, lỗi Zod, lỗi trùng khóa 11000, lỗi Multer, JSON hỏng thành mã HTTP và `{ message, errors }`. Express 5 tự chuyển lỗi của hàm async vào middleware lỗi nên controller không cần `try/catch`.

Tính tiền nằm ở `services/billing.ts`, là hàm thuần không đụng database, nên kiểm thử được bằng unit test (`server/tests/billing.test.ts`).

### Luồng đăng nhập

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Server
  participant D as MongoDB
  C->>S: POST /auth/login { email, password }
  S->>D: tìm user theo email (+passwordHash)
  S->>S: bcrypt.compare
  S-->>C: { token (sub, role, exp), user }
  C->>C: lưu token vào localStorage, AuthContext.setUser
  C->>S: GET /invoices (Authorization: Bearer token)
  S->>S: jwt.verify, hết hạn → 401
  S->>D: đọc lại user theo sub
  S-->>C: dữ liệu, hoặc 403 nếu sai vai trò / không phải chủ sở hữu
  Note over C: nhận 401 → AuthContext.logout, về trang đăng nhập
```

Token để trong `localStorage` và gửi qua header, không dùng cookie. Lý do: client và API nằm ở hai tên miền khác nhau (vercel.app, onrender.com); cookie chéo miền cần `SameSite=None; Secure` và chống CSRF riêng. Đổi lại, token trong `localStorage` có thể bị đọc nếu trang dính XSS. Ứng dụng giảm rủi ro này bằng cách không dùng `dangerouslySetInnerHTML`, React tự escape mọi chuỗi hiển thị, và token chỉ sống 1 ngày.

### Luồng nghiệp vụ chính: từ công tơ tới hóa đơn

```mermaid
flowchart TD
  A[Chủ trọ mở Điện nước, chọn kỳ] --> B[GET /readings: số cũ từ kỳ trước<br/>hoặc chỉ số bàn giao]
  B --> C[Nhập số mới, Enter sang dòng kế]
  C --> D{POST /readings/bulk<br/>mọi dòng hợp lệ?}
  D -- không --> E[400 + lỗi theo id phòng<br/>tô đỏ đúng ô, không lưu dòng nào]
  E --> C
  D -- có --> F[Lưu chỉ số]
  F --> G[POST /invoices/generate]
  G --> H{phòng đã có hóa đơn kỳ này?}
  H -- có --> I[409]
  H -- không --> J[billing.ts tính từng khoản<br/>chụp lại giá, transaction insertMany]
  J --> K[Người thuê thấy hóa đơn, tải PDF]
  K --> L[Chủ trọ bấm Đã thu<br/>hoặc gửi email nhắc nợ]
```

## Client

```
client/src/
  main.tsx, router.tsx    createBrowserRouter, lazy load từng trang
  context/                AuthContext, ThemeContext
  store/                  Redux Toolkit: readingsSlice, invoicesSlice
  hooks/                  8 custom hook
  lib/                    api.ts (fetch có token, ApiError), reminders.ts, types.ts, format.ts
  components/ui/          Button, Field, Input, Select, Modal, ConfirmDialog, Badge, Card,
                          Pagination, Segmented, Skeleton, EmptyState, ErrorState,
                          RoomPlate (biển số phòng), Odometer (đồng hồ công tơ), PasswordInput...
  components/layout/      AppShell (sidebar + Outlet), PublicLayout, ProtectedRoute, GuestOnly
  components/owner|rooms|shared/   component nghiệp vụ: PayDialog, RevenueChart, RoomCard,
                          RequestTimeline, ImageUploader...
  components/contracts/   các bước của wizard tạo hợp đồng: RoomPicker, TenantPicker,
                          ContractStepper, ContractSummary
  components/readings/    bảng điện nước: ReadingRow, MeterInput, Usage, ReadingsProgress
  pages/public|auth|owner|tenant|shared/
```

### Sơ đồ route

```mermaid
flowchart TD
  R["/ (PublicLayout + Outlet)"] --> R1["index: tìm phòng"]
  R --> R2["phong/:id"]
  R --> R3["chu-tro"]
  R --> R4["dang-nhap, dang-ky (GuestOnly)"]
  R --> R5["khong-co-quyen (403)"]
  R --> R6["* (404)"]
  Q["/quan-ly (ProtectedRoute role=owner, AppShell + Outlet)"] --> Q1["index: dashboard"]
  Q --> Q2["day-tro, day-tro/:id"]
  Q --> Q3["phong, phong/:id"]
  Q --> Q4["hop-dong, hop-dong/moi, hop-dong/:id"]
  Q --> Q5["dien-nuoc"]
  Q --> Q6["hoa-don, hoa-don/:id"]
  Q --> Q7["sua-chua, lien-he, nguoi-thue, tai-khoan"]
  Q --> Q8["* (404 trong app)"]
  T["/toi (ProtectedRoute role=tenant, AppShell + Outlet)"] --> T1["index: phòng của tôi"]
  T --> T2["hoa-don, hoa-don/:id"]
  T --> T3["sua-chua, tai-khoan"]
  T --> T4["* (404 trong app)"]
```

`ProtectedRoute` chưa đăng nhập thì `Navigate` về `/dang-nhap` kèm địa chỉ đang mở, đăng nhập xong quay lại đúng trang đó. Sai vai trò thì về `/khong-co-quyen`.

## Quản lý state

| Loại | Dùng cho | Vì sao |
|---|---|---|
| **Context** | `AuthContext`: người dùng, token, `login`, `logout`. `ThemeContext`: sáng, tối, theo hệ thống | Gần như mọi component cần đọc, ít khi đổi. Không cần công cụ nặng hơn |
| **Redux Toolkit** | `readingsSlice`: bảng nhập điện nước (hàng chục dòng, nháp, lỗi theo dòng, hoàn tác, lưu, phát hành). `invoicesSlice`: danh sách hóa đơn, bộ lọc, thu tiền, hoàn tác | Đây là hai màn hình có state nhiều và nhiều thao tác cùng sửa một dữ liệu. Reducer gom logic lại một chỗ, `createAsyncThunk` lo trạng thái đang tải và lỗi, `createSelector` tính tổng kWh, số dòng đã nhập mà không tính lại mỗi lần render |
| **State cục bộ** | Form, modal đang mở, ô tìm kiếm, bước của wizard tạo hợp đồng | Chỉ một component dùng, đưa lên Redux chỉ làm code dài hơn |
| **URL** | Bộ lọc trang tìm phòng, trang Phòng (`?trang-thai=&day=&trang=`), trang Người thuê (`?q=&living=&trang=`), mở modal báo hỏng (`?moi=1`) | Gửi link hoặc bấm Back vẫn giữ đúng trạng thái |
| **localStorage** | Token, theme, nháp chỉ số điện nước theo kỳ | Giữ qua lần tải lại trang |

### Custom hook

| Hook | Làm gì | Dùng ở |
|---|---|---|
| `useFetch` | Gọi GET, trả `data/loading/error/refetch`; hủy request cũ bằng `AbortController` khi tham số đổi hoặc component unmount, nên không có kết quả cũ ghi đè kết quả mới | hầu hết trang |
| `useDebounce` | Trì hoãn giá trị 300–400 ms, dọn `setTimeout` khi giá trị đổi | ô tìm kiếm |
| `useLocalStorage` | State đồng bộ với localStorage dạng JSON | ThemeContext lưu lựa chọn sáng, tối, theo hệ thống |
| `useUnsavedChanges` | Chặn rời trang khi còn thay đổi chưa lưu: `useBlocker` cho điều hướng trong app, `beforeunload` cho đóng tab | bảng điện nước, wizard hợp đồng |
| `useMediaQuery` | Theo dõi media query, gỡ listener khi unmount | ThemeContext đọc `prefers-color-scheme` để chế độ "theo hệ thống" đổi ngay khi máy đổi sáng tối |
| `useOnClickOutside` | Đóng menu khi bấm ra ngoài | menu tài khoản |
| `useDocumentTitle` | Đặt tiêu đề tab | mọi trang |
| `useFormFields` | Giữ giá trị form, báo lỗi khi rời ô, lỗi tự mất khi gõ lại đúng | form đăng ký, form hẹn xem phòng |

## Giao diện

Ý tưởng lấy từ hai vật quen thuộc của nhà trọ Việt Nam: **biển số phòng** màu xanh gắn trên cửa (component `RoomPlate`) và **mặt đồng hồ công tơ** với các ô số (component `Odometer`). Màu chính là xanh biển số; vàng điện, xanh nước, đỏ nợ, xanh lá đã thu được dùng nhất quán trong mọi biểu đồ, nhãn và hóa đơn. Font Be Vietnam Pro, có đủ dấu tiếng Việt. Màu, bo góc, bóng đổ khai báo một lần trong `client/src/index.css` bằng token Tailwind v4; chế độ tối có bảng màu riêng chứ không đảo màu tự động.
