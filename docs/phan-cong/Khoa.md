# Phần của Nguyễn Đức Khoa: đăng nhập, phân quyền, trang khách

Bạn phụ trách mọi thứ trước khi người dùng vào tới trang quản lý: đăng ký, đăng nhập, ai được vào trang nào, và phía khách chưa đăng nhập (tìm phòng, xem chi tiết, hẹn xem phòng). Trong video bạn nói phần mở đầu, khi bảo vệ thầy hay hỏi bạn về JWT, bcrypt và chống truy cập trái phép.

## 1. File phụ trách

| Phía | File | Làm gì |
|---|---|---|
| Server | `server/src/middleware/auth.ts` | Ký và kiểm tra JWT, chặn theo vai trò |
| | `server/src/controllers/authController.ts` | Đăng ký, đăng nhập, sửa hồ sơ, đổi mật khẩu |
| | `server/src/routes/authRoutes.ts` | Đường dẫn `/api/auth/*`, giới hạn 30 lần đăng nhập mỗi 15 phút |
| | `server/src/controllers/listingController.ts` | API công khai: danh sách phòng trống, chi tiết, mặt tiền, thống kê |
| | `server/src/controllers/leadController.ts` | Khách để lại số điện thoại hẹn xem phòng |
| | `server/src/models/hanoi.ts` | 12 quận, danh sách trường và tên viết tắt (NEU, PTIT...) |
| Client | `client/src/context/AuthContext.tsx` | Giữ người dùng đang đăng nhập cho cả app |
| | `client/src/components/layout/ProtectedRoute.tsx` | Chặn trang theo vai trò |
| | `client/src/lib/api.ts` | Hàm gọi API, tự gắn token, tự đăng xuất khi gặp 401 |
| | `client/src/hooks/useFormFields.ts` | Hook form dùng chung cho đăng ký và hẹn xem phòng |
| | `client/src/pages/public/` | Trang chủ, chi tiết phòng, trang cho chủ trọ, trang lỗi |
| | `client/src/pages/auth/` | Đăng nhập, đăng ký, tài khoản |
| | `client/src/components/rooms/` | Thẻ phòng, bộ lọc, mặt tiền, form hẹn xem, ước tính tiền |

Trong `docs/DEFENSE_GUIDE.md`, nắm chắc các câu 15–22, 37–45 và 56.

## 2. Chạy thử trước khi đọc

1. Mở trang chủ khi chưa đăng nhập. Gõ "Tây Sơn", rồi gõ "neu". Bấm chip "Bách khoa", mở bộ lọc chọn giá và tiện ích. Để ý thanh địa chỉ đổi theo từng thao tác.
2. Bấm biển hiệu trên hình tòa nhà để đổi dãy. Bấm một ô cửa sáng để mở phòng.
3. Ở trang chi tiết, bấm "Gửi thông tin cho chủ trọ" khi để trống: ô đỏ, con trỏ nhảy lên ô Họ tên. Điền đúng rồi gửi lại. Gửi lần nữa với cùng số điện thoại: bị chặn.
4. Đăng ký một tài khoản mới. Thử email sai, mật khẩu nhập lại không khớp, email đã có (`chutro@rentora.vn`).
5. Đăng nhập người thuê, gõ thẳng `localhost:5173/quan-ly`: bị đưa sang trang Không có quyền.
6. Đăng xuất, gõ `localhost:5173/toi/hoa-don`: bị đưa về đăng nhập, đăng nhập xong quay lại đúng trang đó.

## 3. Các luồng chức năng

### Luồng 1: Đăng nhập

1. `client/src/pages/auth/LoginPage.tsx`: bấm Đăng nhập thì gọi `login()` lấy từ `useAuth()`.
2. `client/src/context/AuthContext.tsx` dòng 52: `login` gọi `POST /api/auth/login`, nhận `{ token, user }`, lưu token vào localStorage qua `tokenStore.set`, rồi `setUser`.
3. Server, `routes/authRoutes.ts` dòng 19: đi qua `authLimiter` (tối đa 30 lần mỗi 15 phút cho mỗi IP), rồi `validateBody(loginSchema)` kiểm tra bằng Zod, rồi tới `login`.
4. `controllers/authController.ts` dòng 21–29: tìm user theo email, lấy kèm `passwordHash` (bình thường trường này bị ẩn bằng `select: false` trong `models/User.ts`), so mật khẩu bằng `bcrypt.compare`. Sai email hay sai mật khẩu đều trả chung câu "Email hoặc mật khẩu không đúng", để người ngoài không dò được email nào đã đăng ký.
5. Đúng thì `signToken` (`middleware/auth.ts` dòng 28) ký JWT chứa `sub` (id) và `role`.
6. Quay lại client, `LoginPage.tsx` dòng 40: nếu trước đó bị đưa về đăng nhập từ một trang khác (`location.state.from`) và trang đó đúng vai trò thì quay lại trang đó, không thì về `/quan-ly` hoặc `/toi`.

