# Rentora

Ứng dụng tìm và quản lý phòng trọ ở 12 quận nội thành Hà Nội. Người đi thuê tìm phòng theo khu vực, tên đường hoặc trường gần đó; chủ trọ quản lý phòng, hợp đồng, điện nước và hóa đơn. Đây là bài tập lớn cuối kỳ môn Lập trình Web, Đề 4: Quản lý nhà trọ.

Ứng dụng có ba vai:

- **Khách** xem các phòng đang trống, tìm theo khu vực, tên đường, tên nhà trọ hoặc tên trường (gõ cả viết tắt như NEU, PTIT), lọc theo khu vực, trường gần, giá, diện tích, tiện ích, ước tính tiền điện nước hằng tháng và để lại số điện thoại cho chủ trọ.
- **Chủ trọ** quản lý dãy trọ và phòng, tạo và kết thúc hợp đồng, nhập chỉ số điện nước theo tháng, phát hành hóa đơn, ghi nhận đã thu, gửi email nhắc nợ, xử lý yêu cầu sửa chữa, theo dõi doanh thu 12 tháng.
- **Người thuê** xem phòng và hợp đồng của mình, xem hóa đơn chi tiết từng khoản và tải PDF, gửi yêu cầu sửa chữa kèm ảnh rồi theo dõi qua ba bước Mới, Đang xử lý, Xong.

## Bản chạy trực tuyến

- Ứng dụng: https://nhom7-rentora.vercel.app
- Kiểm tra API: https://rentora-api-do7y.onrender.com/api/health

