# 1. Giới thiệu đề tài

Nhóm 7 thực hiện Đề 4: Quản lý nhà trọ. Sản phẩm là ứng dụng web **Rentora**, dành cho chủ trọ nhỏ ở 12 quận nội thành Hà Nội và những người đang tìm phòng thuê: người đi làm, gia đình trẻ, sinh viên. Khách tìm phòng theo khu vực, tên đường hoặc tên nhà trọ. Nhiều người chọn chỗ ở theo trường học của mình hoặc của con, nên mỗi dãy trọ ghi thêm các trường đại học gần đó kèm khoảng cách, và khách lọc được phòng theo trường.

Phần lớn chủ trọ quy mô vài chục phòng hiện quản lý bằng sổ tay, bảng Excel và tin nhắn Zalo. Cuối mỗi tháng họ đi ghi số công tơ từng phòng, tự bấm máy tính ra tiền điện nước, rồi nhắn từng người thuê. Cách làm này dễ sai ở ba chỗ: chép nhầm số công tơ, tính nhầm tiền khi giá điện tính theo bậc, và quên ai đã đóng ai chưa. Rentora gom ba việc đó vào một quy trình: nhập chỉ số trên một bảng, server tính và phát hành hóa đơn, chủ trọ đánh dấu đã thu, người thuê tự xem hóa đơn của mình.

Ứng dụng gồm client React viết bằng TypeScript, server Express và cơ sở dữ liệu MongoDB Atlas. Mã nguồn nằm trong repo `Nhom7_LTW_CuoiKy`, gồm hai thư mục `client` và `server`; tài liệu kỹ thuật chi tiết nằm trong thư mục `docs`.

- Ứng dụng: https://nhom7-rentora.vercel.app
- Mã nguồn: https://github.com/duythinhpham07/Nhom7_LTW_CuoiKy
- Tài khoản dùng thử, mật khẩu `123456`: chủ trọ `chutro@rentora.vn`, người thuê `nguoithue@rentora.vn`

API chạy trên gói miễn phí của Render nên ngủ khi không có ai truy cập, lần mở đầu tiên có thể phải chờ khoảng một phút.

# 2. Bài toán và mục tiêu

Đề yêu cầu một hệ thống cho ba nhóm người dùng, với các ràng buộc nghiệp vụ cụ thể:

- Hóa đơn tính ở server theo công thức: tiền phòng + (điện mới − điện cũ) × đơn giá điện + (nước mới − nước cũ) × đơn giá nước + phí dịch vụ.
- Từ chối chỉ số mới nhỏ hơn chỉ số cũ và báo lỗi tại đúng dòng.
- Mỗi phòng chỉ có một hóa đơn mỗi tháng; không tạo hợp đồng mới cho phòng đang có hợp đồng.
- Người thuê gọi API hóa đơn của phòng khác phải nhận mã 403.

Nhóm đặt thêm mục tiêu: các ràng buộc trên phải đúng cả khi nhiều request đến cùng lúc, không chỉ đúng khi bấm từng nút một. Ngoài phần bắt buộc, nhóm làm đủ bốn mục nâng cao: xuất PDF, giá điện bậc thang, email nhắc nợ và biểu đồ doanh thu 12 tháng.

# 3. Vai trò và chức năng

| Vai trò | Chức năng |
|---|---|
| Khách (chưa đăng nhập) | Xem phòng trống; tìm theo khu vực, tên đường, tên nhà trọ hoặc tên trường, kể cả viết tắt như NEU, PTIT; lọc theo khu vực, trường gần, giá, diện tích, tiện ích; xem ảnh và ước tính tiền điện nước hằng tháng; để lại tên, số điện thoại, ngày muốn xem phòng; đăng ký tài khoản |
| Chủ trọ | Quản lý dãy trọ và phòng (3 trạng thái: Trống, Đang thuê, Đang sửa); quản lý người thuê; tạo, gia hạn, kết thúc hợp đồng; nhập chỉ số điện nước theo tháng; phát hành hóa đơn, ghi nhận đã thu, hoàn tác, gửi email nhắc nợ; xử lý yêu cầu sửa chữa; xem liên hệ của khách; xem dashboard doanh thu và công nợ |
| Người thuê | Xem phòng và hợp đồng của mình; xem danh sách hóa đơn, chi tiết từng khoản, tải PDF; gửi yêu cầu sửa chữa kèm ảnh và theo dõi qua ba bước Mới, Đang xử lý, Xong |

