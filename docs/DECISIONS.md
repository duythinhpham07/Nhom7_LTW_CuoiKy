# Các quyết định và giả định

Ghi lại những lựa chọn có thể bị hỏi "sao không làm cách khác", kèm lý do. Tài liệu đề bài chính thức (`DeTai_BTL_CuoiKy_LTW.docx`, Đề 4) là chuẩn cao nhất. Hai bản prompt hướng dẫn nhóm dùng thêm (bản tổng quát và bản "Rentora") được đối chiếu, phần nào có lợi thì làm theo, phần nào không hợp thì ghi lý do ở mục cuối.

## Kỹ thuật

| Quyết định | Lý do |
|---|---|
| TypeScript cả client và server | Bắt lỗi kiểu khi build, các model và response có kiểu chung dễ đọc khi bảo vệ |
| Express 5 | Tự chuyển lỗi của hàm async sang middleware lỗi, controller không cần `try/catch` |
| Zod để validate | Một schema vừa kiểm tra vừa bỏ trường lạ (chống gán quyền qua body), câu báo lỗi tiếng Việt |
| MongoDB Atlas, dùng transaction | Đề cho phép MongoDB tùy chọn nhưng dùng thật để đủ tiêu chí 8. Transaction cần replica set: Atlas có sẵn, môi trường chạy thử dùng `mongodb-memory-server` dạng replica set |
| JWT trong header, token để localStorage | Client và API ở hai tên miền; cookie chéo miền cần `SameSite=None` và chống CSRF. Rủi ro XSS được giảm bằng việc không render HTML thô và hạn token 1 ngày |
| Server đọc lại user mỗi request | Đổi vai trò hay xóa tài khoản có hiệu lực ngay, không đợi token hết hạn |
| Chặn trùng bằng unique index, không chỉ kiểm tra bằng code | Kiểm tra bằng code có khe hở thời gian giữa đọc và ghi; đã có test chứng minh code cũ bị lọt khi gửi request đồng thời |
| Hóa đơn lưu bản chụp giá | Đổi giá điện, giá phòng không làm sai hóa đơn đã phát hành |
| "Quá hạn" không lưu thành trạng thái | Suy ra từ `unpaid` và `dueDate < hôm nay`, nên không bao giờ lệch |
| Tiền là số nguyên đồng | Không có số lẻ; điện bậc thang làm tròn `Math.round` một lần ở tổng |
| Nhập chỉ số kiểu "tất cả hoặc không" | Có dòng sai thì không lưu dòng nào, trả lỗi theo id phòng. Tránh trường hợp lưu được nửa bảng rồi chủ trọ không biết dòng nào đã lưu |
| Số cũ lấy từ server | Kỳ trước, hoặc chỉ số bàn giao nếu là tháng đầu. Client không gửi số cũ nên không sửa được để giảm tiền |
| Đổi người thuê giữa tháng | Hóa đơn của kỳ đi theo hợp đồng mà bộ chỉ số kỳ đó gắn với. Vẫn giữ quy tắc một phòng một hóa đơn mỗi tháng |
| Kết thúc hợp đồng khi còn nợ | Trả 409 để cảnh báo, chủ trọ xác nhận lại thì vẫn kết thúc; hóa đơn nợ được giữ |
| Không xóa cứng hợp đồng và hóa đơn đã thu | Giữ lịch sử giao dịch. Phòng đã có hợp đồng thì không xóa được, chuyển sang Đang sửa |
| Ảnh lưu ổ đĩa server (Multer) | Đơn giản, không cần tài khoản dịch vụ ngoài. Đánh đổi: ảnh người dùng tải lên mất khi Render khởi động lại; ảnh mẫu được chép lại tự động |
| Email nhắc nợ dùng Ethereal khi chưa có SMTP | Không gửi thư ra ngoài thật khi demo, API trả link xem email |
| Server chạy giờ Việt Nam (`TZ=Asia/Ho_Chi_Minh`) | Hạn đóng tiền "23:59 ngày 5" không bị lệch 7 giờ khi Render chạy giờ UTC |
| Code nộp không có comment | Quy ước của nhóm: tên hàm, tên biến tự giải thích; phần giải thích nằm trong `docs/` |

