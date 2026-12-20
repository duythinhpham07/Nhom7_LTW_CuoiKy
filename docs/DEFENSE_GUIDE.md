# Ôn tập bảo vệ

Mỗi câu có câu trả lời ngắn và đường dẫn tới code. Nên mở file ra đọc cùng: thầy hay yêu cầu chỉ thẳng vào dòng code chứ không chỉ nghe giải thích.

Đường dẫn viết tắt: `c/` là `client/src/`, `s/` là `server/src/`.

## A. React, component, props, state

**1. Ứng dụng có bao nhiêu component, kể vài cái tự viết?**
46 file component trong `c/components`. Dùng chung: `Button`, `Field`/`Input`, `Select`, `Modal`, `ConfirmDialog`, `Pagination`, `Segmented`, `Skeleton`, `EmptyState`/`ErrorState`. Riêng nghiệp vụ: `RoomPlate` (biển số phòng), `Odometer` (mặt công tơ), `PayDialog`, `InvoiceStatusBadge`, `RevenueChart`, `RequestTimeline`, `ImageUploader`.

**2. Props khác state thế nào? Lấy ví dụ trong code.**
Props do cha truyền xuống, component con chỉ đọc. State là dữ liệu component tự giữ và tự đổi. `InvoiceStatusBadge` nhận `invoice` và `payer` qua props, không tự đổi được. `PayDialog` giữ state `method` (tiền mặt hay chuyển khoản) vì chỉ nó cần. File: `c/components/owner/InvoiceStatusBadge.tsx`, `c/components/owner/PayDialog.tsx`.

**3. Controlled form là gì? Chỗ nào dùng?**
Giá trị ô nhập nằm trong state, ô nhập hiển thị `value={state}` và báo thay đổi qua `onChange`. Ví dụ form sửa hợp đồng trong `c/pages/owner/ContractDetailPage.tsx`: `value={form.endDate}` và `onChange={(e) => setForm({ ...form, endDate: e.target.value })}`. Nhờ vậy validate và reset form dễ, dữ liệu gửi đi luôn khớp với thứ người dùng thấy.

**4. Vì sao danh sách cần `key` và em dùng gì làm key?**
React dùng key để biết phần tử nào thêm, xóa, đổi chỗ giữa hai lần render. Dùng `_id` từ MongoDB vì nó không đổi và không trùng. Dùng chỉ số mảng làm key sẽ sai khi xóa hoặc sắp xếp lại, ví dụ ô nhập giữ nhầm giá trị của dòng khác.

**5. Sao không sửa trực tiếp state, ví dụ `form.note = 'x'`?**
React so sánh tham chiếu để biết có cần render lại không. Sửa trực tiếp thì tham chiếu không đổi, giao diện không cập nhật. Luôn tạo object mới bằng spread: `setForm({ ...form, note })`. Trong Redux Toolkit được viết kiểu "sửa trực tiếp" trong reducer vì Immer tự tạo bản sao.

## B. ES6

**6. Chỉ ra destructuring, spread, template literal, arrow function trong code.**
`const { id } = useParams()` (destructuring), `{ ...contract, ...result.contract }` (spread), `` `/quan-ly/hop-dong/${id}` `` (template literal); mọi component đều là arrow function. File `c/pages/owner/ContractDetailPage.tsx`.

**7. `map`, `filter`, `reduce` dùng ở đâu?**
Tính tổng nợ người thuê: `invoices.filter((i) => i.status === 'unpaid').reduce((s, i) => s + i.total, 0)` trong `c/pages/tenant/MyRoomPage.tsx`. Server cộng các khoản hóa đơn bằng `reduce` trong `s/services/billing.ts`.

**8. async/await xử lý lỗi thế nào?**
Client: `try { await api.patch(...) } catch (err) { toast.error(...) } finally { setBusy(false) }`. Server: controller không cần try/catch vì Express 5 tự chuyển lỗi của hàm async sang middleware lỗi `s/middleware/error.ts`.

## C. Hooks