*Bảng 1. Vai trò và chức năng*

![Trang tìm phòng cho khách](screenshots/01-trang-chu.png)

*Hình 1. Trang tìm phòng của khách: ô tìm kiếm theo khu vực, tên đường hoặc trường, các trường đang có phòng trống ở gần, và mặt tiền dãy trọ với ô cửa sáng là phòng còn trống; bấm biển hiệu để đổi sang dãy khác*

# 4. Kiến trúc hệ thống

![Sơ đồ kiến trúc client, server và cơ sở dữ liệu](diagrams/kien-truc.svg)

*Hình 2. Kiến trúc hệ thống. Mũi tên nét đứt là đường đi của lỗi về middleware lỗi*

Hệ thống gồm ba phần tách rời. Trình duyệt chạy ứng dụng React một trang (SPA), chỉ trao đổi với server qua REST API dạng JSON, kèm token JWT trong header `Authorization`. Server Express xử lý nghiệp vụ, đọc ghi MongoDB qua Mongoose, ngoài ra tạo file PDF bằng PDFKit, gửi email bằng Nodemailer và lưu ảnh tải lên bằng Multer. Bản trực tuyến đặt client trên Vercel, server trên Render, database trên MongoDB Atlas.

Server chia theo tầng. **Router** khai báo đường dẫn và các middleware: `requireAuth` giải mã JWT, `requireRole` kiểm tra vai trò, `validateBody` kiểm tra dữ liệu bằng Zod. **Controller** nhận request, kiểm tra người gọi có sở hữu tài nguyên không, gọi model và service. **Service** chứa nghiệp vụ không phụ thuộc HTTP; quan trọng nhất là `services/billing.ts`, nơi tính hóa đơn. Mọi lỗi đều chuyển về **middleware lỗi** `middleware/error.ts`, nơi đổi chúng thành mã HTTP và phản hồi dạng `{ message, errors }`.

Luồng chính của ứng dụng đi từ công tơ tới hóa đơn: chủ trọ mở bảng Điện nước, server trả mỗi phòng đang thuê một dòng với số cũ lấy từ kỳ trước; chủ trọ nhập số mới và lưu; server kiểm tra từng dòng, có dòng sai thì không lưu dòng nào và trả lỗi theo mã phòng; lưu xong, chủ trọ bấm phát hành, server tính tiền từng phòng và tạo hóa đơn trong một transaction.

# 5. Cấu trúc thư mục

| Thư mục | Nội dung |
|---|---|
| `client/src/components` | 46 component: `ui` (nút, ô nhập, modal, phân trang, biển số phòng, đồng hồ công tơ...), `layout`, `owner`, `rooms`, `shared`, `contracts` (các bước tạo hợp đồng), `readings` (bảng điện nước) |
| `client/src/pages` | Trang theo vai trò: `public`, `auth`, `owner`, `tenant`, `shared` |
| `client/src/context` | `AuthContext`, `ThemeContext` |
| `client/src/store` | Redux Toolkit: `readingsSlice`, `invoicesSlice` |
| `client/src/hooks` | 8 custom hook |
| `client/src/lib` | Gọi API, kiểu dữ liệu, định dạng tiền và ngày |
| `server/src/routes`, `controllers`, `services`, `models`, `validators`, `middleware`, `utils` | Các tầng của server |
| `server/scripts` | Seed dữ liệu, chạy thử với MongoDB trong bộ nhớ, kiểm thử API |
| `server/tests` | Unit test tính tiền |
| `docs` | Tài liệu kỹ thuật, kịch bản demo, ôn tập bảo vệ |

*Bảng 2. Cấu trúc thư mục chính*

# 6. Định tuyến phía client

Route khai báo trong `client/src/router.tsx` bằng `createBrowserRouter`, mỗi trang được tải lười (lazy) để file JavaScript ban đầu nhỏ.

![Sơ đồ route của ứng dụng React](diagrams/route.svg)

*Hình 3. Sơ đồ route. Mỗi nhánh có một layout chung, trang con hiển thị tại `Outlet` của layout đó*

