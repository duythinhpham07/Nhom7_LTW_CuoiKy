# Phân công Nhóm 7

Mỗi người nhận một mảng trọn vẹn từ giao diện tới API và database, để tự trình bày trong video và trả lời được khi thầy hỏi vào phần của mình. Nhóm giữ nguyên phân công này.

| Thành viên | MSSV | Mảng phụ trách | File chính cần đọc hiểu |
|---|---|---|---|
| Nguyễn Đức Khoa | B25DCTV036 | Xác thực, phân quyền, trang khách tìm phòng và gửi liên hệ | `server/src/middleware/auth.ts`, `controllers/authController.ts`, `controllers/listingController.ts`, `controllers/leadController.ts`; `client/src/context/AuthContext.tsx`, `components/layout/ProtectedRoute.tsx`, `hooks/useFormFields.ts`, `components/rooms/`, `pages/public/`, `pages/auth/` |
| Đỗ Tôn A | B25DCTV001 | Dãy trọ, phòng, người thuê, hợp đồng (transaction, chặn trùng) | `controllers/propertyController.ts`, `roomController.ts`, `tenantController.ts`, `contractController.ts`, `models/Contract.ts`; `client/src/pages/owner/Properties*`, `Room*`, `Contract*`, `TenantsPage.tsx`, `components/contracts/` |
| Phạm Duy Thịnh | B25DCTV072 | Điện nước, hóa đơn, điện bậc thang, PDF, email nhắc nợ, Redux | `controllers/readingController.ts`, `invoiceController.ts`, `services/billing.ts`, `services/pdf.ts`, `services/mail.ts`; `client/src/store/`, `pages/owner/ReadingsPage.tsx`, `components/readings/`, `InvoicesPage.tsx`, `pages/shared/InvoiceDetailPage.tsx`, `lib/reminders.ts` |
| Kiều Trung Thành | B25DCTV068 | Dashboard và thống kê (aggregation), yêu cầu sửa chữa, upload ảnh, phía người thuê | `controllers/statsController.ts`, `requestController.ts`, `uploadController.ts`, `middleware/upload.ts`; `client/src/pages/owner/DashboardPage.tsx`, `RequestsPage.tsx`, `pages/tenant/`, `components/owner/RevenueChart.tsx` |

Phần chung (thiết kế giao diện, component dùng chung trong `client/src/components/ui`, middleware lỗi, dữ liệu mẫu, tài liệu) cả nhóm cùng đọc.

## Chuẩn bị bảo vệ

Mỗi người đọc phần của mình trong `docs/DEFENSE_GUIDE.md`, mở đúng file được nhắc tới, và tự chạy thử chức năng của mình ít nhất một lần:

| Thành viên | Câu nên nắm chắc trong DEFENSE_GUIDE |
|---|---|
| Khoa | 15–22, 37–45, 56 |
| Tôn A | 1–5, 28–33, 36, 48–49, 53 |
| Thịnh | 9–14, 23–24, 46–47, 50–52 |
| Thành | 6–8, 25–27, 34–35, 44, 54–55 |

## Đóng góp

Nhóm thống nhất chia đều, mỗi người 25% (Bảng 9 trong báo cáo). Ai làm phần nào (code, báo cáo, slide, quay và dựng video) thì tự commit hoặc ghi nhận phần đó bằng tài khoản GitHub của mình.