**9. useEffect cleanup ở đâu, để làm gì?**
- `c/hooks/useFetch.ts`: `return () => controller.abort()` hủy request cũ khi tham số đổi hoặc rời trang. Không có nó, request chậm của bộ lọc cũ có thể về sau và ghi đè kết quả mới.
- `c/hooks/useDebounce.ts`: `clearTimeout`.
- `c/hooks/useMediaQuery.ts`, `c/hooks/useUnsavedChanges.ts`: gỡ event listener.

**10. Dependency array rỗng, có giá trị, không có khác nhau thế nào?**
`[]` chạy một lần sau lần render đầu. `[a, b]` chạy lại khi `a` hoặc `b` đổi. Không truyền thì chạy sau mọi lần render. `useFetch` phụ thuộc `[path, queryKey, version]`. `queryKey` là chuỗi JSON của tham số, vì object mới tạo mỗi lần render sẽ làm effect chạy liên tục.

**11. useRef dùng làm gì?**
Giữ giá trị qua các lần render mà không gây render lại, và trỏ tới phần tử DOM. Bảng điện nước giữ `Map` các ô input trong ref để Enter nhảy sang ô dòng dưới (`c/pages/owner/ReadingsPage.tsx`). `OwnerLayout` dùng ref `first` để bỏ qua lần refetch đầu.

**12. useMemo, useCallback dùng chỗ nào, có lạm dụng không?**
`useMemo` nhóm phòng theo tầng trong `c/components/rooms/Facade.tsx`; `useCallback` cho `logout` trong `AuthContext` vì hàm này được truyền vào `setUnauthorizedHandler` và nằm trong dependency của effect. Không bọc mọi thứ, chỉ khi giá trị được dùng làm dependency hoặc tính toán tốn công.

**13. Hai custom hook có ý nghĩa nhất?**
`useFetch` (gọi API, loading, error, refetch, hủy request) và `useUnsavedChanges` (chặn rời trang khi bảng điện nước còn số chưa lưu; dùng `useBlocker` của React Router cho điều hướng trong app và `beforeunload` khi đóng tab). Ngoài ra `useDebounce`, `useLocalStorage`, `useMediaQuery`, `useOnClickOutside`, `useDocumentTitle`.

**14. Debounce giải quyết vấn đề gì?**
Gõ "bách khoa" là 9 lần đổi giá trị. Không debounce thì gửi 9 request. `useDebounce(keyword, 400)` chỉ trả giá trị mới khi người dùng ngừng gõ 400 ms, nên chỉ gửi 1 request.

## D. React Router

**15. Nested route và Outlet hoạt động thế nào?**
Trong `c/router.tsx`, `/quan-ly` có `element` là `AppShell` (sidebar, header) và `children` là các trang. `AppShell` đặt `<Outlet />` ở vùng nội dung, React Router render trang con vào đúng chỗ đó. Chuyển trang thì sidebar giữ nguyên, chỉ vùng Outlet đổi.

**16. Dynamic route và useParams?**
Route `hop-dong/:id`; trong `ContractDetailPage` lấy `const { id } = useParams()` rồi gọi `/contracts/${id}`.

**17. NavLink khác Link thế nào?**
NavLink biết nó có đang khớp với URL hiện tại không, cho phép đổi class khi active. Thanh bên trong `AppShell` dùng NavLink để tô sáng mục đang mở.

**18. useNavigate sau khi lưu dùng ở đâu? Sao có `flushSync`?**
Tạo hợp đồng xong gọi `navigate(`/quan-ly/hop-dong/${id}`, { replace: true })` trong `c/pages/owner/ContractCreatePage.tsx`. Trang này có `useUnsavedChanges` chặn rời trang khi form chưa lưu. `flushSync(() => setDone(true))` buộc React cập nhật state "đã lưu" ngay, để lúc navigate chạy thì bộ chặn đã tắt, không hiện hộp thoại "bạn có muốn rời trang".

