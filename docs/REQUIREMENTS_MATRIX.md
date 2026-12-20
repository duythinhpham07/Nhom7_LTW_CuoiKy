# Ma trận đối chiếu yêu cầu

Trạng thái: **Đạt** (có code và đã kiểm chứng), **Đạt, kiểm tra tay** (đã thử trên trình duyệt, chưa có test tự động), **Một phần**, **Chưa**.

Cột "Minh chứng": `API` là test trong `server/scripts/api-test.mjs` (chạy `npm run test:api`), `Unit` là `server/tests/billing.test.ts` (`npm test`), `UI` là kiểm tra trên trình duyệt ghi ở `docs/TEST_REPORT.md`.

## Chín nhóm yêu cầu chung (Mục 2 của đề)

| Mã | Yêu cầu | Chỗ thực hiện | Minh chứng | Trạng thái |
|---|---|---|---|---|
| R1.1 | HTML ngữ nghĩa: header, nav, main, section, footer, form | `client/src/components/layout/AppShell.tsx`, `PublicLayout.tsx` | UI | Đạt |
| R1.2 | Mọi ô nhập có label | `components/ui/Field.tsx` gắn `htmlFor`; `PasswordInput` | UI, kiểm tra bằng `getByLabel` | Đạt |
| R1.3 | Responsive, không tràn ngang | Tailwind, bảng trong khung cuộn riêng, danh sách thẻ trên điện thoại | UI: quét 360, 390, 768, 1024, 1440px trên 27 trang, sáng và tối, không trang nào tràn | Đạt |
| R1.4 | Trạng thái đang tải, trống, lỗi, thành công | `Skeleton`, `EmptyState`, `ErrorState` (có nút thử lại), toast `sonner` | UI | Đạt |
| R1.5 | Dùng được bằng bàn phím, có viền focus | viền `:focus-visible` chung trong `client/src/index.css`; Enter, mũi tên trong bảng điện nước | UI | Đạt, kiểm tra tay |
| R2 | ES6: không `var`, arrow, destructuring, spread, template literal, async/await, map/filter/reduce | toàn bộ `client/src`, `server/src` | `grep "var "` không có kết quả; TypeScript strict | Đạt |
| R3.1 | ≥ 15 component tái sử dụng | 46 file trong `client/src/components` | | Đạt |
| R3.2 | Key ổn định cho danh sách | dùng `_id` | | Đạt |
| R3.3 | Form controlled có validate | `ContractCreatePage`, `PropertyFormModal`, `RoomFormModal`, `MyRequestsPage`, `ContactForm` | UI | Đạt |
| R4.1 | useState, useEffect, useRef, useMemo/useCallback đúng chỗ | `ReadingsPage` (ref ô nhập), `Facade` (useMemo), `AuthContext` (useCallback) | | Đạt |
| R4.2 | ≥ 2 custom hook có ích | 8 hook trong `client/src/hooks`: `useFetch`, `useDebounce`, `useUnsavedChanges`, `useLocalStorage`, `useMediaQuery`, `useOnClickOutside`, `useDocumentTitle`, `useFormFields` | | Đạt |
| R4.3 | Effect có cleanup | `useFetch` (abort), `useDebounce` (clearTimeout), `useMediaQuery`, `useUnsavedChanges`, `useOnClickOutside` (gỡ listener) | | Đạt |
| R5.1 | Route lồng nhau, Outlet | `client/src/router.tsx`: `/quan-ly`, `/toi` với `AppShell` | UI | Đạt |
| R5.2 | Route động, useParams | `phong/:id`, `hop-dong/:id`, `hoa-don/:id`, `day-tro/:id` | UI | Đạt |
| R5.3 | NavLink active | thanh bên `AppShell`, header công khai | UI | Đạt |
| R5.4 | useNavigate sau khi lưu | tạo hợp đồng → trang chi tiết; xóa dãy, phòng, hóa đơn → danh sách | UI | Đạt |
| R5.5 | Bảo vệ route bằng Navigate, phân theo vai trò | `components/layout/ProtectedRoute.tsx` | UI: người thuê mở `/quan-ly` → `/khong-co-quyen`; chưa đăng nhập → đăng nhập rồi quay lại đúng trang | Đạt |
| R5.6 | Trang 404, trang 403 | `NotFoundPage`, `ForbiddenPage` | UI | Đạt |
| R6.1 | Context cho đăng nhập và theme | `context/AuthContext.tsx`, `context/ThemeContext.tsx` | UI | Đạt |
| R6.2 | Redux Toolkit: createSlice, configureStore, useSelector, useDispatch | `store/readingsSlice.ts`, `store/invoicesSlice.ts`, `store/index.ts` | UI | Đạt |
| R7.1 | Router theo tài nguyên, URL danh từ số nhiều, đúng method | `server/src/routes/*` | API | Đạt |
| R7.2 | Mã trạng thái đúng | 200, 201, 400, 401, 403, 404, 409, 413, 429 | API | Đạt |
| R7.3 | Validate ở server | Zod, `validators/schemas.ts` | API: thiếu email, NoSQL injection, role lạ → 400 | Đạt |
| R7.4 | Middleware lỗi tập trung, không lộ stack trace | `middleware/error.ts` | API: lỗi luôn có `message` | Đạt |
| R8.1 | ≥ 4 collection liên kết | 8 collection, `docs/DATABASE_DESIGN.md` | | Đạt |
| R8.2 | CRUD | dãy, phòng, hợp đồng, hóa đơn, yêu cầu, liên hệ | API, UI | Đạt |
| R8.3 | `$regex`, `$in`, `$gte`/`$lte` | `listingController`, `roomController`, `statsController` | API: lọc giá, tìm theo tên | Đạt |
| R8.4 | Phân trang, tìm, lọc ở server | `getPaging`, `$facet` | API: limit bị chặn, page âm về 1 | Đạt |
| R8.5 | Aggregation pipeline | doanh thu 12 tháng, phòng nợ, tổng quan, danh sách hóa đơn | API: đủ 12 tháng, có phòng nợ | Đạt |
| R9.1 | Đăng ký, đăng nhập | `authController` | API | Đạt |
| R9.2 | JWT có hạn | `JWT_EXPIRES_IN`, `middleware/auth.ts` | API: token hết hạn → 401 | Đạt |
| R9.3 | bcrypt | `authController`, `tenantController` | | Đạt |
| R9.4 | 2 vai trò, middleware phân quyền | `requireRole` | API: người thuê gọi API chủ trọ → 403 | Đạt |
| R9.5 | Secret trong .env, có .env.example | `server/.env.example`, `client/.env.example`, `.gitignore` | | Đạt |