### Luồng 2: Mỗi request sau khi đăng nhập

1. `client/src/lib/api.ts` dòng 45 hàm `request`: đọc token, gắn header `Authorization: Bearer <token>` vào mọi request.
2. Server, `middleware/auth.ts` dòng 54 `requireAuth`: đọc header, `jwt.verify` (dòng 42). Token hết hạn thì báo "Phiên đăng nhập đã hết hạn", token bị sửa thì "Token không hợp lệ". Sau đó đọc lại user từ database (dòng 49), nên tài khoản bị xóa thì token cũ cũng hết dùng được.
3. `requireRole('owner')` (dòng 61): đúng vai trò mới cho đi tiếp, sai thì 403.
4. Server trả 401 thì `api.ts` dòng 66 gọi `onUnauthorized`. `AuthContext` đã đăng ký hàm này là `logout` (dòng 34), nên client tự đăng xuất.

### Luồng 3: Chặn trang theo vai trò

1. `client/src/router.tsx`: nhóm `/quan-ly` bọc trong `<ProtectedRoute role="owner">`, nhóm `/toi` bọc trong `<ProtectedRoute role="tenant">`. Trang đăng nhập, đăng ký bọc trong `GuestOnly`.
2. `ProtectedRoute.tsx`: chưa kiểm tra xong token thì hiện vòng quay (dòng 11). Chưa đăng nhập thì `Navigate` về `/dang-nhap`, kèm `state.from` để lát quay lại (dòng 12). Sai vai trò thì về `/khong-co-quyen` (dòng 13).
3. Chặn ở client chỉ để giao diện gọn. Lớp bảo vệ thật nằm ở server (luồng 2): gọi thẳng API bằng Postman vẫn bị 401, 403.

### Luồng 4: Khách tìm phòng

1. `pages/public/HomePage.tsx` dòng 34: từ khóa đi qua `useDebounce(..., 400)`, gõ xong 400 ms mới tìm.
2. Dòng 52 `updateParams`: mọi bộ lọc được ghi lên URL (`?q=...&district=...`). Nhờ vậy copy link gửi người khác vẫn ra đúng kết quả, và bấm Back của trình duyệt quay lại bộ lọc trước.
3. Dòng 93: `useFetch('/listings', query)` gọi API. `useFetch` (`hooks/useFetch.ts`) hủy request cũ bằng `AbortController` khi bộ lọc đổi, nên kết quả cũ về muộn không đè lên kết quả mới.
4. Server, `listingController.ts` dòng 54 `listListings`: lọc giá, diện tích, tiện ích trên bảng phòng (dòng 56–69). Sau đó nối sang bảng dãy trọ (`propertyLookup`, dòng 27) rồi mới lọc khu vực, trường gần và từ khóa (dòng 71–88), vì các trường đó nằm ở dãy trọ chứ không nằm ở phòng.
5. Từ khóa đi qua `escapeRegex` trước khi vào `$regex` (dòng 78), nên gõ `(.*` cũng không làm lỗi server. Dòng 86 dùng `schoolsMatching` để gõ "neu" vẫn ra phòng gần Kinh tế Quốc dân.
6. Dòng 92–107: `$facet` lấy cùng lúc một trang kết quả và tổng số, để phân trang.
7. API công khai luôn lọc `status: 'vacant'` (dòng 56) và bỏ thông tin chủ trọ (dòng 102), khách không thấy phòng đang có người ở hay email của ai.

### Luồng 5: Hẹn xem phòng

1. `components/rooms/ContactForm.tsx`: dùng `useFormFields` để giữ giá trị và lỗi. Bấm gửi khi còn lỗi thì con trỏ nhảy tới ô sai đầu tiên.
2. `POST /api/leads`. `routes/leadRoutes.ts` dòng 10: mỗi IP tối đa 10 lần một giờ, chống spam.
3. `leadController.ts` dòng 9 `createLead`: phòng phải còn trống (dòng 11). Cùng số điện thoại đã hẹn phòng này trong 24 giờ thì trả 409 (dòng 12–17).
4. Liên hệ được gắn `owner` của phòng, nên chỉ chủ trọ đó thấy trong trang Khách liên hệ.

### Luồng 6: Đăng ký

1. `pages/auth/RegisterPage.tsx`: chọn vai trò, điền form. `useFormFields` báo lỗi khi rời ô, lỗi tự mất khi gõ lại đúng.
2. `authController.ts` dòng 7 `register`: email hoặc số điện thoại đã có thì 409, kèm lỗi gắn đúng ô (dòng 10–15). Mật khẩu băm bằng `bcrypt.hash(password, 10)` (dòng 16).
3. `validators/schemas.ts` dòng 34: `role` chỉ nhận `owner` hoặc `tenant`. Gửi `role: "admin"` bị Zod chặn trả 400.