**19. Bảo vệ route thế nào?**
`c/components/layout/ProtectedRoute.tsx`: chưa đăng nhập thì `<Navigate to="/dang-nhap" state={{ from }} />`, đăng nhập xong quay lại đúng trang; sai vai trò thì về `/khong-co-quyen`. Đây chỉ là trải nghiệm người dùng. Người thuê gọi thẳng API chủ trọ vẫn bị server trả 403.

**20. Trang 404?**
Route `*` ở cả ba nhánh: ngoài trang công khai và bên trong `/quan-ly`, `/toi` (vẫn giữ sidebar).

## E. Context và Redux

**21. Context dùng cho gì?**
`AuthContext` (người dùng, login, logout, tự đăng xuất khi API trả 401) và `ThemeContext` (sáng, tối, theo hệ thống, lưu localStorage). Thư mục `c/context`.

**22. Context khác Redux Toolkit thế nào, sao dùng cả hai?**
Context truyền một giá trị xuống cây component, đổi giá trị thì mọi component đọc nó render lại. Hợp với dữ liệu ít đổi như người dùng, theme. Redux có store riêng, reducer, action, devtools, và `useSelector` chỉ render lại component khi phần dữ liệu nó chọn thay đổi. Hợp với màn hình nhiều thao tác cùng sửa một dữ liệu.

**23. Redux dùng cho nghiệp vụ nào? Chỉ ra createSlice, configureStore, useSelector, useDispatch.**
Bảng nhập điện nước (`c/store/readingsSlice.ts`) và danh sách hóa đơn (`c/store/invoicesSlice.ts`). `configureStore` trong `c/store/index.ts`. `ReadingsPage` gọi `useAppSelector(selectSheetSummary)` để lấy số phòng đã nhập, tổng kWh, và `dispatch(setDraft(...))` mỗi lần gõ, `dispatch(saveSheet())` khi lưu.

**24. createAsyncThunk làm gì?**
Bọc một hàm async, tự sinh ba action `pending`, `fulfilled`, `rejected`. Reducer bắt ba action này để bật loading, lưu dữ liệu, lưu lỗi theo dòng. Ví dụ `saveSheet` nhận lỗi 400 thì đưa `errors` của server vào state, ô sai tô đỏ.

## F. Express và REST

**25. Tổ chức server thế nào?**
`routes` (khai báo URL và middleware) → `controllers` (xử lý request) → `services` (tính tiền, PDF, email) và `models`. Mỗi tài nguyên một router: `s/routes/invoiceRoutes.ts`...

**26. Middleware là gì? Kể các middleware của dự án.**
Hàm chạy giữa lúc nhận request và lúc trả response, gọi `next()` để đi tiếp. Dự án có: `helmet` (header bảo mật), `cors`, `express.json`, `rateLimit`, `requireAuth`, `requireRole`, `validateBody`, `uploadImages`, và `errorHandler` (bốn tham số, luôn đặt cuối).

**27. Middleware lỗi tập trung làm gì?**
`s/middleware/error.ts` đổi mọi loại lỗi về một dạng `{ message, errors }` với mã HTTP đúng: `AppError` theo mã đã đặt, lỗi Zod thành 400, trùng khóa (11000) thành 409, ảnh quá cỡ thành 413. Lỗi lạ chỉ trả câu chung, không lộ stack trace.

**28. Khi nào trả 400, 401, 403, 404, 409?**
400 dữ liệu sai; 401 chưa đăng nhập hoặc token hỏng, hết hạn; 403 đã đăng nhập nhưng không có quyền; 404 không tồn tại; 409 dữ liệu đúng nhưng xung đột với trạng thái hiện tại (phòng đã có hợp đồng, hóa đơn kỳ này đã phát hành, thu tiền lần hai).

**29. Validate ở server bằng gì? Sao phải validate ở server khi client đã kiểm tra?**
Zod, schema trong `s/validators/schemas.ts`, gắn qua `validateBody`. Client kiểm tra để người dùng thấy lỗi sớm, nhưng ai cũng gửi được request thẳng bằng Postman. Zod còn bỏ các trường không khai báo, nên gửi kèm `role` hay `owner` không có tác dụng (chống mass assignment).

