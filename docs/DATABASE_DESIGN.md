# Thiết kế cơ sở dữ liệu

MongoDB, 8 collection, model Mongoose nằm trong `server/src/models`.

```mermaid
erDiagram
  USERS ||--o{ PROPERTIES : "sở hữu"
  PROPERTIES ||--o{ ROOMS : "gồm"
  ROOMS ||--o{ CONTRACTS : "được thuê qua"
  USERS ||--o{ CONTRACTS : "là người thuê"
  CONTRACTS ||--o{ METERREADINGS : "ghi chỉ số"
  METERREADINGS ||--|| INVOICES : "sinh ra"
  CONTRACTS ||--o{ INVOICES : "tính tiền"
  ROOMS ||--o{ MAINTENANCEREQUESTS : "báo hỏng"
  USERS ||--o{ MAINTENANCEREQUESTS : "gửi"
  ROOMS ||--o{ LEADS : "khách hỏi"
```

## Các collection

### users

| Trường | Kiểu | Ràng buộc |
|---|---|---|
| name | String | bắt buộc, tối đa 80 ký tự |
| email | String | bắt buộc, **unique**, viết thường |
| phone | String | bắt buộc, **unique** |
| passwordHash | String | bcrypt, `select: false` nên không bao giờ được trả ra API |
| role | String | `owner` hoặc `tenant` |
| avatar, idNumber, hometown | String | tùy chọn |
| createdBy | ObjectId → users | chủ trọ tạo hộ tài khoản người thuê |

### properties (dãy trọ)

| Trường | Kiểu | Ràng buộc |
|---|---|---|
| owner | ObjectId → users | bắt buộc, có index |
| name, address | String | bắt buộc |
| district | String | khu vực; bắt buộc, một trong 12 quận của Hà Nội theo cách chia trước sáp nhập 2025 (`HANOI_DISTRICTS` trong `models/hanoi.ts`) |
| nearSchools | mảng nhúng `{ name, distance }` | tối đa 3 phần tử; `name` thuộc danh sách trường trong `models/hanoi.ts`, `distance` tính bằng mét, 50–20.000 |
| electricMode | String | `flat` (giá cố định) hoặc `tiered` (bậc thang EVN) |
| electricPrice, waterPrice, serviceFee | Number | ≥ 0, đơn vị đồng |
| paymentDay | Number | 1–28, ngày hạn đóng tiền của tháng sau |
| coverImage, description, bankInfo | String | |

### rooms

| Trường | Kiểu | Ràng buộc |
|---|---|---|
| property | ObjectId → properties | bắt buộc |
| owner | ObjectId → users | lặp lại từ dãy để kiểm tra quyền nhanh, không phải `$lookup` |
| code | String | viết hoa, **unique trong cùng dãy** |
| floor, price, area, maxPeople | Number | có min, max |
| status | String | `vacant`, `occupied`, `maintenance` |
| images, amenities | [String] | |

### contracts

| Trường | Kiểu | Ràng buộc |
|---|---|---|
| code | String | unique, dạng `HD202612-001` |
| room, property, owner, tenant | ObjectId | bắt buộc |
| startDate, endDate | Date | `endDate` sau `startDate` (Zod) |
| rent, deposit | Number | giá thuê được chốt khi ký, đổi giá phòng sau đó không ảnh hưởng |
| occupants | Number | 1–10, không vượt `maxPeople` của phòng |
| startElectric, startWater | Number | chỉ số lúc bàn giao, làm số cũ cho tháng đầu |
| status | String | `active` hoặc `ended` |
| endedAt, note | | |

### meterreadings

| Trường | Kiểu | Ràng buộc |
|---|---|---|
| room, property, owner, contract | ObjectId | |
| period | String | `YYYY-MM`, có regex kiểm tra |
| electricOld/New, waterOld/New | Number | mới ≥ cũ (kiểm tra ở controller, báo lỗi theo dòng) |