## Yêu cầu riêng Đề 4 (Mục 3)

| Mã | Yêu cầu | Chỗ thực hiện | Minh chứng | Trạng thái |
|---|---|---|---|---|
| D4.1 | Khách xem phòng trống, lọc giá, diện tích | `listingController`, `pages/public/HomePage.tsx` | API, UI | Đạt |
| D4.2 | Khách để lại liên hệ | `POST /leads`, `ContactForm`; chủ trọ xem ở `LeadsPage` | UI | Đạt |
| D4.3 | CRUD dãy trọ và phòng | `propertyController`, `roomController` | API, UI | Đạt |
| D4.4 | Phòng 3 trạng thái | `vacant`, `occupied`, `maintenance` | UI | Đạt |
| D4.5 | Quản lý người thuê | `tenantController`, `TenantsPage` | UI | Đạt |
| D4.6 | Tạo, kết thúc hợp đồng; trạng thái phòng tự đổi | `contractController` (transaction) | API, UI | Đạt |
| D4.7 | Chặn hợp đồng trùng phòng | partial unique index | API: tuần tự → 409; đồng thời → 1 thành công, 1 bị 409 | Đạt |
| D4.8 | Nhập điện nước dạng bảng, lỗi tại đúng dòng | `readingController.saveBulk`, `ReadingsPage`, `readingsSlice` | API: lỗi gắn đúng id phòng và đúng ô; UI | Đạt |
| D4.9 | Từ chối chỉ số mới nhỏ hơn cũ | `saveBulk`, `buildInvoiceLines` | API, Unit | Đạt |
| D4.10 | Hóa đơn tính ở server theo công thức | `services/billing.ts` | Unit: ví dụ 3.502.500đ; API: tổng bằng tổng các khoản | Đạt |
| D4.11 | Mỗi phòng 1 hóa đơn mỗi tháng | unique `{ room, period }`, transaction | API: phát hành lần hai → 409; 3 request đồng thời → 1 thành công | Đạt |
| D4.12 | Đánh dấu đã thu | `PATCH /invoices/:id/pay` | API: thu lần hai → 409; 5 request đồng thời → đúng 1 | Đạt |
| D4.13 | Dashboard phòng trống, phòng nợ, doanh thu | `statsController`, `DashboardPage` | API, UI | Đạt |
| D4.14 | Người thuê xem phòng, hợp đồng, hóa đơn từng khoản | `pages/tenant/`, `InvoiceDetailPage` | UI | Đạt |
| D4.15 | Người thuê xem hóa đơn phòng khác nhận 403 | `loadInvoiceFor` | API: xem và tải PDF đều 403 | Đạt |
| D4.16 | Yêu cầu sửa chữa kèm ảnh, Mới → Đang xử lý → Xong | `requestController`, `MyRequestsPage`, `RequestsPage` | API: nhảy bước → 409; UI | Đạt |

## Nâng cao

| Mã | Yêu cầu | Chỗ thực hiện | Minh chứng | Trạng thái |
|---|---|---|---|---|
| A1 | Xuất hóa đơn PDF | `services/pdf.ts`, font Be Vietnam Pro | API: trả `application/pdf`, người khác tải → 403 | Đạt |
| A2 | Giá điện bậc thang | `calcTieredElectric` | Unit: ranh giới các bậc của biểu 6 bậc (tới kỳ 10/2026) và biểu 5 bậc (từ kỳ 11/2026) | Đạt |
| A3 | Email nhắc nợ | `services/mail.ts`, Ethereal khi chưa có SMTP | UI: mở được email thử nghiệm | Đạt |
| A4 | Biểu đồ doanh thu 12 tháng | `RevenueChart`, `statsController.revenue` | API, UI | Đạt |

## Sản phẩm nộp (Mục 5)

| Mục | Trạng thái |
|---|---|
| Repo `<MãNhóm>_LTW_CuoiKy` | Đặt tên `Nhom7_LTW_CuoiKy` |
| README có tài khoản demo và cách seed | Đạt |
| Báo cáo PDF ≤ 20 trang | `docs/BaoCao_Nhom7_LTW.pdf`: 14 trang nội dung, chưa tính bìa, mục lục và tài liệu tham khảo, nguồn `docs/REPORT.md`; bảng phân công ghi 25% mỗi thành viên |
| Video 5–10 phút | Kịch bản `docs/DEMO_SCRIPT.md`, nhóm quay |
| Deploy | Đã chạy tại https://nhom7-rentora.vercel.app, API trên Render, database trên MongoDB Atlas; hướng dẫn `docs/DEPLOYMENT.md` |