## G. MongoDB

**30. Có những collection nào, liên kết ra sao?**
8 collection: users, properties, rooms, contracts, meterreadings, invoices, maintenancerequests, leads. Sơ đồ ở `docs/DATABASE_DESIGN.md`. Dãy có nhiều phòng; phòng có nhiều hợp đồng theo thời gian; hợp đồng có nhiều chỉ số và hóa đơn; mỗi chỉ số sinh đúng một hóa đơn.

**31. Khi nào nhúng, khi nào tham chiếu?**
Tham chiếu cho thứ có vòng đời riêng (phòng, hợp đồng). Nhúng cho thứ chỉ có nghĩa bên trong cha và luôn đọc cùng: các dòng tiền của hóa đơn, lịch sử trạng thái yêu cầu sửa chữa.

**32. Dùng `$regex`, `$in`, `$gte` ở đâu?**
`s/controllers/listingController.ts`: `price: { $gte, $lte }`, `amenities: { $all }`, tìm tên và địa chỉ bằng `$regex` (đã escape). Lọc phòng theo nhiều trạng thái dùng `$in`. Thống kê sắp hết hạn dùng `endDate: { $gte: now, $lte: now + 30 ngày }`.

**33. Phân trang ở server làm thế nào?**
`getPaging` trong `s/utils/helpers.ts` đọc `page`, `limit`, chặn giới hạn, tính `skip`. Danh sách hóa đơn dùng `$facet` để trong một truy vấn vừa lấy trang hiện tại (`$skip`, `$limit`) vừa đếm tổng.

**34. Giải thích pipeline doanh thu 12 tháng.**
`s/controllers/statsController.ts`, hàm `revenue`: `$match` hóa đơn của chủ trọ trong 12 kỳ → `$unwind` từng khoản → `$group` theo `period`, dùng `$cond` tách tiền phòng, điện, nước, dịch vụ và phần đã thu → `$sort`. Sau đó code JS điền 0 cho tháng không có hóa đơn để biểu đồ đủ 12 cột.

**35. Giải thích pipeline phòng nợ tiền.**
Hàm `debtors`: `$match` hóa đơn `unpaid` → `$group` theo phòng (`$sum` tổng nợ, đếm số tháng, `$min` hạn sớm nhất, `$push` các kỳ) → `$lookup` sang rooms và users để lấy mã phòng, tên người thuê.

**36. Index nào quan trọng nhất?**
- `{ room, period }` unique trên invoices: mỗi phòng một hóa đơn mỗi tháng.
- `{ room }` unique có điều kiện `status: 'active'` trên contracts: mỗi phòng một hợp đồng hiệu lực.
- `{ property, code }` unique trên rooms.

## H. Bảo mật

**37. JWT được tạo và kiểm tra ở đâu? Payload chứa gì?**
`s/middleware/auth.ts`. `signToken` ký `{ sub, role }` bằng `JWT_SECRET` trong `.env`, hạn `JWT_EXPIRES_IN`. `requireAuth` đọc header `Bearer`, `jwt.verify`, rồi đọc lại user từ DB. Payload không chứa email hay mật khẩu vì JWT chỉ mã hóa base64, ai cũng đọc được.

**38. Token hết hạn thì sao?**
`jwt.verify` ném `TokenExpiredError`, server trả 401 "Phiên đăng nhập đã hết hạn". Client nhận 401 thì `AuthContext` tự đăng xuất và đưa về trang đăng nhập. Có test trong `server/scripts/api-test.mjs`.

**39. bcrypt hoạt động thế nào?**
`bcrypt.hash(password, 10)` sinh salt ngẫu nhiên rồi băm lặp 2^10 lần; salt nằm luôn trong chuỗi kết quả. Hai người cùng mật khẩu có hash khác nhau. Đăng nhập dùng `bcrypt.compare`. Hash chậm có chủ đích để dò mật khẩu tốn thời gian. `passwordHash` có `select: false` nên không bao giờ bị trả ra API.