### invoices

| Trường | Kiểu | Ghi chú |
|---|---|---|
| code | String | unique |
| room, property, owner, tenant, contract, reading | ObjectId | |
| period | String | `YYYY-MM` |
| electric, water | `{ old, new, used }` | embedded |
| lines | mảng `{ kind, label, quantity, unit, unitPrice, amount, tiers? }` | **ảnh chụp giá lúc phát hành** |
| total | Number | do server tính |
| dueDate | Date | ngày đóng tiền của dãy trọ, nhưng không sớm hơn 5 ngày sau ngày phát hành |
| status | String | `unpaid` hoặc `paid` |
| paidAt, paymentMethod, remindedAt, reminderCount | | |

### maintenancerequests

| Trường | Kiểu | Ghi chú |
|---|---|---|
| room, property, owner, tenant | ObjectId | |
| title, description, category | String | category: điện, nước, đồ dùng, internet, khác |
| images | [String] | |
| status | String | `new` → `in_progress` → `done` |
| history | mảng `{ status, note, by, at }` | embedded, dùng vẽ dòng thời gian |

### leads (khách liên hệ)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| room, property, owner | ObjectId | |
| name, phone, message, visitDate | | |
| status | String | `new`, `contacted`, `closed` |

## Khi nào nhúng, khi nào tham chiếu

**Tham chiếu (ObjectId)** cho các thực thể có vòng đời riêng và được truy vấn độc lập: dãy, phòng, hợp đồng, hóa đơn. Ví dụ phòng tồn tại trước và sau mọi hợp đồng, một người thuê có thể ký nhiều hợp đồng qua các năm.

**Nhúng** cho dữ liệu chỉ có nghĩa bên trong tài liệu cha và luôn được đọc cùng nó:

- `invoice.lines` và `invoice.electric/water`: hóa đơn phải giữ nguyên số tiền đã phát hành. Nếu chỉ lưu tham chiếu tới giá điện của dãy, chủ trọ tăng giá tháng sau sẽ làm hóa đơn cũ đổi theo. Vì vậy mỗi dòng lưu luôn số lượng, đơn giá và thành tiền tại thời điểm phát hành.
- `request.history`: mỗi lần chuyển trạng thái thêm một phần tử, không bao giờ truy vấn riêng.

**Lặp `owner` ở phòng, hợp đồng, hóa đơn, chỉ số, yêu cầu, liên hệ.** Gần như mọi truy vấn của chủ trọ đều lọc theo `owner`. Lặp trường này cho phép lọc thẳng bằng index thay vì `$lookup` qua dãy trọ, và kiểm tra quyền chỉ cần so một trường.

## Index

| Collection | Index | Mục đích |
|---|---|---|
| users | `email` unique, `phone` unique | chặn trùng tài khoản |
| rooms | `{ property, code }` unique | không có hai phòng P101 trong một dãy |
| rooms | `{ status, price }` | trang tìm phòng lọc phòng trống theo giá |
| contracts | `{ room }` unique, **partial** `status: 'active'` | mỗi phòng chỉ một hợp đồng hiệu lực; hợp đồng đã kết thúc không bị tính |
| contracts | `{ tenant }` unique, partial `status: 'active'` | một người thuê không thể đang thuê hai phòng |
| contracts | `{ owner, status, endDate }` | danh sách và hợp đồng sắp hết hạn |
| meterreadings | `{ room, period }` unique | một bộ chỉ số mỗi phòng mỗi tháng |
| invoices | `{ room, period }` unique | **mỗi phòng một hóa đơn mỗi tháng** |
| invoices | `{ owner, period }`, `status` | danh sách, doanh thu, công nợ |
| *nhiều collection* | `owner`, `tenant` | lọc theo người dùng |

## Chống tranh chấp khi có nhiều request cùng lúc

