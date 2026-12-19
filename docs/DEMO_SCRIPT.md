# Kịch bản video demo (khoảng 9 phút)

## Chuẩn bị trước khi quay

- Chạy `npm run dev:mem` trong `server` và `npm run dev` trong `client`. Mỗi lần bật lại `dev:mem` là có dữ liệu mới nguyên, nên tắt bật lại ngay trước khi quay.
- Trình duyệt ở 1440×900, phóng to 110% cho chữ dễ đọc trên video. Mở sẵn một cửa sổ ẩn danh để đăng nhập người thuê song song.
- Mở sẵn Postman hoặc terminal để gọi API ở phần phân quyền.
- Tháng vừa qua cố ý chưa có hóa đơn, dùng để demo nhập điện nước và phát hành.

Tài khoản (mật khẩu `123456`): chủ trọ `chutro@rentora.vn`, người thuê `nguoithue@rentora.vn`, chủ trọ thứ hai `chutro2@rentora.vn`.

| # | Thời lượng | Người nói | Màn hình | Nói gì, làm gì |
|---|---|---|---|---|
| 1 | 0:00–0:40 | Thành viên 1 | Trang chủ | Giới thiệu đề 4 và ba vai: khách, chủ trọ, người thuê. Nói công nghệ: React, TypeScript, Express, MongoDB Atlas. |
| 2 | 0:40–1:40 | Thành viên 1 | Trang chủ → chi tiết phòng | Bấm biển hiệu trên hình tòa nhà để đổi sang dãy khác, đèn sáng là phòng trống. Khách gõ "Tây Sơn" vào ô tìm kiếm để tìm theo tên đường, rồi gõ "neu" ra các phòng gần Kinh tế Quốc dân. Bấm chip "Bách khoa" ở đầu trang, rồi lọc thêm giá 2–4 triệu, diện tích, tiện ích. Mở một phòng, chỉ mục "Trường gần phòng này" và phần ước tính tiền điện nước hằng tháng. Gửi form liên hệ, cố tình để trống số điện thoại cho thấy báo lỗi, rồi gửi đúng. |
| 3 | 1:40–2:30 | Thành viên 1 | Đăng nhập chủ trọ → Dashboard | Chỉ số phòng trống, đang thuê, đang sửa, doanh thu, công nợ. Rê chuột lên biểu đồ doanh thu 12 tháng. Bật tắt chế độ tối. |
| 4 | 2:30–3:30 | Thành viên 2 | Dãy trọ → sơ đồ phòng → Phòng | Sơ đồ phòng theo tầng, viền màu theo trạng thái. Trang Phòng lọc theo trạng thái và dãy. Mở trang Liên hệ, thấy liên hệ vừa gửi ở bước 2. |
| 5 | 3:30–4:40 | Thành viên 2 | Hợp đồng → Tạo hợp đồng | Wizard 3 bước: chọn phòng trống, tìm người thuê theo email hoặc tạo mới, nhập điều khoản. Lưu xong tự chuyển sang trang chi tiết, quay lại Phòng thấy phòng đã thành Đang thuê. |
| 6 | 4:40–6:10 | Thành viên 3 | Điện nước | Chọn tháng vừa qua. Gõ số mới, Enter nhảy ô dưới. Cố ý gõ một số nhỏ hơn số cũ: ô đỏ ngay tại dòng đó. Bấm Lưu khi còn lỗi để thấy server từ chối và chỉ đúng dòng. Sửa lại, Lưu, rồi Phát hành hóa đơn. Bấm Phát hành lần nữa: báo đã phát hành (409). |
| 7 | 6:10–7:00 | Thành viên 3 | Hóa đơn → chi tiết | Mở một hóa đơn của Nhà trọ Chùa Láng 46, chỉ từng bậc điện. Tải PDF. Bấm Đã thu, rồi Hoàn tác. Gửi nhắc nợ, mở link email thử nghiệm. |
| 8 | 7:00–8:00 | Thành viên 4 | Cửa sổ ẩn danh, người thuê | Phòng của tôi: hóa đơn mới nhất, biểu đồ điện nước 6 tháng. Xem hóa đơn chi tiết. Gửi báo hỏng kèm ảnh. Quay sang cửa sổ chủ trọ, mục Sửa chữa: mở yêu cầu, bấm "Nhận xử lý" rồi "Báo đã sửa xong". Người thuê tải lại thấy trạng thái mới. |
| 9 | 8:00–8:40 | Thành viên 4 | Trình duyệt và Postman | Người thuê gõ thẳng `/quan-ly`: về trang Không có quyền. Trong Postman, dùng token người thuê gọi `GET /api/invoices/<id hóa đơn phòng khác>`: nhận 403. |
| 10 | 8:40–9:10 | Thành viên 4 | Terminal | Chạy `npm run test:api` cho thấy 73 test đạt, đặc biệt nhóm "Đồng thời". Kết thúc. |

## Ghi chú khi quay

- Mỗi người tự nói phần mình phụ trách theo `docs/TEAM_ASSIGNMENT.md`.
- Nói vì sao, không chỉ đọc thao tác. Ví dụ ở bước 6: "Số cũ do server lấy từ kỳ trước, client không gửi lên, nên không ai sửa được số cũ để giảm tiền".
- Bước 10 phải chạy trên database mới: tắt `dev:mem`, bật lại rồi mới chạy test. Chạy ngay sau khi đã demo phát hành hóa đơn thì 3 test sẽ báo lỗi vì kỳ đó đã có hóa đơn. Có thể quay riêng đoạn này rồi ghép vào.
- Nếu video vượt 10 phút, cắt bớt bước 4 trước.