`ProtectedRoute` dùng `Navigate`: chưa đăng nhập thì chuyển tới trang đăng nhập kèm địa chỉ đang mở để đăng nhập xong quay lại đúng chỗ; sai vai trò thì chuyển tới trang Không có quyền. Thanh bên dùng `NavLink` để tô sáng mục đang mở. Các trang chi tiết lấy mã từ URL bằng `useParams`. Tạo hợp đồng xong, ứng dụng gọi `useNavigate` để chuyển sang trang chi tiết hợp đồng vừa tạo. Bảo vệ route ở client chỉ để điều hướng cho tiện; quyết định cuối cùng nằm ở server.

# 7. Thiết kế cơ sở dữ liệu

Database có 8 collection liên kết với nhau bằng ObjectId.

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

*Bảng 3. Các collection*

Nhóm dùng **tham chiếu** cho thực thể có vòng đời riêng: một phòng tồn tại qua nhiều hợp đồng, một người thuê có thể ký nhiều hợp đồng qua các năm. Nhóm dùng **nhúng** cho dữ liệu chỉ có nghĩa bên trong tài liệu cha. Các dòng tiền của hóa đơn được nhúng và lưu luôn số lượng, đơn giá, thành tiền tại thời điểm phát hành; nhờ vậy khi chủ trọ tăng giá điện, hóa đơn tháng trước vẫn giữ nguyên số tiền đã gửi người thuê. Lịch sử trạng thái của yêu cầu sửa chữa cũng được nhúng, và danh sách trường gần dãy trọ (`nearSchools`, mỗi phần tử gồm tên trường và khoảng cách tính bằng mét) cũng vậy, vì khoảng cách chỉ có nghĩa với đúng dãy đó. Trường `owner` được lặp ở mọi collection nghiệp vụ, để mọi truy vấn của chủ trọ lọc thẳng bằng index và việc kiểm tra quyền chỉ cần so một trường.

Các index giữ toàn vẹn dữ liệu:

| Index | Bảo đảm |
|---|---|
| `invoices { room, period }` unique | Mỗi phòng một hóa đơn mỗi tháng |
| `contracts { room }` unique, chỉ áp dụng khi `status: 'active'` | Mỗi phòng một hợp đồng hiệu lực; hợp đồng đã kết thúc không bị tính |
| `contracts { tenant }` unique, chỉ khi `status: 'active'` | Một người thuê không đang thuê hai phòng |
| `meterreadings { room, period }` unique | Một bộ chỉ số mỗi phòng mỗi kỳ |
| `rooms { property, code }` unique | Không có hai phòng trùng mã trong một dãy |
| `users { email }`, `{ phone }` unique | Không trùng tài khoản |

*Bảng 4. Index ràng buộc dữ liệu*

Truy vấn dùng các toán tử `$regex` (tìm theo tên dãy, địa chỉ, tên trường; từ khóa được escape trước), `$gte`/`$lte` (khoảng giá, diện tích, hợp đồng sắp hết hạn), `$in` (lọc nhiều trạng thái, lọc phòng gần các trường đã chọn), `$all` (phòng có đủ các tiện ích). Phân trang làm ở server: hàm `getPaging` chặn `limit` tối đa và đưa `page` không hợp lệ về 1; danh sách hóa đơn dùng `$facet` để trong một truy vấn vừa lấy trang hiện tại vừa đếm tổng.

Hai thống kê chính dùng Aggregation Pipeline. **Doanh thu 12 tháng** (`statsController.revenue`): `$match` hóa đơn của chủ trọ trong 12 kỳ → `$unwind` từng khoản → `$group` theo kỳ, dùng `$cond` tách tiền phòng, điện, nước, dịch vụ và phần đã thu → `$sort`; tháng không có hóa đơn được điền 0. **Phòng nợ tiền** (`statsController.debtors`): `$match` hóa đơn chưa thu → `$group` theo phòng (tổng nợ, số tháng nợ, hạn sớm nhất) → `$lookup` sang phòng và người thuê.

# 8. API

Server có 12 nhóm endpoint dưới `/api`, thêm một endpoint `/health` để kiểm tra server còn chạy. Bảng dưới liệt kê những endpoint gắn với nghiệp vụ chính; danh sách đầy đủ ở `docs/API_DOCUMENTATION.md`.