## Giao diện

| Quyết định | Lý do |
|---|---|
| Tên "Rentora", màu xanh biển số phòng | Tên theo prompt Rentora của nhóm. Màu và hình ảnh lấy từ vật quen thuộc của nhà trọ Việt Nam: biển số phòng xanh trên cửa và mặt đồng hồ công tơ. Hai thứ này thành component `RoomPlate` và `Odometer` |
| Màu cố định theo ý nghĩa | Vàng là điện, xanh dương là nước, đỏ là nợ, xanh lá là đã thu; dùng nhất quán ở nhãn, biểu đồ, hóa đơn. Luôn kèm chữ, không chỉ dựa vào màu |
| Chế độ tối có bảng màu riêng | Không đảo màu tự động, nền tối riêng (`night`) cho khối hero |
| URL tiếng Việt không dấu | `/quan-ly/hoa-don`, `/toi/sua-chua`: người dùng đọc được đường dẫn |

## Điểm không làm theo prompt "Rentora" và lý do

Prompt Rentora là bản mô tả chung cho Đề 4, đến sau khi ứng dụng đã hoàn thành và kiểm thử. Làm theo từng chữ nghĩa là viết lại gần hết ứng dụng. Chính prompt đó cũng yêu cầu "không tự ý viết lại toàn bộ dự án" và "không thay đổi kiến trúc đã thống nhất nếu chưa có lý do chính đáng".

| Prompt đề nghị | Đã làm | Lý do |
|---|---|---|
| Màu xanh SaaS `#2563EB` | Giữ bộ màu riêng (xanh biển số phòng) | Nhóm đã duyệt nhận diện này; prompt tự ghi màu "có thể điều chỉnh" |
| `/api/v1`, bọc mọi response trong `{ success, data, meta }` | Giữ `/api`, response trả thẳng dữ liệu, lỗi luôn có `{ message, errors }` | Đổi đồng loạt sẽ chạm mọi controller và trang mà không thêm chức năng nào cho người dùng; định dạng hiện tại đã thống nhất và có tài liệu |
| Trạng thái viết hoa `AVAILABLE`, `ACTIVE`... | Giữ `vacant`, `active`... | Chỉ là cách đặt tên |
| Hợp đồng `DRAFT`, `EXPIRED`; hóa đơn `DRAFT`, `CANCELLED` | Hợp đồng `active`/`ended`; hóa đơn `unpaid`/`paid`, hủy là xóa hóa đơn chưa thu | Ít trạng thái hơn thì ít trường hợp sai hơn. Hóa đơn hủy được phát hành lại sau khi sửa chỉ số |
| Thêm collection `notifications`, `settings` | Không làm | Prompt tự ghi "không tạo collection không sử dụng chỉ để tăng số lượng"; đề chỉ cần 4, hiện có 8 |
| Mật khẩu demo `RentoraDemo123!` | Giữ `123456` | Dễ gõ khi chấm; README ghi rõ chỉ dùng cho dữ liệu demo |
| Biểu giá điện do chủ trọ tự cấu hình | Dùng bảng 6 bậc cố định theo cấu trúc EVN | Đề chỉ yêu cầu "giá điện bậc thang"; đã có unit test ở mọi ranh giới bậc |
| Thanh thông báo trong app, audit log | Chưa làm | Mục tùy chọn |
| Vitest, React Testing Library, Playwright E2E | Unit test server bằng `node:test` có sẵn, kiểm tra giao diện thủ công bằng Playwright | Thêm bộ E2E tự động là việc nên làm tiếp, ghi ở `TEST_REPORT.md` |
| Upload quá cỡ trả 413 | **Đã làm theo** | |
| Unit test đúng ví dụ 3.502.500đ, ranh giới bậc điện | **Đã làm theo** | |
| Test API công khai không lộ thông tin người thuê | **Đã làm theo** | |

## Về lịch sử Git

Repo được commit dưới tên người thực hiện. Không tạo commit đứng tên thành viên cho phần việc họ không làm, vì lịch sử commit là thứ giảng viên dùng để đánh giá đóng góp. Thành viên nào làm phần nào thì tự commit phần đó.
