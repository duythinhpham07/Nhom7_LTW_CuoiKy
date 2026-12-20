# Rentora: ứng dụng web quản lý nhà trọ

Bài tập lớn cuối kỳ môn Lập trình Web, Đề 4: Quản lý nhà trọ. Nhóm 7, giảng viên Ngô Văn Nhận.

Rentora hỗ trợ chủ trọ quản lý phòng, hợp đồng, chỉ số điện nước và hóa đơn hằng tháng; người thuê tra cứu hóa đơn và gửi yêu cầu sửa chữa; khách tìm phòng còn trống. Dữ liệu minh họa gồm 68 nhà cho thuê tại 12 quận nội thành Hà Nội.

| Vai trò | Chức năng chính |
|---|---|
| Khách | Tìm phòng trống theo khu vực, tên đường, tên nhà trọ hoặc trường học gần đó; lọc theo giá, diện tích, tiện ích; ước tính tiền điện nước; để lại thông tin liên hệ |
| Chủ trọ | Quản lý dãy trọ, phòng, người thuê và hợp đồng; nhập chỉ số điện nước; phát hành hóa đơn, ghi nhận thu tiền, nhắc nợ; xử lý yêu cầu sửa chữa; theo dõi doanh thu và công nợ |
| Người thuê | Xem phòng, hợp đồng và chi tiết từng khoản trong hóa đơn; tải hóa đơn PDF; gửi yêu cầu sửa chữa kèm ảnh và theo dõi trạng thái |

## Bản chạy trực tuyến

- Ứng dụng: https://nhom7-rentora.vercel.app
- Kiểm tra trạng thái API: https://rentora-api-do7y.onrender.com/api/health