| Method và đường dẫn | Ai gọi | Mô tả | Mã lỗi chính |
|---|---|---|---|
| `POST /auth/login` | Khách | Đăng nhập, trả token | 400, 401, 429 |
| `GET /listings` | Khách | Phòng trống, lọc và phân trang | |
| `POST /leads` | Khách | Để lại liên hệ | 400, 429 |
| `POST /contracts` | Chủ trọ | Tạo hợp đồng, phòng chuyển sang Đang thuê | 400, 409 |
| `PATCH /contracts/:id/end` | Chủ trọ | Kết thúc, phòng về Trống | 409 nếu còn nợ |
| `GET /readings?period=` | Chủ trọ | Bảng nhập chỉ số của kỳ | |
| `POST /readings/bulk` | Chủ trọ | Lưu cả bảng, lỗi theo từng phòng | 400 |
| `POST /invoices/generate` | Chủ trọ | Phát hành hóa đơn cả kỳ | 400, 409 |
| `PATCH /invoices/:id/pay` | Chủ trọ | Ghi nhận đã thu | 409 nếu đã thu |
| `GET /invoices/:id` và `/pdf` | Chủ trọ, người thuê | Chi tiết và file PDF | 403 nếu không phải của mình |
| `POST /requests` | Người thuê | Gửi yêu cầu sửa chữa | 400, 403 |
| `PATCH /requests/:id/status` | Chủ trọ | Chuyển bước, chỉ theo thứ tự | 409 nếu nhảy bước |
| `GET /stats/revenue`, `/stats/debtors` | Chủ trọ | Thống kê bằng aggregation | |

*Bảng 5. Một số endpoint chính*

Mã trạng thái dùng thống nhất: 200 đọc, sửa thành công; 201 tạo mới; 400 dữ liệu sai; 401 chưa đăng nhập hoặc token hết hạn; 403 không có quyền; 404 không tìm thấy; 409 xung đột nghiệp vụ; 413 ảnh quá cỡ; 429 gửi quá nhiều lần.

# 9. Ma trận phân quyền

| Tài nguyên | Khách | Người thuê | Chủ trọ |
|---|---|---|---|
| Phòng trống, gửi liên hệ | Có | Có | Có |
| Dãy trọ, phòng, người thuê | | | Của mình |
| Hợp đồng | | Xem của mình | Tạo, sửa, kết thúc của mình |
| Chỉ số điện nước | | | Của mình |
| Hóa đơn | | Xem, tải PDF của mình | Phát hành, thu, nhắc, hủy của mình |
| Yêu cầu sửa chữa | | Gửi, xem, rút của mình | Chuyển trạng thái ở dãy mình |
| Thống kê | | | Của mình |

*Bảng 6. Ma trận phân quyền*

Quyền được kiểm tra ở ba lớp. `requireAuth` giải mã token rồi đọc lại người dùng từ database, nên tài khoản bị xóa mất quyền ngay dù token còn hạn. `requireRole` chặn sai vai trò. Trong controller, mỗi truy cập theo mã tài nguyên đều so trường `owner` hoặc `tenant` với người đang gọi; chủ trọ A biết mã phòng của chủ trọ B vẫn nhận 403.

# 10. Giải thích lựa chọn kỹ thuật

- **TypeScript ở cả hai phía**: lỗi gọi sai trường, sai kiểu bị phát hiện lúc build. Kiểu dữ liệu của hóa đơn, hợp đồng khai báo một lần và dùng lại ở mọi trang.
- **Zod để kiểm tra dữ liệu ở server**: một schema vừa kiểm tra kiểu, giới hạn, vừa bỏ các trường không khai báo. Người dùng gửi kèm `role` hay `owner` trong body không có tác dụng.
- **JWT trong header, hạn 1 ngày, mật khẩu băm bằng bcrypt** (10 vòng). Payload chỉ chứa mã người dùng và vai trò. Token lưu ở localStorage vì client và API khác tên miền; rủi ro XSS được giảm bằng việc React tự escape mọi chuỗi và ứng dụng không render HTML thô.
- **MongoDB Atlas**: chạy dạng replica set nên dùng được transaction. Môi trường chạy thử dùng `mongodb-memory-server` cũng ở dạng replica set, để giảng viên chạy được ngay mà không cần cài MongoDB.
- **Bảo mật bổ sung**: `helmet` đặt các header bảo mật; giới hạn 30 lần đăng nhập mỗi 15 phút cho mỗi IP; ảnh tải lên được kiểm tra magic bytes, nên file chữ đổi đuôi thành `.jpg` bị từ chối.

# 11. Context API và Redux Toolkit

**Context** dùng cho dữ liệu nhiều nơi cần đọc nhưng ít khi đổi. `AuthContext` giữ người dùng hiện tại, hàm `login`, `logout`, và tự đăng xuất khi API trả 401. `ThemeContext` giữ chế độ sáng, tối hoặc theo hệ thống, lưu vào localStorage.

