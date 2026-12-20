# 1. Giới thiệu đề tài

## 1.1. Bối cảnh và lý do thực hiện

Vận hành một dãy nhà trọ gồm nhiều công việc lặp lại theo tháng: ghi chỉ số công tơ của từng phòng, tính tiền điện nước, lập hóa đơn, theo dõi phòng đã đóng tiền và phòng còn nợ. Khi các công việc này được làm bằng sổ tay hoặc bảng tính, sai sót có thể phát sinh ở ba khâu: chép nhầm chỉ số, tính sai tiền khi giá điện chia theo bậc, và bỏ sót khoản chưa thu. Người thuê cũng khó đối chiếu số tiền phải trả nếu chỉ nhận được một con số tổng.

Đề tài "Quản lý nhà trọ" (Đề 4) đặt ra yêu cầu xây dựng một ứng dụng web giải quyết bài toán trên. Sản phẩm của Nhóm 7 có tên là **Rentora**. Ứng dụng đưa toàn bộ chu trình hằng tháng vào một quy trình thống nhất: chủ trọ nhập chỉ số của mọi phòng trên một bảng, server kiểm tra và tính tiền, hóa đơn được phát hành đồng loạt, người thuê tự tra cứu từng khoản trong hóa đơn của mình. Ngoài phần quản lý, Rentora có trang tìm phòng dành cho khách, với dữ liệu minh họa gồm 68 nhà cho thuê tại 12 quận nội thành Hà Nội.

## 1.2. Mục tiêu

Từ yêu cầu của đề, nhóm xác định bốn ràng buộc nghiệp vụ mà hệ thống phải bảo đảm:

1. Tiền hóa đơn do server tính, không nhận từ client.
2. Chỉ số mới nhỏ hơn chỉ số cũ bị từ chối, lỗi được báo tại đúng dòng nhập sai.
3. Mỗi phòng có tối đa một hóa đơn trong một tháng và tối đa một hợp đồng hiệu lực tại một thời điểm.
4. Người thuê chỉ truy cập được hóa đơn của mình; yêu cầu tới hóa đơn của phòng khác nhận mã 403.

Nhóm đặt thêm một mục tiêu kỹ thuật: các ràng buộc này phải giữ vững cả khi nhiều request đến đồng thời. Cách đáp ứng mục tiêu đó được trình bày ở mục 6.3.

## 1.3. Vai trò người dùng và chức năng

Hệ thống phục vụ ba vai trò. Các chức năng trong Bảng 1 đều đã hoàn thành, gồm toàn bộ chức năng bắt buộc của đề và bốn chức năng nâng cao: xuất hóa đơn PDF, tính giá điện bậc thang, gửi email nhắc nợ và biểu đồ doanh thu 12 tháng. Riêng chức năng gửi email bị giới hạn trên bản trực tuyến, lý do được nêu ở mục 9.2.

| Vai trò | Chức năng |
|---|---|
| Khách (chưa đăng nhập) | Xem phòng trống; tìm theo khu vực, tên đường, tên nhà trọ, tên trường; lọc theo giá, diện tích, tiện ích; ước tính tiền điện nước hằng tháng; để lại thông tin liên hệ; đăng ký tài khoản |
| Chủ trọ | Quản lý dãy trọ, phòng và người thuê; tạo, gia hạn, kết thúc hợp đồng; nhập chỉ số điện nước; phát hành hóa đơn, ghi nhận và hoàn tác thu tiền, nhắc nợ; xử lý yêu cầu sửa chữa; xem liên hệ của khách; theo dõi doanh thu và công nợ |
| Người thuê | Xem phòng và hợp đồng của mình; xem danh sách hóa đơn, chi tiết từng khoản, tải PDF; gửi yêu cầu sửa chữa kèm ảnh và theo dõi qua ba trạng thái Mới, Đang xử lý, Xong |

*Bảng 1. Vai trò người dùng và chức năng đã thực hiện*

## 1.4. Địa chỉ truy cập

- Ứng dụng: https://nhom7-rentora.vercel.app
- Mã nguồn: https://github.com/duythinhpham07/Nhom7_LTW_CuoiKy
- Tài khoản dùng thử (mật khẩu `123456`): chủ trọ `chutro@rentora.vn`, người thuê `nguoithue@rentora.vn`

Server đặt trên gói miễn phí của Render, gói này tạm dừng dịch vụ sau 15 phút không có truy cập và cần khoảng một phút để khởi động lại [1]. Lần truy cập đầu tiên vì vậy có thể chậm.

![Trang tìm phòng cho khách](screenshots/01-trang-chu.png)

