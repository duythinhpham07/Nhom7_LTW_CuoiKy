# Phần của Kiều Trung Thành: dashboard, sửa chữa, upload ảnh, phía người thuê

Bạn phụ trách màn hình tổng quan của chủ trọ (các con số và biểu đồ đều tính bằng aggregation), luồng báo hỏng và sửa chữa, tải ảnh lên, và toàn bộ giao diện của người thuê. Trong video bạn quay phần người thuê và phần phân quyền cuối cùng.

## 1. File phụ trách

| Phía | File | Làm gì |
|---|---|---|
| Server | `server/src/controllers/statsController.ts` | Tổng quan, doanh thu 12 tháng, phòng nợ, tỷ lệ lấp đầy theo dãy |
| | `server/src/controllers/requestController.ts` | Gửi, xem, chuyển trạng thái, rút yêu cầu sửa chữa |
| | `server/src/models/MaintenanceRequest.ts` | Yêu cầu sửa chữa và lịch sử từng bước |
| | `server/src/middleware/upload.ts` | Nhận file bằng multer, giới hạn loại, dung lượng, số lượng |
| | `server/src/controllers/uploadController.ts` | Đọc byte đầu file để chắc đó là ảnh thật |
| Client | `client/src/pages/owner/DashboardPage.tsx` | Trang tổng quan |
| | `client/src/components/owner/RevenueChart.tsx` | Biểu đồ doanh thu, có bảng số thay thế |
| | `client/src/pages/owner/RequestsPage.tsx` | Bảng kanban sửa chữa của chủ trọ |
| | `client/src/components/shared/RequestTimeline.tsx` | Dòng thời gian các bước của một yêu cầu |
| | `client/src/components/ui/ImageUploader.tsx` | Ô chọn ảnh, xem trước, kiểm tra trước khi gửi |
| | `client/src/pages/tenant/` | Phòng của tôi, hóa đơn của tôi, yêu cầu sửa chữa |

Trong `docs/DEFENSE_GUIDE.md`, nắm chắc các câu 6–8, 25–27, 34–35, 44 và 54–55.

## 2. Chạy thử trước khi đọc

1. Đăng nhập `chutro@rentora.vn`. Trên Tổng quan: số tiền còn phải thu, danh sách phòng nợ, tỷ lệ phòng đang thuê theo từng dãy, tiến độ thu tiền tháng trước. Rê chuột lên biểu đồ doanh thu, bấm "Bảng số" để xem dạng bảng.
2. Mở cửa sổ ẩn danh, đăng nhập `nguoithue@rentora.vn`. Xem Phòng của tôi, biểu đồ điện nước 6 tháng, danh sách hóa đơn.
3. Người thuê: Sửa chữa → gửi yêu cầu kèm 1–2 ảnh. Thử chọn một file PDF: bị từ chối ngay ở trình duyệt.
4. Quay lại cửa sổ chủ trọ, mục Sửa chữa: thấy yêu cầu mới ở cột Mới. Bấm "Nhận xử lý", rồi "Báo đã sửa xong".
5. Người thuê tải lại trang: thấy trạng thái mới và dòng thời gian. Thử rút một yêu cầu đã được nhận: bị từ chối.

## 3. Các luồng chức năng

### Luồng 1: Trang tổng quan

1. `DashboardPage.tsx` dòng 39–42: bốn `useFetch` gọi bốn API cùng lúc: `/stats/overview`, `/stats/revenue`, `/stats/debtors`, `/stats/occupancy`.
2. `statsController.ts` dòng 10 `overview`: dùng `Promise.all` chạy 6 truy vấn song song (dòng 15). Đếm phòng theo trạng thái bằng `$group` (dòng 16). Tính tổng tiền chưa thu, số hóa đơn quá hạn, số tiền phát hành và đã thu của tháng trước bằng một aggregation có `$cond` (dòng 18–31). Đếm hợp đồng hiệu lực, yêu cầu chưa xong, khách chưa gọi lại. Lấy các hợp đồng hết hạn trong 30 ngày tới (dòng 37–46).
3. Dòng 50–67: gộp thành một object trả về. Tỷ lệ lấp đầy tính ở server (`occupancyRate`).
4. `debtors` (dòng 114): gom hóa đơn chưa thu theo phòng (`$group` theo `room`), nối sang phòng, người thuê, dãy trọ, rồi tính số ngày quá hạn bằng `$dateDiff`.
5. `occupancyByProperty` (dòng 144): gom phòng theo dãy, đếm số phòng đang thuê, tính tỷ lệ.

### Luồng 2: Doanh thu 12 tháng

1. `statsController.ts` dòng 70 `revenue`, pipeline ở dòng 76–94:
   - `$match`: hóa đơn của chủ trọ này trong 12 kỳ gần nhất.
   - `$unwind: '$lines'`: tách mỗi hóa đơn thành nhiều dòng, mỗi dòng một khoản (phòng, điện, nước, dịch vụ).
   - `$group` theo `period`: cộng tổng phát hành, phần đã thu (chỉ cộng khi hóa đơn `paid`), và từng loại khoản bằng `$cond`.
   - `$sort` theo kỳ.