Thông tin đăng nhập nằm ở mục [Tài khoản demo](#tài-khoản-demo). API đặt trên gói miễn phí của Render, gói này tạm dừng dịch vụ khi không có truy cập, nên lần mở đầu tiên có thể mất khoảng một phút.

Render cũng chặn các cổng SMTP ở gói miễn phí. Trên bản trực tuyến, email nhắc nợ vì vậy chỉ xem trước được nội dung. Khi chạy trên máy cá nhân, email được gửi tới hộp thư thử nghiệm Ethereal.

## Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Client | React 19, TypeScript, Vite, React Router (route lồng nhau, lazy load), Redux Toolkit, Tailwind CSS v4, Recharts |
| Server | Node.js, Express 5, TypeScript, Mongoose, Zod, JWT, bcrypt, Multer, PDFKit, Nodemailer |
| Cơ sở dữ liệu | MongoDB Atlas (replica set, dùng transaction khi tạo và kết thúc hợp đồng) |
| Triển khai | Vercel cho client, Render cho API |

## Cài đặt và chạy nhanh

Cách này dùng MongoDB chạy trong bộ nhớ và tự nạp dữ liệu mẫu khi khởi động, không cần cài đặt hay cấu hình cơ sở dữ liệu. Yêu cầu Node.js 22.12 trở lên.

```bash
cd server
npm install
npm run dev:mem
```

Trong terminal thứ hai:

```bash
cd client
npm install
npm run dev
```

Ứng dụng chạy tại http://localhost:5173. Dữ liệu không được giữ lại sau khi tắt server.

## Chạy với MongoDB Atlas

1. Tạo cluster miễn phí trên MongoDB Atlas, thêm một database user, cho phép IP truy cập (khi thử có thể dùng `0.0.0.0/0`), rồi lấy chuỗi kết nối dạng `mongodb+srv://...`.
2. Tạo file `server/.env` từ `server/.env.example` và điền:
   - `MONGODB_URI`: chuỗi kết nối Atlas, có kèm tên database, ví dụ `.../rentora?retryWrites=true&w=majority`.
   - `JWT_SECRET`: một chuỗi ngẫu nhiên đủ dài, có thể tạo bằng `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
   - Các biến `SMTP_*`: có thể bỏ trống. Khi đó email nhắc nợ được gửi qua hộp thư thử nghiệm Ethereal và API trả về đường dẫn để xem email.
3. Nạp dữ liệu mẫu (lệnh này **xóa sạch** dữ liệu cũ trong database):

   ```bash
   cd server
   npm install
   npm run seed
   ```

4. Chạy API và client:

   ```bash
   npm run dev
   ```

   ```bash
   cd client
   npm install
   npm run dev
   ```

## Tài khoản demo

Tất cả tài khoản dùng mật khẩu `123456`. Trang đăng nhập có nút đăng nhập nhanh cho hai tài khoản đầu tiên.

| Vai trò | Email | Ghi chú |
|---|---|---|
| Chủ trọ | chutro@rentora.vn | Trần Văn Hùng, 4 dãy trọ, 47 phòng |
| Người thuê | nguoithue@rentora.vn | Nguyễn Thu Hà, phòng P201 Nhà trọ Xuân Thủy 165 (Cầu Giấy) |
| Chủ trọ thứ hai | chutro2@rentora.vn | Lê Thị Hoa, dùng để kiểm tra việc chặn truy cập chéo giữa hai chủ trọ |

## Dữ liệu mẫu

Script `server/scripts/seed-data.ts` tạo dữ liệu với quy mô như sau:

| Loại dữ liệu | Số lượng |
|---|---|
| Nhà cho thuê | 68, phân bố ở 12 khu vực, mỗi khu vực 5 hoặc 6 nhà |
| Phòng | 766, gồm 648 đang thuê, 109 trống, 9 đang sửa |
| Loại hình và giá thuê mỗi tháng | Nhà trọ 2–3,5 triệu; chung cư mini 3,5–5,5 triệu; căn hộ dịch vụ 6–10 triệu đồng |
| Hình thức tính điện | 9 dãy theo giá bậc thang, các dãy còn lại theo giá cố định |
| Công nợ của chủ trọ thứ nhất | 14 hóa đơn quá hạn tại 11 phòng |

Tài khoản `chutro@rentora.vn` quản lý 4 dãy: Nhà trọ Xuân Thủy 165, Nhà trọ Chùa Láng 46, Căn hộ mini Tạ Quang Bửu và Nhà trọ Định Công 99. Trong đó Nhà trọ Chùa Láng 46 tính điện theo bậc thang. Tài khoản `chutro2@rentora.vn` quản lý 2 dãy. 62 nhà còn lại thuộc 10 tài khoản từ `chunha01@example.com` đến `chunha10@example.com`.

Chỉ số điện nước và hóa đơn được tạo cho 10 kỳ, kết thúc ở thời điểm hai tháng trước ngày nạp dữ liệu. Kỳ của tháng liền trước được để trống có chủ đích, để có thể thử ngay quy trình nhập chỉ số và phát hành hóa đơn. Danh sách nhà, phòng và giá giống nhau ở mọi lần nạp; số hóa đơn thay đổi theo ngày chạy script.

## Kiểm thử

Unit test cho phần tính tiền, gồm công thức của đề và giá điện bậc thang tại ranh giới các bậc:

```bash
cd server
npm test
```

Kiểm thử API cần một database mới. Khởi động server bằng `npm run dev:mem`, sau đó chạy trong terminal khác:

```bash
cd server
npm run test:api
```

Bộ kiểm thử gồm 73 ca, chia theo các nhóm xác thực, phân quyền, nghiệp vụ, bảo mật và đồng thời. Nhóm đồng thời gửi nhiều request cùng lúc để kiểm tra rằng chỉ một request thành công khi tạo hợp đồng, thu tiền và phát hành hóa đơn.

Các ca kiểm thử có ghi dữ liệu, nên cần khởi động lại `dev:mem` trước mỗi lần chạy. Kết quả chi tiết nằm trong `docs/TEST_REPORT.md`.

## Triển khai

Hướng dẫn từng bước nằm trong `docs/DEPLOYMENT.md`.

- **API trên Render.** File `render.yaml` khai báo sẵn dịch vụ. Khi tạo Blueprint từ repo, cần điền `MONGODB_URI` và `CLIENT_URL`; `JWT_SECRET` do Render tự sinh. Ảnh người dùng tải lên bị xóa khi dịch vụ khởi động lại, vì gói miễn phí không có ổ đĩa lưu trữ lâu dài.
- **Client trên Vercel.** Thư mục gốc là `client`, biến môi trường `VITE_API_URL` là địa chỉ API, không kèm `/api`. File `client/vercel.json` chuyển mọi đường dẫn về `index.html` để React Router xử lý.

## Cấu trúc thư mục

```
client/
  src/
    components/   ui (nút, ô nhập, modal, biển số phòng, đồng hồ công tơ...), layout, rooms, owner, shared
    context/      AuthContext (đăng nhập), ThemeContext (sáng, tối)
    hooks/        8 custom hook
    lib/          gọi API, kiểu dữ liệu, định dạng số và ngày
    pages/        public, auth, owner, tenant, shared
    store/        Redux Toolkit: readingsSlice, invoicesSlice
    router.tsx
server/
  src/
    config/  controllers/  middleware/  models/  routes/  services/  utils/  validators/
  scripts/        seed, chạy bằng MongoDB trong bộ nhớ, kiểm thử API
  seed/images/    ảnh phòng mẫu
  assets/fonts/   font Be Vietnam Pro cho PDF
render.yaml
```

## Đối chiếu yêu cầu của đề

| Yêu cầu | Chỗ thực hiện |
|---|---|
| Ít nhất 15 component, 2 custom hook | 46 component trong `client/src/components`, 8 hook trong `client/src/hooks` (`useFetch`, `useDebounce`, `useUnsavedChanges`...) |
| Nested routes và Outlet | `router.tsx`: `/quan-ly` và `/toi` bọc trong `AppShell` có `Outlet` |
| Dynamic route và useParams | `/phong/:id`, `/quan-ly/hop-dong/:id`, `/quan-ly/hoa-don/:id`... |
| NavLink active | Thanh bên `AppShell`, header trang công khai |
| useNavigate sau khi lưu | tạo hợp đồng xong chuyển sang trang chi tiết hợp đồng; xóa dãy, phòng, hóa đơn xong quay về danh sách |
| Route bảo vệ bằng Navigate, trang 404 | `ProtectedRoute` kiểm tra đăng nhập và vai trò; `NotFoundPage` cho cả trang công khai và trong ứng dụng |
| Context cho đăng nhập và theme | `AuthContext`, `ThemeContext` |
| Redux Toolkit | bảng nhập điện nước và danh sách hóa đơn (`store/`) |
| REST đúng mã trạng thái | 200, 201, 400, 401, 403, 404, 409, 413, 429 |
| Middleware lỗi tập trung, validate ở server | `middleware/error.ts`, schema Zod trong `validators/schemas.ts` |
| Ít nhất 4 collection | 8: users, properties, rooms, contracts, meterreadings, invoices, maintenancerequests, leads |
| $regex, $in, $gte, phân trang ở server, aggregation | tìm phòng (`listingController`), danh sách hóa đơn và hợp đồng dùng `$facet`; doanh thu và phòng nợ trong `statsController` |
| JWT có hạn, bcrypt, 2 vai trò, secret trong .env | `middleware/auth.ts` (`requireAuth`, `requireRole`), `JWT_EXPIRES_IN` |
| Hóa đơn tính ở server | `services/billing.ts` |
| Từ chối chỉ số mới nhỏ hơn cũ, lỗi tại dòng | `readingController.saveBulk` trả lỗi theo từng phòng, client tô đỏ đúng ô sai |
| Mỗi phòng một hóa đơn mỗi tháng | unique index `(room, period)`, phát hành trong transaction; có test gửi 3 request cùng lúc |
| Chặn hợp đồng trùng phòng, trạng thái phòng tự đổi | partial unique index và transaction trong `contractController` |
| Người thuê xem hóa đơn phòng khác nhận 403 | `invoiceController.loadInvoiceFor` |
| Nâng cao | xuất PDF hóa đơn, điện bậc thang EVN, email nhắc nợ, biểu đồ doanh thu 12 tháng có bảng số thay thế |

Bảng đối chiếu đầy đủ kèm minh chứng: `docs/REQUIREMENTS_MATRIX.md`.

## Tài liệu

| File | Nội dung |
|---|---|
| `docs/ARCHITECTURE.md` | Kiến trúc, luồng đăng nhập, luồng tính hóa đơn, sơ đồ route, Context và Redux, custom hook |
| `docs/DATABASE_DESIGN.md` | 8 collection, quan hệ, index, chống tranh chấp, aggregation |
| `docs/API_DOCUMENTATION.md` | Mọi endpoint, mã lỗi, ma trận phân quyền |
| `docs/TEST_REPORT.md` | Kết quả kiểm thử, lỗi đã sửa, hạn chế |
| `docs/DECISIONS.md` | Các quyết định thiết kế và lý do |
| `docs/DEPLOYMENT.md` | Triển khai Atlas, Render, Vercel |
| `docs/TEAM_ASSIGNMENT.md` | Phân công công việc của các thành viên |
| `docs/DEMO_SCRIPT.md` | Kịch bản video |
| `docs/DEFENSE_GUIDE.md` | 56 câu hỏi bảo vệ kèm trả lời và file code |
| `docs/BaoCao_Nhom7_LTW.pdf` | Báo cáo nộp (14 trang nội dung), nguồn ở `docs/REPORT.md` |
| `docs/diagrams/` | Sơ đồ kiến trúc và sơ đồ route dùng trong báo cáo |
| `docs/screenshots/` | Ảnh chụp màn hình dùng trong báo cáo |

## Nhóm 7

| Họ tên | MSSV |
|---|---|
| Nguyễn Đức Khoa | B25DCTV036 |
| Đỗ Tôn A | B25DCTV001 |
| Phạm Duy Thịnh | B25DCTV072 |
| Kiều Trung Thành | B25DCTV068 |