*Hình 1. Trang tìm phòng dành cho khách. Ô cửa sáng trên mặt tiền dãy trọ biểu thị phòng còn trống*

# 2. Kiến trúc hệ thống

## 2.1. Mô hình tổng thể

Rentora được xây dựng theo kiến trúc client–server, trong đó client và server là hai ứng dụng độc lập, trao đổi qua REST API với dữ liệu dạng JSON. Cách tách này theo đúng ràng buộc client–server và phi trạng thái của kiến trúc REST do Fielding đề xuất [2]: server không lưu phiên đăng nhập, mỗi request tự mang thông tin xác thực trong header `Authorization`.

![Sơ đồ kiến trúc client, server và cơ sở dữ liệu](diagrams/kien-truc.svg)

*Hình 2. Kiến trúc hệ thống. Mũi tên nét đứt biểu diễn đường đi của lỗi về middleware xử lý lỗi*

Client là ứng dụng một trang viết bằng React và TypeScript, triển khai trên Vercel. Server dùng Express, triển khai trên Render. Dữ liệu lưu tại MongoDB Atlas và được truy cập qua Mongoose. Server còn đảm nhiệm việc tạo file PDF (PDFKit), gửi email (Nodemailer) và nhận ảnh tải lên (Multer).

## 2.2. Phân tầng phía server

Một request đi qua bốn tầng, mỗi tầng có một trách nhiệm:

- **Router** khai báo đường dẫn và gắn các middleware: `requireAuth` xác thực JWT, `requireRole` kiểm tra vai trò, `validateBody` kiểm tra dữ liệu vào bằng Zod.
- **Controller** kiểm tra quyền sở hữu tài nguyên, điều phối model và service, trả kết quả.
- **Service** chứa nghiệp vụ không phụ thuộc HTTP, nhờ đó kiểm thử được độc lập. Phần tính tiền nằm trong `services/billing.ts`.
- **Middleware lỗi** (`middleware/error.ts`) là điểm xử lý lỗi duy nhất, chuyển mọi lỗi thành mã HTTP và phản hồi có dạng `{ message, errors }`.

## 2.3. Cấu trúc thư mục

| Thư mục | Nội dung |
|---|---|
| `client/src/components` | 46 component, chia theo `ui`, `layout`, `owner`, `rooms`, `shared`, `contracts`, `readings` |
| `client/src/pages` | Các trang, chia theo vai trò: `public`, `auth`, `owner`, `tenant`, `shared` |
| `client/src/context`, `store`, `hooks` | Context đăng nhập và giao diện; hai slice Redux Toolkit; 8 custom hook |
| `client/src/lib` | Hàm gọi API, kiểu dữ liệu, định dạng tiền và ngày |
| `server/src` | Các tầng của server: `routes`, `middleware`, `validators`, `controllers`, `services`, `models`, `utils` |
| `server/scripts`, `server/tests` | Nạp dữ liệu mẫu, kiểm thử API, unit test phần tính tiền |
| `docs` | Tài liệu kỹ thuật |

*Bảng 2. Cấu trúc thư mục chính của repo*

## 2.4. Định tuyến phía client

Các route được khai báo tập trung trong `client/src/router.tsx` bằng `createBrowserRouter`. Mỗi trang được tải khi cần (lazy loading), nhờ đó người dùng không phải tải mã của những trang chưa mở.

![Sơ đồ route của ứng dụng React](diagrams/route.svg)

*Hình 3. Sơ đồ route. Mỗi nhánh dùng chung một layout, trang con hiển thị tại `Outlet` của layout đó*

`ProtectedRoute` chặn người chưa đăng nhập và chuyển họ tới trang đăng nhập bằng `Navigate`, kèm địa chỉ đang mở để quay lại sau khi đăng nhập; người dùng sai vai trò được chuyển tới trang báo không có quyền. Các trang chi tiết đọc mã tài nguyên từ URL bằng `useParams`; thanh điều hướng dùng `NavLink` để đánh dấu mục đang mở; sau khi tạo hợp đồng, `useNavigate` đưa người dùng tới trang chi tiết của hợp đồng đó. Lớp bảo vệ ở client chỉ phục vụ điều hướng. Quyền truy cập dữ liệu do server quyết định (mục 4.2).

# 3. Thiết kế cơ sở dữ liệu

## 3.1. Các collection và quan hệ

Cơ sở dữ liệu gồm 8 collection, liên kết với nhau bằng ObjectId.