2. Dòng 96–110: tháng nào không có hóa đơn thì aggregation không trả dòng nào. Code tự điền đủ 12 tháng, tháng thiếu thì bằng 0, để biểu đồ không bị hụt cột.
3. `RevenueChart.tsx`: vẽ cột chồng bằng thư viện Recharts (`BarChart`, `Bar`, dòng 91), khung gợi ý khi rê chuột là component tự viết `ChartTooltip` (dòng 15). Nút chuyển "Biểu đồ" và "Bảng số" (dòng 73–74). Bảng số giúp người dùng trình đọc màn hình đọc được dữ liệu.

### Luồng 3: Yêu cầu sửa chữa

1. Người thuê gửi: `pages/tenant/MyRequestsPage.tsx` dòng 66 gọi `POST /requests`.
2. `requestController.ts` dòng 53 `createRequest`: người thuê phải đang có hợp đồng hiệu lực (dòng 55–56). Phòng, dãy, chủ trọ lấy từ hợp đồng chứ không lấy từ client, nên người thuê không gửi yêu cầu vào phòng của người khác được. Lịch sử bắt đầu bằng bước "Người thuê gửi yêu cầu" (dòng 64).
3. Chủ trọ chuyển bước: `RequestsPage.tsx` dòng 45 gọi `PATCH /requests/:id/status`.
4. `requestController.ts` dòng 69 `updateRequestStatus`: bảng `NEXT` (dòng 9) quy định chỉ được đi Mới → Đang xử lý → Xong, không nhảy cóc, không đi lùi (dòng 77–83).
5. Dòng 84–89: cập nhật bằng `findOneAndUpdate` có điều kiện `status: current`, và `$push` thêm một bước vào `history` trong cùng lệnh. Hai người cùng bấm thì người sau nhận 409.
6. Người thuê rút yêu cầu: `deleteRequest` (dòng 98) chỉ xóa khi còn ở bước Mới, bằng `deleteOne({ _id, status: 'new' })` (dòng 103). Chủ trọ đã nhận thì 409.
7. Xem một yêu cầu: `getRequest` (dòng 40) chỉ cho chủ trọ của dãy hoặc chính người thuê đó xem (dòng 48–49).

### Luồng 4: Tải ảnh lên

1. Trình duyệt, `ImageUploader.tsx` dòng 35–60: chặn trước file không phải JPG, PNG, WEBP và file trên 3 MB, cắt bớt nếu chọn quá 6 ảnh. Hiện ảnh xem trước bằng `URL.createObjectURL` trong lúc chờ tải.
2. `lib/api.ts` dòng 106 `uploadImages`: gửi `FormData` tới `POST /api/uploads`.
3. Server, `routes/uploadRoutes.ts` dòng 8: phải đăng nhập, multer nhận tối đa 6 file tên `images`.
4. `middleware/upload.ts`: `fileFilter` chỉ nhận ba loại ảnh (dòng 25–31). Mỗi file tối đa 3 MB (dòng 24). Tên file do server sinh từ thời gian và chuỗi ngẫu nhiên (dòng 18), không dùng tên gốc của người dùng, nên không ghi đè được file khác hay chèn đường dẫn lạ.
5. `uploadController.ts`: đuôi file và `mimetype` đều do người gửi tự khai, giả được. Nên server đọc 12 byte đầu của file và so với chữ ký thật của JPG, PNG, WEBP (dòng 5–24). Không khớp thì xóa hết các file vừa nhận và trả 400.
6. Lỗi quá dung lượng do `middleware/error.ts` đổi thành 413, quá số lượng thành 400.

### Luồng 5: Phía người thuê

1. `pages/tenant/TenantLayout.tsx`: khung chung của các trang người thuê. Trong `router.tsx` dòng 85, cả nhóm `/toi` được bọc trong `<ProtectedRoute role="tenant">`.
2. `MyRoomPage.tsx` dòng 78–80: gọi `/contracts/me` (hợp đồng của mình), `/invoices` (6 hóa đơn gần nhất) và `/requests`. Server tự lọc theo người đăng nhập, người thuê không bao giờ nhận dữ liệu của phòng khác.
3. `MyInvoicesPage.tsx`: danh sách hóa đơn của mình. Bấm vào thì mở `pages/shared/InvoiceDetailPage.tsx`, trang dùng chung với chủ trọ nhưng ẩn các nút thu tiền, nhắc nợ.
4. Người thuê gọi thẳng hóa đơn của phòng khác (`GET /invoices/<id>`) thì server trả 403. Đây là phần bạn demo bằng Postman cuối video.

## 4. Đoạn code nên giải thích kỹ

**Pipeline doanh thu** (`statsController.ts`):

