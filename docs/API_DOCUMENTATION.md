# Tài liệu API

Gốc: `http://localhost:5000/api` khi chạy máy, hoặc `<địa chỉ Render>/api` khi đã deploy.

Mọi request cần đăng nhập gửi header `Authorization: Bearer <token>`. Token lấy từ `POST /auth/login` hoặc `POST /auth/register`, hết hạn sau `JWT_EXPIRES_IN` (mặc định 1 ngày). Payload chỉ có `sub` (id người dùng) và `role`. Mỗi request, server đọc lại người dùng từ database, vì vậy tài khoản bị xóa sẽ mất quyền ngay dù token còn hạn.

## Định dạng phản hồi

Thành công trả thẳng dữ liệu. Danh sách có phân trang luôn có dạng:

```json
{ "items": [...], "pagination": { "page": 1, "limit": 10, "total": 37, "totalPages": 4 } }
```

Lỗi luôn có `message`, lỗi kiểm tra dữ liệu có thêm `errors`:

```json
{ "message": "Có 2 dòng chưa hợp lệ, chưa lưu dòng nào",
  "errors": { "65f0...a1": { "electricNew": "Nhỏ hơn số cũ (6175)" } } }
```

Lỗi 500 chỉ trả câu "Lỗi máy chủ, vui lòng thử lại sau". Chi tiết lỗi chỉ ghi vào log của server, không gửi về client.

| Mã | Khi nào |
|---|---|
| 200 | Đọc, sửa, xóa thành công |
| 201 | Tạo mới thành công |
| 400 | Dữ liệu sai (Zod), ObjectId sai, JSON hỏng, chỉ số mới nhỏ hơn cũ, file ảnh sai định dạng |
| 401 | Thiếu token, token sai chữ ký, token hết hạn, sai mật khẩu |
| 403 | Sai vai trò, hoặc tài nguyên không thuộc về mình |
| 404 | Không tìm thấy tài nguyên hoặc đường dẫn API |
| 409 | Xung đột nghiệp vụ: trùng email, phòng đã có hợp đồng, hóa đơn kỳ đã phát hành, thu tiền hai lần, đổi trạng thái sai thứ tự |
| 413 | Ảnh tải lên quá 3 MB |
| 429 | Gửi quá nhiều lần (đăng nhập, đăng ký, gửi liên hệ) |
| 500 | Lỗi không lường trước |

## Phân trang và tìm kiếm

`page` nhỏ hơn 1 hoặc không phải số thì về 1. `limit` bị chặn theo từng API (ví dụ tối đa 30 cho `/listings`, 100 cho `/invoices`). Từ khóa tìm kiếm được escape trước khi đưa vào `$regex`, nên gõ `(.*+[` không làm hỏng truy vấn.

## Danh sách endpoint

Cột "Ai gọi được": **K** khách (không token), **C** chủ trọ, **T** người thuê. "Chỉ của mình" nghĩa là server so `owner` hoặc `tenant` của tài nguyên với người đang gọi và trả 403 nếu không khớp.

### Xác thực `/auth`

| Method | URL | Ai gọi được | Mô tả | Lỗi chính |
|---|---|---|---|---|
| POST | /auth/register | K | Đăng ký, `role` chỉ nhận `owner` hoặc `tenant` | 400, 409 email/SĐT trùng, 429 |
| POST | /auth/login | K | Đăng nhập, trả `{ token, user }` | 400, 401, 429 |
| GET | /auth/me | C, T | Thông tin tài khoản hiện tại | 401 |
| PATCH | /auth/me | C, T | Sửa tên, SĐT, quê quán, ảnh. Gửi kèm `role` sẽ bị bỏ qua | 400, 409 |
| PATCH | /auth/me/password | C, T | Đổi mật khẩu, cần mật khẩu cũ | 400, 401 |

### Phòng công khai `/listings`

| Method | URL | Ai | Mô tả |
|---|---|---|---|
| GET | /listings | K | Phòng trống. Query: `q` (tên dãy, địa chỉ, khu vực, tên trường; `$regex`, và khớp tên ngắn hoặc viết tắt của trường như `neu`, `ptit`), `school` (tên đầy đủ của trường, nhiều trường cách nhau dấu phẩy), `district`, `minPrice`/`maxPrice`, `minArea`/`maxArea` (`$gte`/`$lte`), `amenities` (`$all`), `sort` (`price_asc`, `price_desc`, `area_asc`, `area_desc`, `newest`), `page`, `limit` |
| GET | /listings/stats | K | Giá thấp nhất, cao nhất, số phòng trống theo khu vực và theo trường gần (aggregation `$unwind`, `$group`), danh sách dãy trọ cho ô chọn mặt tiền ở trang chủ |
| GET | /listings/facade/:id | K | Mặt tiền một dãy trọ: tên, địa chỉ, các phòng theo tầng và trạng thái, không kèm thông tin chủ trọ |
| GET | /listings/:id | K | Chi tiết phòng trống và vài phòng tương tự |