| Collection | Vai trò | Liên kết |
|---|---|---|
| `users` | Chủ trọ và người thuê; mật khẩu băm bằng bcrypt | |
| `properties` | Dãy trọ: địa chỉ, khu vực, các trường gần đó, giá điện (cố định hoặc bậc thang), giá nước, phí dịch vụ, ngày đóng tiền | `owner` → users |
| `rooms` | Phòng: mã phòng, tầng, giá, diện tích, trạng thái, ảnh, tiện ích | `property`, `owner` |
| `contracts` | Hợp đồng: thời hạn, giá thuê chốt khi ký, cọc, số người, chỉ số bàn giao | `room`, `tenant`, `owner` |
| `meterreadings` | Chỉ số điện nước của một phòng trong một kỳ | `room`, `contract` |
| `invoices` | Hóa đơn: các khoản tiền, tổng, hạn đóng, trạng thái | `room`, `contract`, `reading`, `tenant` |
| `maintenancerequests` | Yêu cầu sửa chữa, ảnh, lịch sử trạng thái | `room`, `tenant`, `owner` |
| `leads` | Liên hệ của khách | `room`, `owner` |

*Bảng 3. Các collection và liên kết*

## 3.2. Lựa chọn giữa tham chiếu và nhúng

MongoDB cho phép biểu diễn quan hệ bằng cách nhúng tài liệu hoặc lưu tham chiếu, và khuyến nghị chọn theo cách ứng dụng truy cập dữ liệu [3]. Nhóm áp dụng nguyên tắc đó như sau.

**Tham chiếu** được dùng cho các thực thể có vòng đời riêng. Một phòng trải qua nhiều hợp đồng, một người thuê có thể ký nhiều hợp đồng qua các năm; nếu nhúng hợp đồng vào phòng, tài liệu phòng sẽ lớn dần và thông tin người thuê bị lặp lại ở nhiều nơi.

**Nhúng** được dùng cho dữ liệu chỉ có nghĩa bên trong tài liệu cha. Trường hợp tiêu biểu là các khoản tiền của hóa đơn: mỗi khoản lưu số lượng, đơn giá và thành tiền tại thời điểm phát hành. Khi chủ trọ thay đổi giá điện, hóa đơn của các tháng trước vẫn giữ nguyên số tiền đã thông báo cho người thuê. Lịch sử trạng thái của yêu cầu sửa chữa và danh sách trường học gần dãy trọ cũng được nhúng vì lý do tương tự.

Trường `owner` được lưu lặp trong các collection nghiệp vụ. Đây là sự dư thừa có chủ đích: truy vấn của chủ trọ lọc trực tiếp theo `owner` mà không cần nối qua nhiều collection, và việc kiểm tra quyền sở hữu chỉ cần so sánh một trường.

## 3.3. Ràng buộc toàn vẹn bằng index

| Index | Bảo đảm |
|---|---|
| `invoices { room, period }` unique | Mỗi phòng một hóa đơn mỗi tháng |
| `contracts { room }` unique, chỉ áp dụng khi `status: 'active'` | Mỗi phòng một hợp đồng hiệu lực; hợp đồng đã kết thúc không bị tính |
| `contracts { tenant }` unique, chỉ khi `status: 'active'` | Một người thuê không đang thuê hai phòng |
| `meterreadings { room, period }` unique | Một bộ chỉ số mỗi phòng mỗi kỳ |
| `rooms { property, code }` unique | Không có hai phòng trùng mã trong một dãy |
| `users { email }`, `{ phone }` unique | Không trùng tài khoản |

*Bảng 4. Các unique index và ràng buộc tương ứng*

Hai index trên `contracts` là partial index, tức chỉ đánh chỉ mục những tài liệu thỏa một điều kiện cho trước [4]. Với điều kiện `status: 'active'`, một phòng có thể có nhiều hợp đồng trong lịch sử nhưng chỉ một hợp đồng đang hiệu lực.

## 3.4. Truy vấn và thống kê

Chức năng tìm phòng kết hợp `$regex` (từ khóa, đã escape ký tự đặc biệt), `$gte` và `$lte` (khoảng giá, diện tích), `$in` (khu vực, trường gần) và `$all` (các tiện ích phải có đủ). Phân trang thực hiện ở server; danh sách hóa đơn dùng `$facet` để lấy dữ liệu của trang hiện tại và tổng số bản ghi trong cùng một truy vấn.

Hai thống kê chính được viết bằng Aggregation Pipeline trong `statsController`:

