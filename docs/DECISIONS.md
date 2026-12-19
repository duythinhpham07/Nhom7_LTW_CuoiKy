# Các quyết định và giả định

Ghi lại những lựa chọn có thể bị hỏi "sao không làm cách khác", kèm lý do. Tài liệu đề bài chính thức (`DeTai_BTL_CuoiKy_LTW.docx`, Đề 4) là chuẩn cao nhất.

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
| Hạn đóng không sớm hơn 5 ngày sau ngày phát hành | Chủ trọ phát hành muộn thì hóa đơn không bị báo quá hạn ngay khi vừa gửi |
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
| Phạm vi 12 khu vực của Hà Nội | Ban đầu chỉ làm quanh Học viện Bưu chính, nhóm mở rộng ra 12 quận của Hà Nội cho giống một sản phẩm thật. Hà Nội đã sáp nhập và bỏ cấp quận từ 01/07/2025, nên giao diện gọi là "khu vực" thay vì "quận": người tìm trọ vẫn quen nghĩ theo 12 quận cũ, nhưng đây là khu vực tìm kiếm chứ không phải địa chỉ hành chính. Danh sách cố định, server kiểm tra bằng `enum` |
| Dữ liệu mẫu 68 nhà, ba loại | Mỗi khu vực 5–6 nhà để bộ lọc khu vực nào cũng có phòng. Tên, giá và mô tả theo cách các trang tin cho thuê ở Hà Nội đang dùng (nhà trọ, chung cư mini, căn hộ dịch vụ). Ảnh mẫu chia theo loại nhà để phòng trọ bình dân không mang ảnh căn hộ cao cấp |
| Tìm phòng theo trường | Ngoài khu vực và tên đường, nhiều người chọn chỗ ở theo trường học của mình hoặc của con. Mỗi dãy nhúng tối đa 3 trường kèm khoảng cách (mét). Tên trường lấy từ danh sách cố định để lọc được chính xác; danh sách lưu thêm tên ngắn và viết tắt (NEU, PTIT...) cho ô tìm kiếm |

## Giao diện

| Quyết định | Lý do |
|---|---|
| Tên "Rentora", màu xanh biển số phòng | Màu và hình ảnh lấy từ vật quen thuộc của nhà trọ Việt Nam: biển số phòng xanh trên cửa và mặt đồng hồ công tơ. Hai thứ này thành component `RoomPlate` và `Odometer` |
| Màu cố định theo ý nghĩa | Vàng là điện, xanh dương là nước, đỏ là nợ, xanh lá là đã thu; dùng nhất quán ở nhãn, biểu đồ, hóa đơn. Luôn kèm chữ, không chỉ dựa vào màu |
| Chế độ tối có bảng màu riêng | Không đảo màu tự động, nền tối riêng (`night`) cho khối hero |
| URL tiếng Việt không dấu | `/quan-ly/hoa-don`, `/toi/sua-chua`: người dùng đọc được đường dẫn |

## Về lịch sử Git

Repo được commit dưới tên người thực hiện. Không tạo commit đứng tên thành viên cho phần việc họ không làm, vì lịch sử commit là thứ giảng viên dùng để đánh giá đóng góp. Thành viên nào làm phần nào thì tự commit phần đó.