## 4. Đoạn code nên giải thích kỹ

**Kiểm tra token và vai trò** (`middleware/auth.ts`):

```ts
export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw AppError.unauthorized();
    if (!roles.includes(req.user.role)) {
      throw AppError.forbidden('Vai trò của bạn không được phép gọi API này');
    }
    next();
  };
```

`requireRole` là hàm trả về middleware. Viết `requireRole('owner')` trong file route là tạo ra một middleware chỉ cho chủ trọ đi qua. Controller không cần `try/catch` vì Express 5 tự chuyển lỗi `throw` sang middleware lỗi (`middleware/error.ts`), nơi đổi `AppError` thành mã HTTP và `{ message }`.

**Không cho biết email có tồn tại hay không** (`authController.ts`):

```ts
const user = await User.findOne({ email }).select('+passwordHash');
const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
if (!user || !ok) {
  throw AppError.unauthorized('Email hoặc mật khẩu không đúng');
}
```

**Tự đăng xuất khi token hết hạn** (`AuthContext.tsx` và `api.ts`):

```ts
useEffect(() => {
  setUnauthorizedHandler(logout)
}, [logout])
```

`api.ts` không import được React context, nên context đưa hàm `logout` cho `api.ts` giữ. Request nào nhận 401 thì `api.ts` gọi hàm đó.

## 5. Câu thầy có thể hỏi

- **JWT chứa gì? Sao không để email vào?** Chỉ `sub`, `role`, `iat`, `exp`. Phần payload của JWT ai cũng đọc được (chỉ là base64), nên không để thông tin cá nhân. Có test kiểm tra đúng 4 trường này.
- **Token lưu ở đâu, có rủi ro gì?** localStorage. Rủi ro là nếu trang dính XSS thì script lạ đọc được token. Bù lại React tự escape chuỗi, và client (Vercel) với server (Render) khác tên miền nên dùng cookie phải cấu hình thêm `SameSite=None`, chống CSRF.
- **bcrypt khác mã hóa thế nào?** bcrypt là băm một chiều, có salt ngẫu nhiên nằm sẵn trong chuỗi kết quả. Không giải ngược được, chỉ so được. Số 10 là độ khó: băm lặp 2^10 lần, chậm có chủ đích để dò mật khẩu tốn thời gian.
- **Người thuê sửa client để vào trang chủ trọ thì sao?** Vào được giao diện cũng không có dữ liệu, vì mọi API của chủ trọ có `requireRole('owner')` ở server, trả 403.
- **Debounce để làm gì?** Gõ "bách khoa" là 9 lần đổi giá trị. Không debounce thì gửi 9 request. Có debounce thì chỉ gửi 1 request sau khi ngừng gõ 400 ms.
- **Sao lọc khu vực sau `$lookup` mà không lọc trước?** Vì khu vực nằm ở bảng dãy trọ. Các điều kiện thuộc bảng phòng (giá, diện tích) thì lọc trước cho ít dữ liệu phải nối.
- **Chống spam form hẹn xem thế nào?** Hai lớp: giới hạn 10 lần một giờ mỗi IP, và cùng số điện thoại cùng phòng trong 24 giờ thì từ chối.

## 6. Việc nên tự làm và commit

Mỗi việc một commit. Làm xong chạy `npm run test:api` trên database mới.

1. **Test đổi mật khẩu.** Trong `server/scripts/api-test.mjs`, nhóm "Xác thực": đăng ký một tài khoản mới (email ngẫu nhiên như `` `test${Date.now()}@example.com` ``), rồi gọi `PATCH /auth/me/password`. Kiểm tra: sai mật khẩu hiện tại thì 400; đúng thì 200; sau đó đăng nhập bằng mật khẩu mới thì 200. Đừng đổi mật khẩu của tài khoản demo, các test sau còn dùng.
2. **Test form hẹn xem phòng.** Thêm nhóm "Liên hệ": lấy một phòng trống từ `GET /listings?limit=1`, gửi `POST /leads` hai lần cùng một số điện thoại. Lần đầu 201, lần hai 409. Gửi cho một phòng đang thuê (lấy bằng `GET /rooms?status=occupied` với token chủ trọ) thì 404.
3. **Test đăng ký sai số điện thoại.** `POST /auth/register` với `phone: '12345'` thì 400.
4. **Thêm kiểu sắp xếp "Nhỏ nhất trước".** Server: thêm `area_asc: { area: 1 }` vào `SORTS` trong `listingController.ts` dòng 9. Client: thêm `{ value: 'area_asc', label: 'Nhỏ nhất trước' }` vào `SORTS` trong `HomePage.tsx` dòng 20. Mở trang chủ chọn thử, rồi thêm một test API kiểm tra kết quả `sort=area_asc` có diện tích tăng dần.