- **Doanh thu 12 tháng:** `$match` hóa đơn của chủ trọ trong 12 kỳ, `$unwind` các khoản tiền, `$group` theo kỳ (dùng `$cond` để tách tiền phòng, điện, nước, dịch vụ và phần đã thu), sau đó `$sort`. Tháng không có hóa đơn được bổ sung giá trị 0.
- **Phòng nợ tiền:** `$match` hóa đơn chưa thu, `$group` theo phòng để tính tổng nợ, số tháng nợ và hạn sớm nhất, sau đó `$lookup` sang phòng và người thuê.

# 4. Thiết kế API và phân quyền

## 4.1. Danh sách API

Các endpoint được chia thành 12 nhóm dưới tiền tố `/api`, cùng một endpoint `/health` phục vụ giám sát. Bảng 5 trình bày các endpoint gắn với nghiệp vụ chính; danh sách đầy đủ nằm trong `docs/API_DOCUMENTATION.md`.

| Method và URL | Vai trò | Chức năng | Mã trả về |
|---|---|---|---|
| `POST /auth/login` | Khách | Đăng nhập, nhận token | 200, 400, 401, 429 |
| `GET /listings` | Khách | Tìm và lọc phòng trống, có phân trang | 200 |
| `POST /leads` | Khách | Để lại thông tin liên hệ | 201, 400, 404, 429 |
| `POST /contracts` | Chủ trọ | Tạo hợp đồng, phòng chuyển sang Đang thuê | 201, 400, 403, 409 |
| `PATCH /contracts/:id/end` | Chủ trọ | Kết thúc hợp đồng, phòng về Trống | 200, 403, 409 |
| `GET /readings?period=` | Chủ trọ | Lấy bảng nhập chỉ số của một kỳ | 200, 400 |
| `POST /readings/bulk` | Chủ trọ | Lưu cả bảng, báo lỗi theo từng phòng | 200, 400 |
| `POST /invoices/generate` | Chủ trọ | Phát hành hóa đơn của một kỳ | 201, 400, 409 |
| `PATCH /invoices/:id/pay` | Chủ trọ | Ghi nhận đã thu tiền | 200, 403, 409 |
| `GET /invoices/:id`, `/:id/pdf` | Chủ trọ, người thuê | Xem chi tiết, tải PDF | 200, 403, 404 |
| `POST /requests` | Người thuê | Gửi yêu cầu sửa chữa | 201, 400, 403 |
| `PATCH /requests/:id/status` | Chủ trọ | Chuyển trạng thái theo đúng thứ tự | 200, 403, 409 |
| `GET /stats/revenue`, `/stats/debtors` | Chủ trọ | Doanh thu theo tháng, phòng nợ tiền | 200 |

*Bảng 5. Các endpoint chính. Endpoint cần đăng nhập còn trả 401 khi token thiếu hoặc hết hạn, 403 khi sai vai trò*

Mã trạng thái được dùng theo ngữ nghĩa của đặc tả HTTP [5]. Mã 409 dành cho các trường hợp dữ liệu gửi lên hợp lệ nhưng xung đột với trạng thái hiện tại của tài nguyên, chẳng hạn tạo hợp đồng cho phòng đang có người thuê hoặc phát hành lại hóa đơn của kỳ đã phát hành. Dữ liệu sai định dạng hoặc sai quy tắc nhập nhận mã 400.

## 4.2. Xác thực và phân quyền

Người dùng đăng nhập bằng email và mật khẩu, server trả về một JSON Web Token [6] có hạn một ngày, chứa mã người dùng và vai trò. Mật khẩu được băm bằng bcrypt, thuật toán có chi phí tính toán điều chỉnh được để theo kịp tốc độ phần cứng [7]; nhóm dùng hệ số 10.

| Tài nguyên | Khách | Người thuê | Chủ trọ |
|---|---|---|---|
| Phòng trống, gửi liên hệ | Có | Có | Có |
| Dãy trọ, phòng, người thuê | Không | Không | Của mình |
| Hợp đồng | Không | Xem của mình | Tạo, sửa, kết thúc của mình |
| Chỉ số điện nước | Không | Không | Của mình |
| Hóa đơn | Không | Xem, tải PDF của mình | Phát hành, thu, nhắc, hủy của mình |
| Yêu cầu sửa chữa | Không | Gửi, xem, rút của mình | Chuyển trạng thái ở dãy mình |
| Thống kê | Không | Không | Của mình |

*Bảng 6. Ma trận phân quyền*

Lỗi kiểm soát truy cập đứng đầu danh sách OWASP Top 10 năm 2025. Tài liệu này khuyến nghị thực hiện kiểm soát ở phía server và gắn quyền với chủ sở hữu của từng bản ghi [8]. Rentora kiểm tra quyền qua ba bước:

1. `requireAuth` giải mã token và đọc lại người dùng từ cơ sở dữ liệu, nên tài khoản đã xóa mất quyền ngay cả khi token còn hạn.
2. `requireRole` từ chối người dùng không đúng vai trò.
3. Controller so sánh trường `owner` hoặc `tenant` của tài nguyên với người gọi. Chủ trọ biết mã phòng của chủ trọ khác vẫn nhận mã 403.

Ngoài ra, server giới hạn 30 lần gọi đăng nhập trong 15 phút với mỗi địa chỉ IP, đặt các header bảo mật bằng `helmet`, và kiểm tra nội dung đầu file để phát hiện file không phải ảnh được đổi phần mở rộng.

# 5. Các lựa chọn kỹ thuật phía client

## 5.1. Phân chia trạng thái giữa Context, Redux Toolkit và state cục bộ

Nhóm quyết định nơi lưu một trạng thái dựa trên hai câu hỏi: bao nhiêu thành phần cần đọc nó, và nó thay đổi thường xuyên tới mức nào.

**Context API** dùng cho dữ liệu được đọc ở nhiều nơi nhưng ít thay đổi. Thông tin tài khoản đang đăng nhập và giao diện sáng tối là hai trường hợp được chính tài liệu React nêu làm ví dụ [9], tương ứng với `AuthContext` và `ThemeContext` trong dự án. `AuthContext` đồng thời tự đăng xuất khi API trả mã 401.

**Redux Toolkit** dùng cho hai màn hình có nhiều thao tác cùng tác động lên một tập dữ liệu. Tài liệu Redux lưu ý rằng không phải ứng dụng nào cũng cần tới thư viện này và việc sử dụng nó có đánh đổi [10], vì vậy nhóm giới hạn phạm vi ở hai slice:

- `readingsSlice` quản lý bảng điện nước: các dòng, giá trị đang nhập, lỗi theo từng phòng, trạng thái lưu và phát hành. Thao tác bất đồng bộ viết bằng `createAsyncThunk`. Khi server trả lỗi 400, reducer gắn lỗi vào đúng mã phòng để giao diện đánh dấu ô sai. `createSelector` ghi nhớ kết quả tổng hợp, tránh tính lại ở mỗi lần render.
- `invoicesSlice` quản lý danh sách hóa đơn, bộ lọc, thao tác thu tiền và hoàn tác.

**State cục bộ** (`useState`) dùng cho biểu mẫu, hộp thoại và các bước tạo hợp đồng, là những dữ liệu chỉ một màn hình cần tới.

![Bảng nhập chỉ số điện nước](screenshots/06-nhap-dien-nuoc.png)

*Hình 4. Bảng nhập chỉ số điện nước. Phòng P102 có chỉ số mới nhỏ hơn chỉ số cũ nên lỗi hiển thị ngay tại ô nhập*

## 5.2. Các custom hook

| Hook | Chức năng | Dọn dẹp |
|---|---|---|
| `useFetch` | Gọi GET, trả `data`, `loading`, `error`, `refetch` | Hủy request cũ bằng `AbortController` khi tham số đổi hoặc rời trang |
| `useDebounce` | Trì hoãn giá trị ô tìm kiếm 300–400 ms, tùy trang | `clearTimeout` |
| `useUnsavedChanges` | Chặn rời trang khi bảng điện nước hoặc form hợp đồng chưa lưu | Gỡ listener `beforeunload` |
| `useLocalStorage` | State đồng bộ với localStorage | Không cần |
| `useMediaQuery` | Theo dõi chế độ sáng tối của hệ điều hành | Gỡ listener |
| `useOnClickOutside` | Đóng menu tài khoản khi bấm ra ngoài | Gỡ listener |
| `useDocumentTitle` | Đặt tiêu đề tab theo trang | Trả lại tiêu đề cũ |
| `useFormFields` | Giữ giá trị form đăng ký và form hẹn xem phòng, báo lỗi khi rời ô | Không cần |

*Bảng 7. Các custom hook*

`useFetch` xử lý một tình huống tranh chấp thường gặp ở giao diện có bộ lọc. Khi người dùng đổi bộ lọc liên tiếp, phản hồi của request cũ có thể về sau phản hồi của request mới và ghi đè kết quả đúng. Hook này hủy request cũ bằng `AbortController` trong hàm dọn dẹp của `useEffect`, do đó màn hình luôn hiển thị kết quả của lần lọc cuối cùng.

## 5.3. Kiểm soát kiểu và dữ liệu vào