### Liên hệ của khách `/leads`

| Method | URL | Ai | Mô tả | Lỗi |
|---|---|---|---|---|
| POST | /leads | K | Khách để lại tên, SĐT, lời nhắn, ngày muốn xem | 400, 404, 409 đã gửi cho phòng này trong ngày, 429 |
| GET | /leads | C | Liên hệ gửi tới dãy của mình | |
| PATCH | /leads/:id | C, chỉ của mình | Đổi trạng thái: `new` (mới), `contacted` (đã gọi), `closed` (đã chốt) | 403, 404 |
| DELETE | /leads/:id | C, chỉ của mình | Xóa | 403, 404 |

### Dãy trọ `/properties` (chỉ chủ trọ)

| Method | URL | Mô tả | Lỗi |
|---|---|---|---|
| GET | /properties | Dãy của mình kèm số phòng theo trạng thái (`$lookup`) | |
| POST | /properties | Tạo dãy: giá điện (cố định hoặc bậc thang), giá nước, phí dịch vụ, ngày đóng tiền | 400 |
| GET | /properties/:id | Chi tiết dãy và sơ đồ phòng | 403, 404 |
| PUT | /properties/:id | Sửa | 400, 403 |
| DELETE | /properties/:id | Xóa, chỉ khi không còn hợp đồng hiệu lực | 403, 409 |

### Phòng `/rooms` (chỉ chủ trọ)

| Method | URL | Mô tả | Lỗi |
|---|---|---|---|
| GET | /rooms | Query `status` (`$in`), `property`, `q`, `page`, `limit` | |
| POST | /rooms | Tạo phòng; mã phòng không trùng trong cùng dãy | 400, 409 |
| GET | /rooms/:id | Chi tiết, người đang ở, lịch sử thuê | 403, 404 |
| PUT | /rooms/:id | Sửa giá, diện tích, tiện ích, ảnh | 400, 403, 409 trùng mã phòng |
| PATCH | /rooms/:id/status | Chỉ chuyển giữa Trống và Đang sửa; Đang thuê do hợp đồng quyết định | 409 |
| DELETE | /rooms/:id | Chỉ khi phòng chưa từng có hợp đồng | 409 |

### Người thuê `/tenants` (chỉ chủ trọ)

| Method | URL | Mô tả |
|---|---|---|
| GET | /tenants | Người thuê từng ký hợp đồng với mình hoặc do mình tạo. Query `q` (tên, SĐT, email), `living` (`yes` đang ở, `no` chưa có phòng), `page`, `limit` (tối đa 100). Trả kèm `summary` gồm tổng số người và số người đang ở |
| GET | /tenants/lookup?keyword= | Tìm người thuê đã có tài khoản theo email hoặc SĐT chính xác |
| POST | /tenants | Tạo tài khoản người thuê (mật khẩu mặc định 123456). Trùng email hoặc SĐT thì trả 409 |

### Hợp đồng `/contracts`

| Method | URL | Ai | Mô tả | Lỗi |
|---|---|---|---|---|
| GET | /contracts | C, T | Chủ trọ thấy hợp đồng của mình, người thuê chỉ thấy hợp đồng của chính họ. Lọc `status`, `q`, phân trang `$facet` | |
| GET | /contracts/me | T | Hợp đồng hiệu lực của mình | |
| GET | /contracts/:id | C, T chỉ của mình | Chi tiết | 403, 404 |
| POST | /contracts | C | Tạo hợp đồng. Trong một transaction: tạo hợp đồng và chuyển phòng sang Đang thuê | 400, 403, 409 phòng đã có hợp đồng hoặc người thuê đang thuê phòng khác |
| PUT | /contracts/:id | C | Gia hạn, sửa cọc, số người, ghi chú | 400, 409 đã kết thúc |
| PATCH | /contracts/:id/end | C | Kết thúc, phòng về Trống (transaction). Còn hóa đơn nợ thì trả 409 kèm `errors.unpaid`, gửi `force: true` để vẫn kết thúc | 409 |

### Chỉ số điện nước `/readings` (chỉ chủ trọ)

| Method | URL | Mô tả | Lỗi |
|---|---|---|---|
| GET | /readings?period=YYYY-MM | Bảng nhập: mỗi phòng đang thuê một dòng, số cũ lấy từ kỳ trước hoặc từ lúc bàn giao | 400 |
| POST | /readings/bulk | Lưu cả bảng. Có dòng sai thì không lưu dòng nào và trả `errors` theo id phòng | 400 kèm lỗi từng dòng |

### Hóa đơn `/invoices`

