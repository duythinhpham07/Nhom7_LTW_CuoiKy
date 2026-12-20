# Triển khai

Database đặt trên MongoDB Atlas, API trên Render, giao diện trên Vercel. Cả ba đều có gói miễn phí. Làm lần lượt theo thứ tự dưới, vì bước sau cần địa chỉ của bước trước.

## 1. MongoDB Atlas

1. Đăng ký tại cloud.mongodb.com, tạo cluster gói **M0 Free**, chọn khu vực Singapore cho gần.
2. **Database Access** → thêm user, đặt mật khẩu không có ký tự đặc biệt cho đỡ phải mã hóa URL.
3. **Network Access** → thêm `0.0.0.0/0`. Render gói miễn phí không có IP cố định nên phải mở cho mọi IP; bảo vệ dựa vào user và mật khẩu database.
4. **Connect → Drivers** → chép chuỗi `mongodb+srv://...`, chèn tên database `rentora` trước dấu `?`:
   `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/rentora?retryWrites=true&w=majority`
5. Nạp dữ liệu mẫu từ máy mình. Tạo `server/.env` từ `server/.env.example`, điền `MONGODB_URI` và một `JWT_SECRET` bất kỳ, rồi:
   ```bash
   cd server
   npm install
   npm run seed
   ```
   Lệnh này **xóa sạch** database `rentora` rồi nạp lại, chỉ chạy trên database dùng để demo.

Atlas chạy dạng replica set nên transaction (tạo, kết thúc hợp đồng, phát hành hóa đơn) hoạt động bình thường.

## 2. API trên Render

1. Đẩy repo lên GitHub.
2. Render → **New → Blueprint** → chọn repo. Render đọc `render.yaml` ở thư mục gốc và tạo dịch vụ `rentora-api` (thư mục `server`, build `npm ci && npm run build`, chạy `npm start`, kiểm tra sống ở `/api/health`).
3. Điền các biến Render hỏi:

| Biến | Giá trị |
|---|---|
| `MONGODB_URI` | chuỗi Atlas ở bước 1 |
| `CLIENT_URL` | tạm điền `http://localhost:5173`, sửa lại sau bước 3. Nhiều địa chỉ thì ngăn bằng dấu phẩy |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` | bỏ trống để dùng hộp thư thử nghiệm Ethereal. Muốn gửi thật qua Gmail: `smtp.gmail.com`, email, và **mật khẩu ứng dụng** (App Password) chứ không phải mật khẩu Gmail |

`JWT_SECRET` do Render tự sinh, `TZ` đã đặt `Asia/Ho_Chi_Minh` để hạn đóng tiền tính theo giờ Việt Nam.

4. Đợi build xong, mở `https://<tên>.onrender.com/api/health`, thấy `{"status":"ok"...}` là được.

Gói miễn phí của Render ngủ sau 15 phút không có request; lần gọi đầu mất khoảng 30–60 giây để thức dậy. Trước khi demo nên mở link health một lần.

Render gói miễn phí chặn cổng gửi mail 25, 465 và 587, nên email nhắc nợ không gửi được từ bản này, kể cả khi điền Gmail với cổng 587. App báo email chưa gửi và cho xem trước nội dung. Chạy trên máy thì gửi bình thường.

Ổ đĩa của Render không giữ file qua các lần khởi động lại. Ảnh mẫu được server tự chép lại từ `server/seed/images` mỗi lần khởi động. Ảnh người dùng tải lên khi demo sẽ mất sau khi dịch vụ khởi động lại; muốn giữ lâu dài cần chuyển sang dịch vụ lưu ảnh như Cloudinary (ghi ở mục hạn chế).

## 3. Giao diện trên Vercel

1. Vercel → **Add New → Project** → chọn repo.
2. **Root Directory**: `client`. Vercel tự nhận Vite (build `npm run build`, thư mục `dist`).
3. **Environment Variables**: `VITE_API_URL` = địa chỉ Render, **không** có `/api` ở cuối, ví dụ `https://rentora-api.onrender.com`.
4. Deploy. File `client/vercel.json` chuyển mọi đường dẫn về `index.html`, nên tải lại trang ở `/quan-ly/hoa-don` không bị 404.
5. Quay lại Render, sửa `CLIENT_URL` thành địa chỉ Vercel (ví dụ `https://nhom7-rentora.vercel.app`) rồi để Render khởi động lại. Thiếu bước này trình duyệt sẽ báo lỗi CORS.

## Kiểm tra sau khi deploy

- Mở địa chỉ Vercel, trang chủ hiện danh sách phòng có ảnh.
- Đăng nhập `chutro@rentora.vn` / `123456`, vào Hóa đơn, mở một hóa đơn, tải PDF.
- Tải lại trang (F5) ở một đường dẫn sâu, ví dụ `/quan-ly/hop-dong`, vẫn mở được.
- Chạy test API vào server thật (chỉ khi vừa seed, vì test có ghi dữ liệu):
  ```bash
  cd server
  API_URL=https://<tên>.onrender.com/api JWT_SECRET=<giá trị trên Render> npm run test:api
  ```

## Lỗi hay gặp

| Triệu chứng | Nguyên nhân |
|---|---|
| Trình duyệt báo CORS | `CLIENT_URL` trên Render chưa đúng địa chỉ Vercel, hoặc thừa dấu `/` ở cuối |
| Đăng nhập báo lỗi mạng | `VITE_API_URL` sai, hoặc có `/api` ở cuối, hoặc Render đang ngủ |
| Render build lỗi `MONGODB_URI` | Chưa điền biến, hoặc mật khẩu có ký tự đặc biệt chưa mã hóa |
| `MongoServerSelectionError` | Atlas chưa mở `0.0.0.0/0` trong Network Access |
| Tạo hợp đồng báo lỗi transaction | Đang dùng MongoDB cài đơn lẻ trên máy, không phải Atlas hay `dev:mem` |