TypeScript được dùng ở cả hai phía để phát hiện lỗi sai tên trường và sai kiểu ngay khi biên dịch. Kiểu tĩnh không còn tồn tại lúc chạy, nên dữ liệu từ bên ngoài vẫn được kiểm tra lại ở server bằng các schema Zod. Schema loại bỏ những trường không khai báo, vì vậy việc gửi kèm `role` hay `owner` trong request không làm thay đổi quyền của người gửi.

# 6. Các nghiệp vụ trọng tâm

## 6.1. Tính tiền hóa đơn

Với mỗi phòng, tổng tiền trong kỳ được tính theo công thức của đề:

> Tổng tiền = Tiền phòng + (Điện mới − Điện cũ) × Đơn giá điện + (Nước mới − Nước cũ) × Đơn giá nước + Phí dịch vụ

Client chỉ gửi kỳ cần phát hành và dãy trọ được chọn, không gửi số tiền. Server lấy chỉ số đã lưu, giá thuê trong hợp đồng và đơn giá của dãy trọ rồi gọi `buildInvoiceLines` trong `server/src/services/billing.ts`.

Nếu dãy trọ áp dụng giá điện bậc thang, số điện tiêu thụ được phân bổ lần lượt vào từng bậc và tính theo đơn giá của bậc đó. Định mức mỗi bậc được nhân theo số người ở, cứ bốn người tính một định mức. Biểu giá điện sinh hoạt có thể thay đổi giữa các kỳ: từ ngày 01/11/2026, biểu 6 bậc được thay bằng biểu 5 bậc theo Quyết định 2892/QĐ-BCT [12]. Vì vậy, mỗi biểu giá trong hệ thống được gắn với kỳ bắt đầu áp dụng, và hàm `tiersFor` chọn biểu giá theo kỳ của hóa đơn. Với cùng mức tiêu thụ 130 kWh của một phòng có không quá bốn người, số tiền điện trước thuế giá trị gia tăng là:

> Kỳ 10/2026 (6 bậc): 50 × 1.984 + 50 × 2.050 + 30 × 2.380 = 273.100 đồng
>
> Kỳ 11/2026 (5 bậc): 100 × 1.901 + 30 × 2.289 = 258.770 đồng

![Chi tiết hóa đơn tính điện bậc thang](screenshots/08-chi-tiet-hoa-don.png)

*Hình 5. Chi tiết hóa đơn kỳ 10/2026 tính điện bậc thang, mỗi bậc hiển thị riêng số điện và đơn giá*

Hạn đóng tiền là ngày đóng tiền của dãy trọ trong tháng kế tiếp. Trường hợp chủ trọ phát hành muộn, hạn được lùi để người thuê có ít nhất 5 ngày kể từ ngày phát hành.

## 6.2. Nhập chỉ số điện nước

Chỉ số cũ do server xác định từ kỳ liền trước, hoặc từ chỉ số bàn giao nếu là tháng đầu của hợp đồng. Với mỗi dòng, server kiểm tra phòng thuộc chủ trọ và đang có hợp đồng hiệu lực, kỳ đó chưa phát hành hóa đơn, chỉ số mới không nhỏ hơn chỉ số cũ, và mức tiêu thụ không vượt quá 3.000 kWh điện hoặc 300 m³ nước. Giới hạn cuối nhằm phát hiện trường hợp gõ thừa chữ số.

Nếu có ít nhất một dòng không hợp lệ, server không lưu dòng nào và trả về lỗi theo mã phòng:

```json
{ "errors": { "<mã phòng>": { "electricNew": "Nhỏ hơn số cũ (6175)" } } }
```

## 6.3. Bảo đảm tính đúng đắn khi có request đồng thời

Cách kiểm tra thông thường gồm hai bước: đọc xem phòng đã có hợp đồng chưa, nếu chưa thì tạo mới. Giữa hai bước này tồn tại một khoảng thời gian mà request khác có thể xen vào; hai request cùng đọc được kết quả "chưa có" sẽ cùng tạo hợp đồng. Nhóm đặt ràng buộc tại cơ sở dữ liệu, nơi mọi request đều phải đi qua:

- **Tạo hợp đồng.** Partial unique index từ chối hợp đồng hiệu lực thứ hai của cùng một phòng. Middleware lỗi chuyển lỗi trùng khóa thành mã 409. Việc tạo hợp đồng và đổi trạng thái phòng nằm trong một transaction, nên hoặc cả hai cùng được ghi, hoặc không thay đổi nào được ghi [11].
- **Phát hành hóa đơn.** Unique index trên cặp phòng và kỳ ngăn hóa đơn trùng; toàn bộ hóa đơn của kỳ được ghi trong một transaction.
- **Ghi nhận thu tiền.** Thao tác `findOneAndUpdate` với điều kiện `status: 'unpaid'` gộp bước kiểm tra và bước cập nhật làm một. Do thao tác trên một tài liệu trong MongoDB là nguyên tử [11], chỉ một request có thể chuyển hóa đơn sang trạng thái đã thu.