**Redux Toolkit** dùng cho hai màn hình có nhiều thao tác cùng sửa một dữ liệu. `readingsSlice` quản lý bảng điện nước: các dòng, số đang gõ của từng ô, lỗi theo dòng, trạng thái lưu và phát hành. Thao tác bất đồng bộ (`fetchSheet`, `saveSheet`, `generateFromSheet`) viết bằng `createAsyncThunk`; khi server trả lỗi 400, reducer đưa lỗi vào đúng mã phòng để ô đó tô đỏ. `createSelector` tính tổng kWh, số phòng đã nhập mà không tính lại ở mỗi lần render. `invoicesSlice` quản lý danh sách hóa đơn, bộ lọc, thu tiền và hoàn tác. Store tạo bằng `configureStore`; trang đọc bằng `useSelector` và gửi action bằng `useDispatch` (qua hai hook có kiểu `useAppSelector`, `useAppDispatch`).

**State cục bộ** (`useState`) dùng cho form, modal đang mở, bước của wizard tạo hợp đồng: chỉ một component cần nên không đưa lên store.

![Bảng nhập chỉ số điện nước](screenshots/06-nhap-dien-nuoc.png)

*Hình 4. Bảng nhập chỉ số điện nước. Dòng P102 nhập số nhỏ hơn số cũ nên bị tô đỏ ngay tại ô, thanh dưới báo "1 phòng có số chưa hợp lệ"*

# 12. Các custom hook

| Hook | Chức năng | Dọn dẹp |
|---|---|---|
| `useFetch` | Gọi GET, trả `data`, `loading`, `error`, `refetch` | Hủy request cũ bằng `AbortController` khi tham số đổi hoặc rời trang |
| `useDebounce` | Trì hoãn giá trị ô tìm kiếm 300–400 ms tùy trang | `clearTimeout` |
| `useUnsavedChanges` | Chặn rời trang khi bảng điện nước hoặc form hợp đồng chưa lưu | Gỡ listener `beforeunload` |
| `useLocalStorage` | State đồng bộ với localStorage | |
| `useMediaQuery` | Theo dõi chế độ sáng tối của hệ điều hành | Gỡ listener |
| `useOnClickOutside` | Đóng menu tài khoản khi bấm ra ngoài | Gỡ listener |
| `useDocumentTitle` | Đặt tiêu đề tab theo trang | Trả lại tiêu đề cũ |
| `useFormFields` | Giữ giá trị form đăng ký và form hẹn xem phòng, báo lỗi khi rời ô | |

*Bảng 7. Custom hook*

`useFetch` giải quyết một lỗi hay gặp: người dùng đổi bộ lọc liên tục, request của bộ lọc cũ về chậm hơn request mới và ghi đè kết quả. Nhờ hủy request cũ trong hàm dọn dẹp của `useEffect`, chỉ kết quả của lần lọc cuối được hiển thị.

# 13. Nghiệp vụ khó: hợp đồng, điện nước, hóa đơn

**Tính tiền ở server.** Client không gửi số tiền nào. Khi phát hành, server lấy chỉ số từ database, giá thuê từ hợp đồng, giá điện nước và phí dịch vụ từ dãy trọ, rồi gọi `buildInvoiceLines` (`server/src/services/billing.ts`). Với dãy tính điện bậc thang, `calcTieredElectric` trừ số kWh lần lượt qua sáu bậc (50, 50, 100, 100, 100 kWh và phần còn lại), mỗi bậc nhân giá riêng; phòng đông người được nhân định mức mỗi bậc. Tiền luôn là số nguyên đồng.

**Hạn đóng tiền.** Hạn đóng là ngày đóng tiền của dãy trọ trong tháng sau kỳ hóa đơn. Nếu chủ trọ phát hành muộn, `dueDateFor` lùi hạn để người thuê có ít nhất 5 ngày kể từ ngày phát hành, tránh trường hợp hóa đơn vừa gửi đã quá hạn.

![Chi tiết hóa đơn tính điện bậc thang](screenshots/08-chi-tiet-hoa-don.png)

*Hình 5. Hóa đơn của dãy tính điện bậc thang: 130 kWh được tách thành ba bậc 50, 50 và 30 kWh, mỗi bậc một đơn giá*

