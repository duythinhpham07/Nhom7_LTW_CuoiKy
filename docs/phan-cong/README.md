# Hướng dẫn đọc code theo phân công

Mỗi thành viên có một file riêng trong thư mục này:

| File | Thành viên | Mảng |
|---|---|---|
| [Khoa.md](Khoa.md) | Nguyễn Đức Khoa | Đăng nhập, phân quyền, trang khách tìm phòng, gửi liên hệ |
| [TonA.md](TonA.md) | Đỗ Tôn A | Dãy trọ, phòng, người thuê, hợp đồng |
| [Thinh.md](Thinh.md) | Phạm Duy Thịnh | Điện nước, hóa đơn, điện bậc thang, PDF, email nhắc nợ, Redux |
| [Thanh.md](Thanh.md) | Kiều Trung Thành | Dashboard và thống kê, yêu cầu sửa chữa, upload ảnh, phía người thuê |

Mỗi file có sáu phần: file phụ trách, cách chạy thử, từng luồng chức năng đi qua những file nào, đoạn code nên giải thích kỹ, câu thầy có thể hỏi, và danh sách việc nhỏ để tự làm.

Số dòng ghi trong các file đúng với code lúc viết hướng dẫn. Ai sửa code thì số dòng có thể lệch vài dòng, cứ tìm theo tên hàm.

## Đọc theo thứ tự nào

1. Chạy app lên và tự bấm hết các chức năng của mình một lần (mục 2 trong file của bạn).
2. Đọc mục 3, mở từng file được nhắc tới, đặt con trỏ đúng dòng và đọc chậm.
3. Đọc mục 5, thử tự trả lời trước khi xem đáp án.
4. Làm các việc ở mục 6. Đây là cách nhanh nhất để thật sự hiểu code: phải sửa thì mới biết chỗ nào nối với chỗ nào.

## Chạy dự án trên máy

Cần Node.js 22.12 trở lên. Mở hai cửa sổ terminal:

```bash
cd server
npm install
npm run dev:mem
```

```bash
cd client
npm install
npm run dev
```

Mở http://localhost:5173. `dev:mem` tự tạo MongoDB trong bộ nhớ và nạp dữ liệu mẫu, không cần cài MongoDB. Mỗi lần tắt bật lại là dữ liệu mới nguyên.

Tài khoản, mật khẩu đều là `123456`: chủ trọ `chutro@rentora.vn`, người thuê `nguoithue@rentora.vn`, chủ trọ thứ hai `chutro2@rentora.vn`.

## Kiểm tra trước khi commit

Chạy trong thư mục `server`:

```bash
npm test
npm run test:api
```

`npm test` là 20 unit test tính tiền. `npm run test:api` là 73 test gọi API thật, và phải chạy trên database vừa bật lại: tắt `dev:mem`, bật lại rồi mới chạy. Chạy hai lần liên tiếp trên cùng database sẽ có 3 test báo lỗi vì kỳ hóa đơn đã được phát hành ở lần trước.

Sửa code client thì chạy thêm `npx tsc -b` trong thư mục `client` để chắc không lỗi kiểu.

## Commit phần việc của mình

```bash
git pull
# sửa code, chạy test
git add <các file đã sửa>
git commit -m "Thêm test kết thúc hợp đồng còn nợ"
git push
```

Mỗi việc ở mục 6 nên là một commit riêng, message tự viết bằng tiếng Việt, nói rõ đã làm gì. Trước khi bắt đầu việc mới thì `git pull` để lấy code mới nhất của cả nhóm. Hai người cùng sửa `server/scripts/api-test.mjs` có thể bị xung đột: người push sau `git pull`, giữ cả hai phần, chạy lại test rồi mới push.

Khi thêm test API vào `server/scripts/api-test.mjs`, dùng hàm `expect(tên, giá trị thật, giá trị mong đợi)` giống các test sẵn có. Test nào làm thay đổi dữ liệu (xóa, kết thúc hợp đồng) thì nên dùng dữ liệu tự tạo trong test, đừng đụng vào phòng demo P201 hay các phòng mà test phía sau đang dùng.