Kiểm thử đồng thời đã chứng tỏ sự cần thiết của cách làm này. Ở phiên bản đầu, thao tác thu tiền được viết theo hai bước đọc rồi ghi; khi gửi 5 request cùng lúc, 4 request báo thành công. Một lỗi cùng loại cho phép một người thuê ký hợp đồng ở hai phòng. Cả hai lỗi đã được sửa và có ca kiểm thử tương ứng để tránh tái diễn.

# 7. Giao diện người dùng

Giao diện dựa trên hai vật quen thuộc của nhà trọ: biển số phòng và mặt đồng hồ công tơ, được xây dựng thành hai component `RoomPlate` và `Odometer` dùng lại ở nhiều màn hình. Màu sắc có ý nghĩa cố định trong toàn ứng dụng: vàng cho điện, xanh dương cho nước, đỏ cho khoản nợ, xanh lá cho khoản đã thu. Trạng thái luôn đi kèm chữ để người khó phân biệt màu vẫn đọc được.

![Dashboard chủ trọ](screenshots/03-dashboard.png)

*Hình 6. Dashboard của chủ trọ: tiền còn phải thu, các phòng nợ lâu nhất và tỷ lệ lấp đầy từng dãy*

Các trang có dữ liệu đều xử lý đủ ba trạng thái: đang tải, không có dữ liệu và lỗi kèm nút thử lại. Trên điện thoại, bảng dữ liệu chuyển thành danh sách thẻ hoặc cuộn ngang trong khung riêng. Bảng điện nước hỗ trợ phím Enter và phím mũi tên để chuyển ô, giúp nhập liên tục mà không cần chuột.

| ![Dashboard chế độ tối](screenshots/04-dashboard-toi.png) | ![Phòng của người thuê trên điện thoại](screenshots/11-nguoi-thue-dien-thoai.png) |
|---|---|

*Hình 7. Dashboard ở chế độ tối (trái) và trang của người thuê trên màn hình điện thoại rộng 390 px (phải)*

# 8. Kiểm thử

| Loại kiểm thử | Công cụ | Kết quả |
|---|---|---|
| Unit test phần tính tiền | `node:test` | 20/20 ca đạt |
| Kiểm thử API | Script gọi API trên server đang chạy | 73/73 ca đạt |
| Kiểm tra kiểu và đóng gói | `tsc`, `vite build` | Không có lỗi |
| Kiểm tra bố cục giao diện | Chromium điều khiển qua Playwright | 27 trang, 5 kích thước màn hình, 2 chế độ sáng tối; không trang nào tràn ngang |

*Bảng 8. Tổng hợp kết quả kiểm thử*

Unit test bao gồm ví dụ tính tay: tiền phòng 3.000.000 đồng, 65 kWh điện giá 3.500 đồng, 5 m³ nước giá 25.000 đồng và phí dịch vụ 150.000 đồng cho tổng 3.502.500 đồng. Phần giá bậc thang được kiểm tra tại ranh giới các bậc của cả hai biểu giá, nơi dễ xảy ra sai lệch một đơn vị.

Kiểm thử API gồm năm nhóm: xác thực (token thiếu, hết hạn, bị sửa chữ ký), phân quyền (truy cập hóa đơn và phòng của người khác), nghiệp vụ (chỉ số giảm, phát hành hai lần, chuyển sai thứ tự trạng thái), bảo mật (NoSQL injection, tự gán vai trò, file giả ảnh) và đồng thời. Nhóm đồng thời gửi 2 request tạo hợp đồng cho cùng một phòng, 5 request thu tiền cho cùng một hóa đơn và 3 request phát hành cho cùng một kỳ; trong mỗi trường hợp, đúng một request thành công.

Kiểm tra bố cục phát hiện hai lỗi đã được khắc phục: nội dung dành cho trình đọc màn hình làm trang bị kéo rộng trên màn hình hẹp, và bảng hóa đơn bị cắt cột bên phải ở bề rộng 768–1024 px.

# 9. Phân công và kết luận

## 9.1. Phân công công việc