**Số cũ không lấy từ client.** Bảng điện nước lấy số cũ từ kỳ trước, hoặc từ chỉ số bàn giao nếu là tháng đầu của hợp đồng. Server kiểm tra từng dòng: số mới phải là số, không âm, không nhỏ hơn số cũ, mức tiêu thụ không vượt 3.000 kWh hoặc 300 m³ (chặn gõ thừa chữ số), phòng phải thuộc chủ trọ và đang có hợp đồng, kỳ đó chưa phát hành hóa đơn. Có dòng sai thì không lưu dòng nào và trả `{ errors: { <mã phòng>: { electricNew: "Nhỏ hơn số cũ (6175)" } } }`.

**Chống trùng khi nhiều request đến cùng lúc.** Cách "đọc xem phòng có hợp đồng chưa, chưa có thì tạo" có khe hở: hai request cùng đọc thấy "chưa có" rồi cùng tạo. Nhóm đặt chốt chặn ở database:

- Hợp đồng: partial unique index chỉ áp dụng cho hợp đồng `active`. Request đến sau nhận lỗi trùng khóa, middleware đổi thành 409 "Phòng này đã có hợp đồng đang hiệu lực". Tạo hợp đồng và đổi phòng sang Đang thuê nằm trong một transaction, một bước lỗi thì cả hai cùng hủy.
- Hóa đơn: unique `{ room, period }`; cả kỳ được ghi trong một transaction nên không có trường hợp phát hành dở dang.
- Thu tiền: `findOneAndUpdate({ _id, status: 'unpaid' }, { status: 'paid' })`. Điều kiện và cập nhật là một thao tác nguyên tử, bấm nhiều lần cũng chỉ ghi nhận một lần.

Khi viết test gửi request đồng thời, nhóm phát hiện phiên bản đầu dùng cách đọc rồi ghi cho thao tác thu tiền: gửi 5 request cùng lúc thì 4 request thành công. Lỗi tương tự cho phép một người thuê ký hai phòng cùng lúc. Cả hai đã được sửa bằng cách trên và có test giữ lại.

# 14. Giao diện

Nhận diện của Rentora lấy từ hai vật quen thuộc trong nhà trọ Việt Nam: **biển số phòng** màu xanh gắn trên cửa và **mặt đồng hồ công tơ** với các ô số. Hai vật này thành hai component `RoomPlate` và `Odometer`, dùng lại ở danh sách phòng, bảng điện nước, hóa đơn. Màu mang nghĩa cố định trong toàn ứng dụng: vàng là điện, xanh dương là nước, đỏ là nợ, xanh lá là đã thu; trạng thái luôn có chữ đi kèm chứ không chỉ dựa vào màu. Font Be Vietnam Pro hiển thị đủ dấu tiếng Việt và được nhúng cả vào file PDF.

![Dashboard chủ trọ](screenshots/03-dashboard.png)

*Hình 6. Dashboard chủ trọ: số tiền còn phải thu, danh sách phòng nợ lâu nhất, tỷ lệ lấp đầy từng dãy*

Chế độ tối có bảng màu riêng, không đảo màu tự động. Mọi trang có trạng thái đang tải (khung xương), trống (kèm hướng dẫn việc tiếp theo) và lỗi (kèm nút thử lại). Trên điện thoại, bảng dữ liệu chuyển thành danh sách thẻ hoặc cuộn ngang trong khung riêng. Ô nhập đều có nhãn, có viền khi focus bằng bàn phím; bảng điện nước cho phép Enter và phím mũi tên để đi giữa các ô.

| ![Dashboard chế độ tối](screenshots/04-dashboard-toi.png) | ![Phòng của người thuê trên điện thoại](screenshots/11-nguoi-thue-dien-thoai.png) |
|---|---|

*Hình 7. Bên trái: dashboard ở chế độ tối. Bên phải: trang Phòng của tôi của người thuê trên màn hình 390px*

# 15. Kiểm thử

| Loại | Công cụ | Kết quả |
|---|---|---|
| Unit test tính tiền | `node:test` (`npm test`) | 18/18 đạt |
| Kiểm thử API | script gọi API thật (`npm run test:api`) | 73/73 đạt |
| Kiểm tra kiểu và build | `tsc`, `vite build` | không lỗi |
| Giao diện | Trình duyệt Chromium qua Playwright | 27 trang × 5 kích thước màn hình × 2 chế độ sáng tối, không trang nào tràn ngang |