```ts
const rows = await Invoice.aggregate([
  { $match: { owner: _id, period: { $gte: start, $lte: end } } },
  { $unwind: '$lines' },
  {
    $group: {
      _id: '$period',
      billed: { $sum: '$lines.amount' },
      collected: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$lines.amount', 0] } },
      electric: { $sum: { $cond: [{ $eq: ['$lines.kind', 'electric'] }, '$lines.amount', 0] } },
      // rent, water, service tương tự
    },
  },
  { $sort: { _id: 1 } },
]);
```

`$cond` giống câu `if` trong một phép cộng: khoản nào đúng loại thì cộng số tiền, không thì cộng 0. Nhờ vậy một lần duyệt tính được tất cả các cột.

**Kiểm tra ảnh thật bằng magic bytes** (`uploadController.ts`):

```ts
const SIGNATURES = [
  { mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47] },
  { mime: 'image/webp', bytes: [0x52, 0x49, 0x46, 0x46] },
];
```

Mỗi định dạng ảnh bắt đầu bằng vài byte cố định. Một file chữ đổi đuôi thành `.jpg` không có các byte này nên bị từ chối. Có test: file `virus.jpg` chứa chữ thường trả 400.

## 5. Câu thầy có thể hỏi

- **Aggregation khác `find` thế nào?** `find` chỉ lọc và trả bản ghi. Aggregation là chuỗi bước xử lý: lọc, tách mảng, gom nhóm, tính tổng, nối bảng. Tính doanh thu theo tháng bằng `find` thì phải tải hết hóa đơn về rồi cộng bằng JavaScript, chậm và tốn băng thông.
- **`$unwind` để làm gì?** Mỗi hóa đơn có mảng `lines`. `$unwind` biến một hóa đơn 4 khoản thành 4 bản ghi, để `$group` cộng được theo từng loại khoản.
- **Sao dùng `Promise.all` ở overview?** Sáu truy vấn không phụ thuộc nhau. Chạy song song thì tổng thời gian bằng truy vấn chậm nhất, thay vì cộng dồn cả sáu.
- **Chuyển trạng thái sửa chữa có đè nhau được không?** Không. Điều kiện `status: current` nằm trong cùng lệnh cập nhật, request đến sau không khớp và nhận 409.
- **Kiểm tra ảnh ở client rồi sao còn kiểm ở server?** Kiểm ở client chỉ để báo lỗi nhanh. Người dùng gọi thẳng API bằng Postman thì bỏ qua được client, nên server phải tự kiểm tra lại.
- **Ảnh lưu ở đâu? Deploy lên Render có mất không?** Thư mục `server/uploads`. Ổ đĩa của Render không giữ file qua các lần khởi động lại, nên ảnh người dùng tải lên sẽ mất. Ảnh mẫu thì server tự chép lại mỗi lần khởi động. Hướng sửa là lưu ảnh lên dịch vụ lưu trữ như Cloudinary hoặc S3. Đây là hạn chế đã ghi trong báo cáo.
- **Biểu đồ vẽ bằng gì?** Thư viện Recharts, mỗi loại khoản thu là một `Bar` xếp chồng (`stackId`). Màu lấy từ biến CSS nên tự đổi theo chế độ sáng tối. Có thêm chế độ bảng số cho người không xem được biểu đồ.

## 6. Việc nên tự làm và commit

Mỗi việc một commit. Làm xong chạy `npm run test:api` trên database mới.

1. **Test rút yêu cầu sửa chữa.** Trong `server/scripts/api-test.mjs`, nhóm "Yêu cầu sửa chữa": người thuê gửi một yêu cầu mới rồi rút ngay (`DELETE /requests/:id`) thì 200. Gửi thêm một yêu cầu, chủ trọ chuyển sang `in_progress`, người thuê rút thì 409.
2. **Test giới hạn số ảnh.** Nhóm "Bảo mật", cạnh các test tải ảnh: tạo `FormData` có 7 ảnh PNG (dùng biến `PNG` có sẵn, `form.append('images', ...)` bảy lần), gửi `POST /uploads`. Mong đợi 400. Hàm `upload` có sẵn chỉ gửi một file, nên viết thêm vài dòng theo mẫu của nó.
3. **Test thống kê khớp nhau.** Gọi `/stats/overview` và `/stats/occupancy` với token chủ trọ. Tổng số phòng của các dãy trong `occupancy` phải bằng `rooms.total` của `overview`.
4. **Hiện yêu cầu sửa chữa bị bỏ quên.** Server, `statsController.ts` hàm `overview`: thêm một truy vấn đếm yêu cầu còn ở bước Mới đã quá 3 ngày (`status: 'new'`, `createdAt` nhỏ hơn hiện tại trừ 3 ngày), trả thêm trường `staleRequests`. Client: thêm trường đó vào kiểu `Overview` trong `client/src/lib/types.ts`, rồi thêm một dòng `TodoRow` "Yêu cầu chờ quá 3 ngày" trong `DashboardPage.tsx` (cạnh các dòng ở khoảng dòng 224). Có thể kiểm tra bằng cách sửa tạm `createdAt` của một yêu cầu trong dữ liệu mẫu.