| Method | URL | Ai | Mô tả | Lỗi |
|---|---|---|---|---|
| GET | /invoices | C, T | Chủ trọ thấy hóa đơn của mình, người thuê chỉ thấy hóa đơn của chính họ. Query `status`, `period`, `property`, `contract`, `q`, `sort`, `order`. Trả kèm `summary` tổng đã thu và còn nợ (`$group`) | |
| POST | /invoices/generate | C | Phát hành hóa đơn của một kỳ cho mọi phòng đã có chỉ số. Server tự tính tiền, chụp lại giá tại thời điểm phát hành | 400 chưa có chỉ số, 409 đã phát hành |
| GET | /invoices/:id | C, T chỉ của mình | Chi tiết từng khoản, bậc thang điện | **403 nếu người thuê mở hóa đơn phòng khác** |
| GET | /invoices/:id/pdf | C, T chỉ của mình | File PDF | 403 |
| PATCH | /invoices/:id/pay | C | Ghi nhận đã thu (`cash` hoặc `transfer`) | 409 đã thu |
| PATCH | /invoices/:id/unpay | C | Hoàn tác đã thu | 409 |
| POST | /invoices/:id/reminders | C | Gửi email nhắc nợ | 409 đã thu |
| POST | /invoices/reminders | C | Nhắc mọi hóa đơn quá hạn | |
| DELETE | /invoices/:id | C | Hủy hóa đơn chưa thu để sửa chỉ số và phát hành lại | 409 đã thu |

### Yêu cầu sửa chữa `/requests`

| Method | URL | Ai | Mô tả | Lỗi |
|---|---|---|---|---|
| GET | /requests | C, T | Theo vai trò; trả kèm `counts` theo trạng thái | |
| GET | /requests/:id | C, T chỉ của mình | Chi tiết và lịch sử | 403, 404 |
| POST | /requests | T | Gửi yêu cầu kèm ảnh (server nhận tối đa 6, giao diện cho chọn 4); phải đang có hợp đồng hiệu lực | 400, 403 chưa có hợp đồng |
| PATCH | /requests/:id/status | C chỉ của mình | Chỉ đi theo thứ tự Mới → Đang xử lý → Xong | 409 nhảy bước |
| DELETE | /requests/:id | T chỉ của mình | Rút yêu cầu khi còn ở trạng thái Mới | 409 |

### Thống kê `/stats` (chỉ chủ trọ, đều là aggregation)

| Method | URL | Mô tả |
|---|---|---|
| GET | /stats/overview | Số phòng theo trạng thái, doanh thu tháng, công nợ, hợp đồng sắp hết hạn |
| GET | /stats/revenue | Doanh thu 12 tháng (`$group` theo `period`), tháng không có hóa đơn vẫn có điểm 0 |
| GET | /stats/debtors | Phòng còn nợ: gộp hóa đơn chưa thu theo phòng, `$lookup` sang phòng và người thuê |
| GET | /stats/occupancy | Tỷ lệ lấp đầy theo dãy |

### Tải ảnh `/uploads`

| Method | URL | Ai | Mô tả | Lỗi |
|---|---|---|---|---|
| POST | /uploads | C, T | `multipart/form-data`, trường `images`, tối đa 6 ảnh, mỗi ảnh 3 MB, chỉ JPG/PNG/WebP. Server đọc magic bytes chứ không chỉ tin đuôi file | 400, 413 ảnh quá 3 MB |

### Khác

| Method | URL | Mô tả |
|---|---|---|
| GET | /health | Kiểm tra sống, dùng cho Render |

## Ma trận phân quyền

| Tài nguyên | Khách | Người thuê | Chủ trọ |
|---|---|---|---|
| Phòng trống, thống kê công khai | Xem | Xem | Xem |
| Gửi liên hệ | Có | Có | Có |
| Liên hệ nhận được | | | Của dãy mình |
| Dãy trọ, phòng, người thuê | | | CRUD của mình |
| Hợp đồng | | Xem hợp đồng của mình | CRUD của mình |
| Chỉ số điện nước | | | Nhập cho phòng của mình |
| Hóa đơn | | Xem, tải PDF hóa đơn của mình | Phát hành, thu, nhắc, hủy hóa đơn của mình |
| Yêu cầu sửa chữa | | Gửi, xem, rút yêu cầu của mình | Xem, chuyển trạng thái yêu cầu ở dãy mình |
| Thống kê | | | Của mình |

Kiểm tra quyền làm ở ba lớp: `requireAuth` (có token hợp lệ), `requireRole` (đúng vai trò) trong `server/src/middleware/auth.ts`, rồi so chủ sở hữu trong từng controller (`sameId` ở `controllers/ownership.ts`). Route guard ở client chỉ để điều hướng cho tiện, quyết định cuối cùng nằm ở server.