*Bảng 8. Tổng hợp kiểm thử*

Unit test có đúng ví dụ tính tay: tiền phòng 3.000.000đ, điện 120 → 185 với giá 3.500đ/kWh, nước 20 → 25 với giá 25.000đ/m³, phí dịch vụ 150.000đ, tổng 3.502.500đ. Điện bậc thang được kiểm tra tại mọi ranh giới bậc: 50, 51, 100, 101, 200, 300, 400, 401 kWh.

Bộ test API chia nhóm: xác thực (sai mật khẩu, thiếu token, token bị sửa chữ ký, token hết hạn), phân quyền (người thuê mở hóa đơn phòng khác nhận 403, chủ trọ A mở phòng của chủ trọ B nhận 403), nghiệp vụ (chỉ số nhỏ hơn cũ, phát hành hai lần, nhảy bước sửa chữa), bảo mật (NoSQL injection, đăng ký vai trò admin, ký tự regex, file giả ảnh, ảnh quá cỡ) và đồng thời. Nhóm đồng thời gửi 2 request tạo hợp đồng cùng phòng, 5 request thu tiền cùng hóa đơn, 3 request phát hành cùng kỳ; mỗi trường hợp đúng một request thành công.

Kiểm tra giao diện tìm ra hai lỗi đã sửa: ở màn hình hẹp, chữ dành cho trình đọc màn hình trong bảng thoát khỏi khung cuộn và kéo rộng cả trang; ở màn hình 768–1024px, bảng hóa đơn bị cắt mất cột bên phải.

# 16. Phân công

| Thành viên | MSSV | Phụ trách | Đóng góp |
|---|---|---|---|
| Nguyễn Đức Khoa | B25DCTV036 | Xác thực, phân quyền, trang khách tìm phòng và liên hệ | 25% |
| Đỗ Tôn A | B25DCTV001 | Dãy trọ, phòng, người thuê, hợp đồng | 25% |
| Phạm Duy Thịnh | B25DCTV072 | Điện nước, hóa đơn, điện bậc thang, PDF, email, Redux | 25% |
| Kiều Trung Thành | B25DCTV068 | Dashboard và thống kê, yêu cầu sửa chữa, upload ảnh, trang người thuê | 25% |

*Bảng 9. Phân công nhóm và tỷ lệ đóng góp*

# 17. Kết luận, hạn chế và hướng phát triển

Rentora đáp ứng chín nhóm yêu cầu chung, toàn bộ yêu cầu riêng của Đề 4 và bốn mục nâng cao. Điều nhóm rút ra rõ nhất là khoảng cách giữa "chạy đúng khi bấm thử" và "đúng khi có nhiều request cùng lúc": hai lỗi thu tiền và ký hợp đồng chỉ lộ ra khi viết test gửi request song song, và cách sửa đúng là đặt ràng buộc ở database chứ không thêm kiểm tra ở code.

Hạn chế còn lại:

- Chưa có bộ kiểm thử giao diện tự động; các luồng giao diện mới được kiểm tra thủ công.
- Ảnh người dùng tải lên lưu trên ổ đĩa server, sẽ mất khi Render khởi động lại.
- Bản trực tuyến chỉ xem trước được email nhắc nợ vì Render chặn cổng gửi mail ở gói miễn phí.
- Chưa có thanh toán trực tuyến; chủ trọ tự bấm "Đã thu".
- Mỗi hợp đồng một người đứng tên; bảng giá điện bậc thang cố định, chủ trọ chưa tự cấu hình được.

Hướng phát triển: chuyển ảnh sang dịch vụ lưu trữ như Cloudinary; thêm mã QR chuyển khoản theo chuẩn VietQR trên hóa đơn; thông báo trong ứng dụng khi có hóa đơn mới hoặc hợp đồng sắp hết hạn; viết bộ kiểm thử Playwright tự động cho các luồng chính.

# Tài liệu tham khảo

1. React Documentation. https://react.dev
2. React Router Documentation. https://reactrouter.com
3. Redux Toolkit Documentation. https://redux-toolkit.js.org
4. Express Documentation. https://expressjs.com
5. Mongoose Documentation. https://mongoosejs.com
6. MongoDB Manual: Aggregation, Partial Indexes, Transactions. https://www.mongodb.com/docs/manual
7. Tailwind CSS Documentation. https://tailwindcss.com/docs
8. Zod Documentation. https://zod.dev
