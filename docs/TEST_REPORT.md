# Báo cáo kiểm thử

Lần chạy gần nhất: 21/12/2026, Windows 11, Node.js 26, MongoDB trong bộ nhớ (replica set một node) do `npm run dev:mem` tạo và nạp dữ liệu mẫu.

## Tổng hợp

| Hạng mục | Lệnh | Kết quả |
|---|---|---|
| Unit test tính tiền và tiện ích | `cd server && npm test` | 20/20 đạt |
| Kiểm thử API tích hợp | `cd server && npm run dev:mem` rồi ở terminal khác `npm run test:api` | 98/98 đạt |
| Kiểu TypeScript client | `cd client && npx tsc -b` | không lỗi |
| Kiểu TypeScript server | `cd server && npm run typecheck` | không lỗi |
| Lint client | `cd client && npm run lint` (oxlint) | 0 lỗi, 44 cảnh báo (xem mục Hạn chế) |
| Build production | `npm run build` ở cả hai thư mục | thành công |
| Kiểm thử giao diện thủ công | Trình duyệt Chromium qua Playwright | xem bảng cuối |

`test:api` ghi thêm dữ liệu (hợp đồng, hóa đơn, người thuê thử), nên phải chạy trên database vừa seed. Chạy lần hai trên cùng database sẽ có 3 test báo lỗi vì kỳ hóa đơn đã phát hành từ lần trước. Tắt `dev:mem` rồi bật lại là có database mới.

## Kiểm thử API (`server/scripts/api-test.mjs`)

| Nhóm | Trường hợp | Mong đợi |
|---|---|---|
| Xác thực | Sai mật khẩu | 401 |
| | Thiếu email | 400 |
| | Không gửi token | 401 |
| | Người thuê gọi API của chủ trọ | 403 |
| | Payload JWT chỉ có `sub, role, iat, exp` | không chứa email, mật khẩu |
| | Đăng ký trùng email | 409 |
| | Đăng ký sai số điện thoại | 400 |
| | Đổi mật khẩu khi nhập sai mật khẩu hiện tại | 400 |
| | Đổi mật khẩu rồi đăng nhập bằng mật khẩu mới | 200 |
| Khách xem phòng | Lọc theo khoảng giá | mọi kết quả nằm trong khoảng |
| | Lọc diện tích từ 18 đến 20 m² | mọi kết quả nằm trong khoảng |
| | Sắp xếp theo diện tích tăng dần | đúng thứ tự |
| | Tìm theo tên dãy (`$regex`) | đúng dãy |
| | Thống kê công khai | 200 |
| | Gửi liên hệ, gửi trùng trong ngày, gửi cho phòng đang thuê | 201, 409, 404 |
| Hợp đồng | Tạo hợp đồng vào phòng đang thuê | 409 |
| | Chủ trọ A xem phòng của chủ trọ B | 403 |
| Chỉ số điện nước | Chỉ số mới nhỏ hơn cũ | 400 |
| | Lỗi gắn đúng id phòng và đúng ô (điện hay nước) | có |
| | Lưu bảng hợp lệ | 200 |
| | Sửa chỉ số khi kỳ đã có hóa đơn | 400 |
| Hóa đơn | Phát hành | 201 |
| | Phát hành lần hai cùng kỳ | 409 |
| | Người thuê chỉ thấy hóa đơn của mình | có |
| | **Người thuê gọi thẳng hóa đơn phòng khác** | **403** |
| | Người thuê tải PDF phòng khác | 403 |
| | Tải PDF của mình | 200, `application/pdf` |
| | Tổng tiền bằng tổng các khoản | có |
| | Thu tiền, thu lần hai | 200, 409 |
| Thống kê | Doanh thu đủ 12 tháng, danh sách phòng nợ | có |
| Sửa chữa | Người thuê gửi | 201 |
| | Nhảy từ Mới sang Xong | 409 |
| | Mới sang Đang xử lý | 200 |
| | Chủ trọ khác đổi trạng thái | 403 |
| Bảo mật | Token bị sửa chữ ký | 401 |
| | Token hết hạn | 401, câu báo "hết hạn" |
| | Đăng ký với `role: "admin"` | 400 |
| | Gửi `{ "$ne": null }` vào ô email (NoSQL injection) | 400 |
| | Gửi kèm `role` khi sửa hồ sơ | quyền không đổi |
| | `limit=100000` | bị chặn còn 30 |
| | `page=-5` | về trang 1 |
| | Ký tự regex `(.*+[` trong ô tìm | 200, không lỗi |
| | Tải ảnh PNG thật | 201 |
| | File chữ đổi đuôi `.jpg` | 400 (sai magic bytes) |
| | File PDF | 400 |
| | Ảnh hơn 3 MB | 413 |
| | API công khai không chứa email, mật khẩu, người thuê | có |
| | API công khai chỉ trả phòng trống | có |
| Đồng thời | 2 request tạo hợp đồng cùng lúc vào 1 phòng | đúng 1 thành công, 1 nhận 409 |
| | 1 người thuê ký 2 phòng cùng lúc | đúng 1 thành công |
| | Sau đó chỉ 2 trong 3 phòng chuyển sang Đang thuê | có |
| | 5 request thu tiền cùng lúc 1 hóa đơn | đúng 1 thành công |
| | 3 request phát hành hóa đơn cùng lúc | 1 thành công, 2 nhận 409 |
| | Phòng chỉ còn đúng 1 hóa đơn trong kỳ | có |
| Khác | Đường dẫn API không tồn tại | 404 |
| | ObjectId sai định dạng | 400 |
| Người thuê | Lọc theo tình trạng đang ở, chưa có phòng | đúng nhóm, tổng hai nhóm bằng toàn bộ danh sách |
| | Tìm kiếm kết hợp phân trang | hai trang không trùng người, tổng tính trên mọi trang |
| | Người thuê có hợp đồng với chủ trọ khác | không hiện hợp đồng của chủ trọ khác |
| | Danh sách trả về | không chứa mật khẩu băm |