**40. Hai vai trò được kiểm tra ra sao?**
`requireRole('owner')` ở router. Server đọc role từ database chứ không tin role trong token hay trong body, và lúc đăng ký Zod chỉ nhận `owner` hoặc `tenant`.

**41. Làm sao chủ trọ A không xem được dữ liệu chủ trọ B dù biết id?**
Mọi bản ghi có trường `owner`. Danh sách luôn lọc `owner: user._id`. Truy cập theo id thì tải bản ghi rồi so `sameId(record.owner, user._id)` (`s/controllers/ownership.ts`), khác thì 403. Có test "Chủ trọ A xem phòng của chủ trọ B → 403".

**42. Người thuê gọi API hóa đơn phòng khác nhận gì?**
403. `invoiceController.loadInvoiceFor` so `invoice.tenant` với người đang đăng nhập. Tải PDF cũng qua kiểm tra này. Có test.

**43. Chống NoSQL injection, regex injection?**
Gửi `{"email": {"$ne": null}}` bị Zod chặn vì `email` phải là chuỗi. Từ khóa tìm kiếm qua `escapeRegex` trước khi vào `$regex`, nên `(.*` được hiểu là chữ thường. ObjectId sai định dạng trả 400 nhờ `toObjectId`.

**44. Upload ảnh an toàn thế nào?**
`s/middleware/upload.ts`: chỉ nhận JPG, PNG, WEBP, mỗi ảnh tối đa 3 MB, tối đa 6 ảnh, tên file do server sinh ngẫu nhiên. Sau khi nhận, `s/controllers/uploadController.ts` đọc vài byte đầu (magic bytes) để chắc đó là ảnh thật; file chữ đổi đuôi `.jpg` bị xóa và trả 400.

**45. Token lưu localStorage có rủi ro gì?**
Nếu trang dính XSS, script lạ đọc được token. Chọn cách này vì client (Vercel) và API (Render) khác tên miền; dùng cookie phải cấu hình `SameSite=None; Secure` và chống CSRF. Bù lại: React tự escape mọi chuỗi, code không dùng `dangerouslySetInnerHTML`, token hết hạn sau 1 ngày, `helmet` bật các header bảo mật.

## I. Nghiệp vụ nhà trọ

**46. Vì sao hóa đơn phải tính ở server?**
Client do người dùng kiểm soát, ai cũng sửa được request. Server tự lấy chỉ số cũ từ database, giá từ hợp đồng và dãy trọ, rồi tính bằng `buildInvoiceLines` trong `s/services/billing.ts`. Client không gửi số tiền nào cả. Bảng điện nước ở client chỉ tính trước để xem.

**47. Vì sao hóa đơn lưu lại giá (snapshot)?**
Tháng sau chủ trọ tăng giá điện, hóa đơn tháng trước vẫn phải đúng số đã gửi người thuê. Mỗi dòng hóa đơn lưu số lượng, đơn giá, thành tiền, và các bậc điện nếu tính bậc thang.

**48. Chống hai hợp đồng cùng phòng khi hai request đến cùng lúc?**
Nếu chỉ "tìm xem phòng có hợp đồng chưa, chưa thì tạo", hai request có thể cùng tìm thấy "chưa" rồi cùng tạo. Dự án đặt partial unique index `{ room: 1 }` với điều kiện `status: 'active'`: MongoDB không cho tồn tại hai hợp đồng active cùng phòng, request đến sau nhận lỗi 11000 và được đổi thành 409. Tạo hợp đồng và đổi phòng sang Đang thuê nằm trong một transaction: một bước lỗi thì cả hai cùng hủy. Test gửi 2 request song song: 1 thành công, 1 nhận 409.

**49. Unique index khác kiểm tra bằng code thế nào?**
Kiểm tra bằng code chạy ở ứng dụng, giữa lúc đọc và lúc ghi có khe hở thời gian. Unique index do database kiểm tra ngay lúc ghi, không có khe hở. Code vẫn kiểm tra trước để trả câu báo dễ hiểu; index là chốt chặn cuối.