Đăng nhập bằng các tài khoản ở mục [Tài khoản demo](#tài-khoản-demo). API dùng gói miễn phí của Render nên ngủ khi không có ai truy cập. Lần mở đầu tiên có thể phải chờ khoảng một phút.

Trên bản này, email nhắc nợ chỉ xem trước được nội dung vì Render chặn cổng gửi mail ở gói miễn phí. Chạy trên máy thì email được gửi vào hộp thư thử nghiệm.

## Công nghệ

| Phần | Dùng |
|---|---|
| Client | React 19, TypeScript, Vite, React Router (route lồng nhau, lazy load), Redux Toolkit, Tailwind CSS v4, Recharts |
| Server | Node.js, Express 5, TypeScript, Mongoose, Zod, JWT, bcrypt, Multer, PDFKit, Nodemailer |
| Cơ sở dữ liệu | MongoDB Atlas (replica set, dùng transaction khi tạo và kết thúc hợp đồng) |
| Triển khai | Vercel cho client, Render cho API |

## Chạy thử nhanh, không cần MongoDB

Cách này dùng MongoDB chạy trong bộ nhớ, tự nạp dữ liệu mẫu mỗi lần khởi động. Hợp để chấm bài hoặc quay video.

Cần Node.js 22.12 trở lên.

```bash
cd server
npm install
npm run dev:mem
```

Mở terminal thứ hai:

```bash
cd client
npm install
npm run dev
```

Vào http://localhost:5173. Dữ liệu mất khi tắt server.

## Chạy với MongoDB Atlas

1. Tạo cluster miễn phí trên MongoDB Atlas, thêm một database user, cho phép IP truy cập (khi thử có thể dùng `0.0.0.0/0`), rồi lấy chuỗi kết nối dạng `mongodb+srv://...`.
2. Tạo file `server/.env` từ `server/.env.example` và điền:
   - `MONGODB_URI`: chuỗi kết nối Atlas, nhớ thêm tên database, ví dụ `.../rentora?retryWrites=true&w=majority`.
   - `JWT_SECRET`: một chuỗi ngẫu nhiên dài. Có thể tạo bằng `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
   - Các biến `SMTP_*` có thể bỏ trống. Khi đó email nhắc nợ được gửi qua hộp thư thử nghiệm Ethereal và API trả về đường link để xem email.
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

Mật khẩu của mọi tài khoản là `123456`. Trang đăng nhập có sẵn nút vào nhanh cho hai tài khoản đầu.

| Vai | Email | Ghi chú |
|---|---|---|
| Chủ trọ | chutro@rentora.vn | Trần Văn Hùng, 4 dãy trọ, 47 phòng |
| Người thuê | nguoithue@rentora.vn | Nguyễn Thu Hà, phòng P201 Nhà trọ Xuân Thủy 165 (Cầu Giấy) |
| Chủ trọ thứ hai | chutro2@rentora.vn | Lê Thị Hoa, dùng để thử chặn truy cập chéo giữa hai chủ trọ |

## Dữ liệu mẫu

Script `server/scripts/seed-data.ts` tạo 68 nhà cho thuê ở đủ 12 khu vực của Hà Nội, mỗi khu vực 5 hoặc 6 nhà, khu nào cũng có phòng trống. Có ba loại nhà, đặt tên theo cách các trang tin cho thuê hay dùng: nhà trọ (ví dụ Nhà trọ Tây Sơn 167), chung cư mini (Chung cư mini Trần Đại Nghĩa) và căn hộ dịch vụ ở các khu trung tâm như Hoàn Kiếm, Ba Đình, Tây Hồ (Căn hộ dịch vụ Xuân Diệu). Giá thuê theo loại nhà và khu vực, luôn nằm trong khung: nhà trọ 2–3,5 triệu, chung cư mini 3,5–5,5 triệu, căn hộ dịch vụ 6–10 triệu. Tổng cộng 766 phòng: 648 đang thuê, 109 trống, 9 đang sửa. Ảnh mẫu cũng chia theo loại, nhà trọ không dùng ảnh bếp lớn hay nhà tắm ốp đá. Nhà gần trường đại học thì ghi trường và khoảng cách, nhà không gần trường nào thì để trống mục này.

Chủ trọ thứ nhất có 4 dãy: Nhà trọ Xuân Thủy 165 (Cầu Giấy), Nhà trọ Chùa Láng 46 (Đống Đa), Căn hộ mini Tạ Quang Bửu (Hai Bà Trưng), Nhà trọ Định Công 99 (Hoàng Mai). Chủ trọ thứ hai có Nhà trọ Văn Quán 25 (Hà Đông) và Nhà trọ Đức Thắng 18 (Bắc Từ Liêm). 62 nhà còn lại chia cho 10 chủ trọ khác (`chunha01@example.com` đến `chunha10@example.com`, cùng mật khẩu). Các phòng đang thuê có chỉ số điện nước và hóa đơn từ 11 tháng trước đến tháng trước tháng trước (10 kỳ). Một số hóa đơn của chủ trọ thứ nhất chưa đóng để có công nợ: 14 hóa đơn quá hạn ở 11 phòng. Ngoài ra có vài hợp đồng đã kết thúc, yêu cầu sửa chữa ở cả ba trạng thái và một số khách để lại liên hệ.

Hóa đơn mẫu dừng ở tháng trước tháng trước. Vì vậy sau khi seed, tháng vừa qua vẫn chưa có hóa đơn, có thể vào **Điện nước** để nhập chỉ số rồi bấm **Phát hành hóa đơn** ngay.

Trong 4 dãy của chủ trọ thứ nhất, chỉ Nhà trọ Chùa Láng 46 tính điện theo bậc thang EVN. Các căn hộ dịch vụ cũng tính bậc thang (tổng cộng 9 dãy), còn lại tính giá cố định.

Số dãy, số phòng, giá và diện tích giống nhau ở mọi lần seed. Phần lịch sử thuê và hóa đơn bám theo tháng hiện tại nên số hóa đơn thay đổi theo ngày chạy seed.

## Kiểm thử

Unit test cho phần tính tiền (công thức của đề, điện bậc thang tại mọi ranh giới bậc):

```bash
cd server
npm test
```

Kiểm thử API: bật `npm run dev:mem` (database mới nguyên), rồi ở terminal khác:

```bash
cd server
npm run test:api
```

Script chạy 73 trường hợp: đăng nhập sai (401), token hết hạn hoặc bị sửa (401), người thuê xem hóa đơn phòng khác (403), chủ trọ xem phòng của chủ trọ khác (403), tạo hợp đồng trùng phòng (409), chỉ số mới nhỏ hơn chỉ số cũ (400, báo lỗi theo từng dòng), phát hành hóa đơn hai lần trong một tháng (409), sai thứ tự trạng thái sửa chữa (409), file giả ảnh (400), ảnh quá cỡ (413), tải PDF. Nhóm "Đồng thời" gửi nhiều request cùng lúc để chắc chỉ một request thành công khi tạo hợp đồng, thu tiền, phát hành hóa đơn.

Test API ghi thêm dữ liệu, nên muốn chạy lại thì tắt `dev:mem` và bật lại. Kết quả chi tiết ở `docs/TEST_REPORT.md`.

## Triển khai

Hướng dẫn từng bước ở `docs/DEPLOYMENT.md`. Tóm tắt:

**API trên Render.** File `render.yaml` ở thư mục gốc khai báo sẵn dịch vụ. Tạo Blueprint từ repo, sau đó điền `MONGODB_URI` và `CLIENT_URL` (địa chỉ Vercel của client). `JWT_SECRET` được Render tự sinh. Ảnh mẫu được server tự chép vào thư mục `uploads` khi khởi động. Ảnh do người dùng tải lên sẽ mất mỗi lần Render khởi động lại vì gói miễn phí không có ổ đĩa lâu dài.

**Client trên Vercel.** Chọn thư mục gốc là `client`, đặt biến môi trường `VITE_API_URL` bằng địa chỉ API trên Render (không có `/api` ở cuối). File `client/vercel.json` chuyển mọi đường dẫn về `index.html` để React Router xử lý.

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
| NavLink active | thanh bên `AppShell`, header trang công khai |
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

Bảng đầy đủ kèm minh chứng: `docs/REQUIREMENTS_MATRIX.md`.

## Tài liệu

| File | Nội dung |
|---|---|
| `docs/ARCHITECTURE.md` | Kiến trúc, luồng đăng nhập, luồng tính hóa đơn, sơ đồ route, Context và Redux, custom hook |
| `docs/DATABASE_DESIGN.md` | 8 collection, quan hệ, index, chống tranh chấp, aggregation |
| `docs/API_DOCUMENTATION.md` | Mọi endpoint, mã lỗi, ma trận phân quyền |
| `docs/TEST_REPORT.md` | Kết quả kiểm thử, lỗi đã sửa, hạn chế |
| `docs/DECISIONS.md` | Các quyết định thiết kế và lý do |
| `docs/DEPLOYMENT.md` | Triển khai Atlas, Render, Vercel |
| `docs/TEAM_ASSIGNMENT.md` | Phân công và phần mỗi người cần nắm khi bảo vệ |
| `docs/DEMO_SCRIPT.md` | Kịch bản video |
| `docs/DEFENSE_GUIDE.md` | 56 câu hỏi bảo vệ kèm trả lời và file code |
| `docs/BaoCao_Nhom7_LTW.pdf` | Báo cáo nộp (14 trang A4), nguồn ở `docs/REPORT.md` |
| `docs/diagrams/` | Sơ đồ kiến trúc và sơ đồ route dùng trong báo cáo |
| `docs/screenshots/` | Ảnh chụp màn hình dùng trong báo cáo |

## Nhóm 7

| Họ tên | MSSV |
|---|---|
| Nguyễn Đức Khoa | B25DCTV036 |
| Đỗ Tôn A | B25DCTV001 |
| Phạm Duy Thịnh | B25DCTV072 |
| Kiều Trung Thành | B25DCTV068 |

Giảng viên: Ngô Văn Nhận.