## Unit test (`server/tests/billing.test.ts`)

Ví dụ trong đề (3.000.000 + 65 kWh × 3.500 + 5 m³ × 25.000 + 150.000 = 3.502.500đ); công thức với giá cố định; tổng bằng tổng các khoản; không có phí dịch vụ thì không sinh dòng; tiêu thụ bằng 0; từ chối chỉ số mới nhỏ hơn cũ; điện bậc thang tại ranh giới các bậc của biểu 6 bậc và biểu 5 bậc, chọn đúng biểu theo kỳ, và với 120, 450 kWh; mọi khoản tiền là số nguyên; phòng 5 người được nhân đôi định mức; hạn đóng tiền, kể cả kỳ tháng 12 sang năm sau; phân trang chặn giá trị bất thường; `escapeRegex`.

## Kiểm thử giao diện thủ công

Thực hiện bằng Chromium (Playwright), chụp màn hình từng bước. Không có bộ E2E tự động chạy lại được.

| Luồng | Kích thước màn hình | Kết quả |
|---|---|---|
| Khách lọc phòng, xem chi tiết, gửi liên hệ | 1440, 375 | đạt |
| Đăng nhập chủ trọ, dashboard sáng và tối | 1440 | đạt |
| Nhập điện nước: gõ số nhỏ hơn số cũ thì ô đỏ ngay tại dòng, Enter chuyển sang ô kế | 1440 | đạt |
| Phát hành hóa đơn, thu tiền, hoàn tác, số hóa đơn chưa thu trên thanh bên giảm đi 1 | 1440 | đạt |
| Wizard tạo hợp đồng 3 bước, lưu xong chuyển sang trang chi tiết, phòng thành Đang thuê | 1440 | đạt |
| Kanban sửa chữa, chuyển Mới → Đang xử lý → Xong | 1440 | đạt |
| Người thuê: phòng của tôi, hóa đơn, tải PDF, báo hỏng kèm ảnh | 1440, 375 (tối) | đạt |
| Người thuê gõ thẳng `/quan-ly` | 1440 | chuyển sang trang Không có quyền |
| Chưa đăng nhập mở `/toi/hoa-don` | 1440 | về trang đăng nhập, đăng nhập xong quay lại đúng trang |
| Quét tràn ngang 27 trang (công khai, chủ trọ, người thuê, kể cả trang chi tiết), cả chế độ sáng và tối | 360, 390, 768, 1024, 1440 | 270 lượt kiểm tra, không trang nào tràn, không lỗi JavaScript |

## Lỗi phát hiện khi kiểm thử và đã sửa

| Lỗi | Phát hiện bằng | Cách sửa |
|---|---|---|
| Bấm "Đã thu" 5 lần cùng lúc thì 4 lần thành công | test đồng thời | `findOneAndUpdate` có điều kiện `status: 'unpaid'` |
| Một người thuê ký được 2 phòng nếu 2 request đến cùng lúc | test đồng thời | partial unique index trên `tenant` khi `status: 'active'` |
| Phát hành hóa đơn đồng thời có thể phát hành dở dang một phần kỳ | đọc code khi viết test | `insertMany` trong transaction, lỗi trùng trả 409 |
| Chuyển trạng thái sửa chữa và rút yêu cầu có thể đè nhau | đọc code | cập nhật, xóa có điều kiện trạng thái |
| Hợp đồng đã quá hạn từ tháng 4 vẫn hiện "sắp hết hạn" | xem dashboard | sửa dữ liệu mẫu và truy vấn thống kê |
| Nhãn "Mật khẩu" không gắn với ô nhập | kiểm tra khả năng truy cập | component `PasswordInput` |
| Class Tailwind truyền từ ngoài không ghi đè được class mặc định | xem giao diện | dùng `tailwind-merge` có khai báo token riêng |
| Hạn đóng tiền lệch 7 giờ khi server chạy giờ UTC | đọc code | đặt `TZ=Asia/Ho_Chi_Minh` trong `render.yaml` |
| Ảnh mẫu mất khi deploy lên Render | đọc cấu hình | server tự chép ảnh mẫu khi khởi động |
| Hook `useInView` không được dùng | rà soát | xóa |
| Bảng Phòng, Điện nước bị tràn cả trang ở 360–390px; bảng Hóa đơn bị cắt cột ở 768–1024px | quét tràn ngang | chữ `sr-only` trong bảng thoát khỏi khung cuộn vì khung thiếu `relative`; bảng Hóa đơn nằm trong khung `overflow-hidden` → đổi sang khung cuộn |
| Upload quá cỡ trả 400 thay vì 413 | đối chiếu yêu cầu | trả 413 |

## Hạn chế còn lại

- Chưa có bộ E2E tự động (Playwright test) và unit test phía client. Các luồng giao diện mới chỉ được kiểm tra thủ công.
- `test:api` cần database vừa seed, chưa tự dọn dữ liệu sau khi chạy.
- 44 cảnh báo lint, đều thuộc 4 loại: export thêm hàm cạnh component (chỉ ảnh hưởng hot reload khi phát triển), gọi `Date.now()` trong lúc render để tính "còn bao nhiêu ngày", đọc ref trong lúc render, gọi `setState` trong effect. Không loại nào gây lỗi khi chạy.
- Chưa kiểm thử hiệu năng có số đo.