| Thành viên | MSSV | Phụ trách | Đóng góp |
|---|---|---|---|
| Nguyễn Đức Khoa | B25DCTV036 | Xác thực, phân quyền, trang khách tìm phòng và liên hệ | 25% |
| Đỗ Tôn A | B25DCTV001 | Dãy trọ, phòng, người thuê, hợp đồng | 25% |
| Phạm Duy Thịnh | B25DCTV072 | Điện nước, hóa đơn, điện bậc thang, PDF, email, Redux | 25% |
| Kiều Trung Thành | B25DCTV068 | Dashboard và thống kê, yêu cầu sửa chữa, upload ảnh, trang người thuê | 25% |

*Bảng 9. Phân công và tỷ lệ đóng góp của các thành viên*

## 9.2. Kết quả và hạn chế

Rentora đã đáp ứng các yêu cầu chung, yêu cầu riêng của Đề 4 và bốn chức năng nâng cao, đồng thời được triển khai trên môi trường trực tuyến. Kinh nghiệm chính nhóm rút ra là một chức năng chạy đúng khi thao tác tuần tự vẫn có thể sai khi có request đồng thời, và ràng buộc toàn vẹn nên được đặt ở cơ sở dữ liệu thay vì chỉ kiểm tra trong mã ứng dụng.

Sản phẩm còn các hạn chế sau:

- **Biểu giá điện khai báo trong mã nguồn.** Khi Nhà nước ban hành biểu giá mới, nhóm phải bổ sung vào mã và triển khai lại; chủ trọ chưa tự cập nhật được.
- **Email trên bản trực tuyến chỉ xem trước được nội dung**, do gói miễn phí của Render chặn các cổng SMTP 25, 465 và 587 [1]. Khi chạy trên máy cá nhân, email được gửi tới hộp thư thử nghiệm.
- **Ảnh tải lên không được lưu lâu dài** trên bản trực tuyến, vì hệ thống file của gói miễn phí bị xóa mỗi lần dịch vụ khởi động lại [1].
- **Chưa có kiểm thử tự động cho các luồng thao tác trên giao diện**; các luồng này được kiểm tra thủ công.
- **Chưa hỗ trợ thanh toán trực tuyến**; chủ trọ tự xác nhận đã thu. Mỗi hợp đồng chỉ có một người đứng tên.

## 9.3. Hướng phát triển

Ưu tiên trước hết là chuyển biểu giá điện vào cơ sở dữ liệu để cập nhật được mà không cần triển khai lại. Tiếp theo, nhóm dự kiến chuyển ảnh sang dịch vụ lưu trữ đối tượng, bổ sung mã QR chuyển khoản trên hóa đơn, thông báo khi có hóa đơn mới hoặc hợp đồng sắp hết hạn, và viết kiểm thử tự động cho các luồng chính trên giao diện.

# Tài liệu tham khảo

[1] Render, "Deploy for Free", Render Docs. https://render.com/docs/free

[2] R. T. Fielding, "Architectural Styles and the Design of Network-based Software Architectures", luận án tiến sĩ, University of California, Irvine, 2000. https://ics.uci.edu/~fielding/pubs/dissertation/top.htm

[3] MongoDB, "Data Modeling in MongoDB", Database Manual. https://www.mongodb.com/docs/manual/data-modeling/

[4] MongoDB, "Partial Indexes", Database Manual. https://www.mongodb.com/docs/manual/core/index-partial/

[5] R. Fielding, M. Nottingham, J. Reschke, "HTTP Semantics", RFC 9110, IETF, 2022. https://www.rfc-editor.org/rfc/rfc9110

[6] M. Jones, J. Bradley, N. Sakimura, "JSON Web Token (JWT)", RFC 7519, IETF, 2015. https://www.rfc-editor.org/rfc/rfc7519

[7] N. Provos, D. Mazières, "A Future-Adaptable Password Scheme", USENIX Annual Technical Conference, 1999. https://www.usenix.org/legacy/events/usenix99/provos.html

[8] OWASP, "A01 Broken Access Control", OWASP Top 10:2025. https://owasp.org/Top10/2025/A01_2025-Broken_Access_Control/

[9] React, "Passing Data Deeply with Context". https://react.dev/learn/passing-data-deeply-with-context

[10] Redux, "Redux FAQ: General". https://redux.js.org/faq/general

[11] MongoDB, "Transactions", Database Manual. https://www.mongodb.com/docs/manual/core/transactions/

[12] Bộ Công Thương, Quyết định số 2892/QĐ-BCT ngày 31/10/2026 quy định về giá bán điện. Dẫn theo LuatVietnam. https://luatvietnam.vn/linh-vuc-khac/cach-tinh-tien-dien-sinh-hoat-theo-bieu-gia-5-bac-tu-01-11-2026-883-115111-article.html