Kiểm tra kiểu "đọc trước, thấy chưa có thì ghi" không an toàn: hai request cùng đọc thấy phòng trống rồi cùng ghi. Ứng dụng dựa vào database để chặn:

| Tình huống | Cách chặn | Test |
|---|---|---|
| Hai hợp đồng cùng lúc vào một phòng | partial unique index `one_active_contract_per_room`; request thua nhận lỗi 11000, middleware đổi thành 409 | `api-test.mjs`, nhóm "Đồng thời" |
| Một người thuê ký hai phòng cùng lúc | partial unique index `one_active_contract_per_tenant` | như trên |
| Tạo hợp đồng và đổi trạng thái phòng | transaction: nếu tạo hợp đồng lỗi thì phòng không bị đổi | |
| Phát hành hóa đơn hai lần cùng lúc | unique `{ room, period }` và `insertMany` trong transaction: hoặc phát hành đủ cả kỳ, hoặc không phát hành dòng nào | thử 3 request cùng lúc: 1 thành công, 2 nhận 409 |
| Bấm thu tiền nhiều lần | `findOneAndUpdate({ _id, status: 'unpaid' }, ...)`: điều kiện và cập nhật trong một thao tác nguyên tử | thử 5 request cùng lúc: đúng 1 thành công |
| Chuyển trạng thái sửa chữa | `findOneAndUpdate({ _id, status: <hiện tại> })` | |
| Rút yêu cầu khi chủ trọ vừa nhận | `deleteOne({ _id, status: 'new' })` | |

Transaction cần MongoDB chạy dạng replica set. MongoDB Atlas có sẵn. Khi chạy thử bằng `npm run dev:mem`, script tạo một replica set trong bộ nhớ. MongoDB cài đơn lẻ trên máy (standalone) sẽ báo lỗi khi tạo hợp đồng.

## Aggregation pipeline đang dùng

| Ở đâu | Pipeline | Kết quả |
|---|---|---|
| `statsController.revenue` | `$match` hóa đơn 12 tháng → `$unwind` các khoản → `$group` theo `period`, dùng `$cond` tách tiền đã phát hành, đã thu, tiền phòng, điện, nước, dịch vụ → điền tháng trống bằng 0 | biểu đồ doanh thu 12 tháng |
| `statsController.debtors` | `$match` chưa thu → `$group` theo phòng (`$sum` tiền, đếm số tháng nợ, `$min` hạn sớm nhất, `$push` các kỳ nợ) → `$lookup` phòng, người thuê | danh sách phòng nợ |
| `statsController.overview` | `$group` phòng theo trạng thái, hóa đơn theo trạng thái | số liệu dashboard |
| `invoiceController.listInvoices` | `$match` → `$lookup` phòng, người thuê, dãy → `$facet` { items có `$skip/$limit`, total, summary `$group` } | danh sách hóa đơn phân trang ở server, kèm tổng đã thu và còn nợ |
| `listingController` | `$match` (`$gte/$lte` giá, diện tích; `$all` tiện ích; `$regex` từ khóa) → `$lookup` dãy → `$facet` | trang tìm phòng |
| `requestController.listRequests` | `$group` theo trạng thái | số trên mỗi cột kanban |

## Vòng đời và quy tắc xóa

- Xóa dãy trọ: bị chặn khi còn hợp đồng hiệu lực; xóa được thì xóa luôn các phòng của dãy.
- Xóa phòng: chỉ khi phòng chưa từng có hợp đồng, để không làm mất lịch sử hóa đơn.
- Kết thúc hợp đồng: không xóa, chỉ đổi `status` sang `ended`. Hóa đơn cũ vẫn còn để người thuê xem và chủ trọ theo dõi nợ.
- Hóa đơn: chỉ hủy được khi chưa thu. Hủy xong có thể sửa chỉ số và phát hành lại.
- Chỉ số điện nước: khóa lại khi kỳ đó đã có hóa đơn.