**50. Chống hóa đơn trùng tháng và thu tiền hai lần?**
Unique `{ room, period }` trên invoices, và phát hành trong transaction nên không có chuyện phát hành dở một nửa kỳ. Thu tiền dùng `findOneAndUpdate({ _id, status: 'unpaid' }, { status: 'paid' })`: điều kiện và cập nhật là một thao tác nguyên tử. Test gửi 5 request thu tiền cùng lúc: đúng 1 thành công.

**51. Chỉ số mới nhỏ hơn cũ thì sao, báo lỗi ở đúng dòng thế nào?**
`saveBulk` trong `s/controllers/readingController.ts` lấy số cũ từ database (không tin client), kiểm tra từng dòng, gom lỗi thành `{ [roomId]: { electricNew: 'Nhỏ hơn số cũ (6175)' } }`. Có dòng sai thì không lưu dòng nào, trả 400. Client đưa lỗi vào Redux theo id phòng và tô đỏ đúng ô.

**52. Điện bậc thang tính thế nào?**
`calcTieredElectric` trong `s/services/billing.ts`: lần lượt trừ số kWh qua từng bậc, mỗi bậc nhân giá của bậc đó. `tiersFor(period)` chọn biểu giá theo kỳ hóa đơn: tới kỳ 10/2026 là 6 bậc, từ kỳ 11/2026 là 5 bậc (100, 100, 200, 300 kWh và phần còn lại) theo Quyết định 2892/QĐ-BCT. Phòng đông người được nhân định mức mỗi bậc (cứ 4 người tính một định mức). Unit test kiểm tra tại ranh giới các bậc của cả hai biểu giá. Giá chưa gồm thuế giá trị gia tăng.

**53. Kết thúc hợp đồng khi còn nợ?**
Server trả 409 kèm số hóa đơn chưa thu. Giao diện hiện cảnh báo và nút "Vẫn kết thúc" (gửi `force: true`). Hóa đơn vẫn được giữ để theo dõi nợ.

**56. Tìm phòng theo trường làm thế nào? Gõ "neu" sao ra Kinh tế Quốc dân?**
Mỗi dãy trọ nhúng mảng `nearSchools` gồm tên trường và khoảng cách (mét). Tên trường phải nằm trong danh sách `UNIVERSITIES` ở `server/src/models/hanoi.ts`, Zod và Mongoose đều kiểm tra, nên không có hai cách viết cho cùng một trường. Danh sách đó lưu thêm tên ngắn và viết tắt. Khi khách gõ từ khóa, `schoolsMatching` đổi "neu" thành tên đầy đủ, rồi `listListings` thêm điều kiện `$in` vào cùng `$or` với `$regex` trên tên dãy, địa chỉ. Bộ lọc "Gần trường" gửi tham số `school`, server lọc bằng `property.nearSchools.name: { $in }` sau bước `$lookup`. Số phòng trống gần từng trường ở trang chủ tính bằng `$unwind` mảng `nearSchools` rồi `$group` theo tên trường.

## J. Kiểm thử và hạn chế

**54. Đã kiểm thử những gì?**
20 unit test tính tiền (`npm test` trong server), 73 test API gồm phân quyền, dữ liệu sai, upload, và 6 test gửi request đồng thời (`npm run test:api`). Kiểm tra giao diện trên trình duyệt ở 360, 390, 768, 1024, 1440px, sáng và tối. Chi tiết trong `docs/TEST_REPORT.md`.

**55. Hệ thống còn hạn chế gì?**
Chưa có bộ E2E tự động; ảnh tải lên lưu ổ đĩa của server nên mất khi Render khởi động lại; chưa có thanh toán thật (chủ trọ tự bấm "Đã thu"); mỗi phòng chỉ một người đứng tên hợp đồng; chưa có thông báo trong app. Đổi người thuê giữa tháng: hóa đơn kỳ đó đi theo hợp đồng có chỉ số được ghi.
