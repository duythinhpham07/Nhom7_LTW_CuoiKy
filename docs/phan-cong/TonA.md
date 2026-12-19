# Phần của Đỗ Tôn A: dãy trọ, phòng, người thuê, hợp đồng

Bạn phụ trách phần "nhà và người": chủ trọ tạo dãy trọ, thêm phòng, tạo tài khoản người thuê, ký hợp đồng và kết thúc hợp đồng. Đây là phần thầy hay hỏi sâu nhất về database, vì có transaction và chuyện hai người bấm cùng lúc.

## 1. File phụ trách

| Phía | File | Làm gì |
|---|---|---|
| Server | `server/src/controllers/propertyController.ts` | Thêm, sửa, xóa dãy trọ; đếm phòng theo trạng thái |
| | `server/src/controllers/roomController.ts` | Thêm, sửa, xóa phòng; đổi trạng thái |
| | `server/src/controllers/tenantController.ts` | Danh sách người thuê, tìm theo email hoặc số điện thoại, tạo tài khoản |
| | `server/src/controllers/contractController.ts` | Tạo, sửa, kết thúc hợp đồng |
| | `server/src/controllers/ownership.ts` | Hàm kiểm tra dãy, phòng có thuộc chủ trọ đang đăng nhập không |
| | `server/src/models/Contract.ts`, `Room.ts`, `Property.ts` | Cấu trúc dữ liệu và index |
| Client | `client/src/pages/owner/PropertiesPage.tsx`, `PropertyDetailPage.tsx` | Danh sách dãy, sơ đồ phòng theo tầng |
| | `client/src/pages/owner/RoomsPage.tsx`, `RoomDetailPage.tsx` | Danh sách phòng có lọc, chi tiết phòng |
| | `client/src/pages/owner/ContractsPage.tsx`, `ContractCreatePage.tsx`, `ContractDetailPage.tsx` | Danh sách, tạo, chi tiết hợp đồng |
| | `client/src/components/contracts/` | Các bước của wizard tạo hợp đồng |
| | `client/src/components/owner/PropertyFormModal.tsx`, `RoomFormModal.tsx` | Form thêm, sửa dãy và phòng |
| | `client/src/pages/owner/TenantsPage.tsx` | Danh sách người thuê |

Trong `docs/DEFENSE_GUIDE.md`, nắm chắc các câu 1–5, 28–33, 36, 48–49 và 53.

## 2. Chạy thử trước khi đọc

Đăng nhập `chutro@rentora.vn`.

1. Dãy trọ: thêm một dãy mới, chọn quận và trường gần. Mở Nhà trọ Xuân Thủy 165 xem sơ đồ phòng theo tầng.
2. Phòng: lọc theo trạng thái và theo dãy, để ý URL đổi theo. Mở một phòng đang có người: không có nút Xóa. Phòng đã từng có hợp đồng thì giao diện ẩn nút (`RoomDetailPage.tsx` dòng 185), và nếu gọi thẳng API thì server cũng chặn.
3. Hợp đồng → Tạo hợp đồng: chọn phòng trống, chọn "Tạo tài khoản mới" cho người thuê, nhập điều khoản. Lưu xong tự chuyển sang trang chi tiết. Quay lại trang Phòng: phòng đó thành Đang thuê.
4. Ở giữa wizard, bấm sang trang khác: hiện hộp thoại hỏi có rời trang không.
5. Mở một hợp đồng của phòng đang nợ (trên Dashboard có danh sách phòng nợ), bấm Kết thúc: hiện cảnh báo còn hóa đơn chưa thu và nút "Vẫn kết thúc".

## 3. Các luồng chức năng

### Luồng 1: Tạo hợp đồng (quan trọng nhất)

1. `client/src/pages/owner/ContractCreatePage.tsx` là trang cha giữ trạng thái chung: đang ở bước nào (`step`), phòng nào (`room`), người thuê nào (`tenant`), điều khoản (`terms`).
2. Bước 1, `components/contracts/RoomPicker.tsx`: tải phòng trống bằng `useFetch('/rooms', { status: 'vacant' })`. Chọn phòng thì trang cha gọi `chooseRoom` (dòng 66), điền sẵn giá thuê và tiền cọc bằng giá niêm yết.
3. Bước 2, `components/contracts/TenantPicker.tsx`: tìm người thuê có sẵn bằng email hoặc số điện thoại (`findTenant`, dòng 37 → `GET /tenants/lookup`), chọn người thuê cũ chưa có phòng, hoặc tạo tài khoản mới (`createTenant`, dòng 52 → `POST /tenants`, mật khẩu mặc định 123456).
4. Bước 3 nằm ngay trong trang cha: form điều khoản. `validateTerms` (dòng 78) kiểm tra ngày, số tiền, số người không vượt sức chứa, chỉ số điện nước lúc bàn giao. Chọn thời hạn 6, 12, 24 tháng thì `setTerm` (dòng 93) tự tính ngày kết thúc.
5. Bấm Tạo hợp đồng, `submit` (dòng 104) gửi `POST /api/contracts`.
6. Server, `contractController.ts` dòng 70 `createContract`, kiểm tra theo thứ tự: phòng thuộc chủ trọ này (`findOwnedRoom`), phòng không đang sửa (dòng 74), phòng chưa có hợp đồng (dòng 77–83), người được chọn đúng là người thuê (dòng 86), người đó chưa thuê phòng khác (dòng 88–92), số người không vượt `maxPeople` (dòng 93).
7. Dòng 99–120: mở transaction. Trong transaction tạo hợp đồng và đổi phòng sang `occupied`. Hai việc này thành công cùng nhau hoặc không việc nào được ghi.
8. Xong, client gọi `flushSync(() => setDone(true))` (dòng 125) rồi `navigate` sang trang chi tiết. `flushSync` buộc React cập nhật ngay, để `useUnsavedChanges` thấy "đã lưu" mà không hiện hộp thoại hỏi rời trang.

### Luồng 2: Hai người tạo hợp đồng cùng lúc vào một phòng

Các bước kiểm tra ở dòng 77–92 chưa đủ an toàn: hai request đến cùng lúc có thể cùng thấy "phòng chưa có hợp đồng" rồi cùng tạo. Lớp chặn cuối nằm ở database, `models/Contract.ts` dòng 26–33:

```ts
contractSchema.index(
  { room: 1 },
  { unique: true, partialFilterExpression: { status: 'active' }, name: 'one_active_contract_per_room' },
);
```

Đây là partial unique index: chỉ các hợp đồng `active` mới phải khác phòng nhau. Hợp đồng đã kết thúc không tính, nên một phòng vẫn có nhiều hợp đồng cũ theo thời gian. Request thứ hai bị MongoDB từ chối với lỗi trùng khóa (mã 11000). `middleware/error.ts` dòng 11 đổi lỗi đó thành 409 "Phòng này đã có hợp đồng đang hiệu lực". Index thứ hai, trên `tenant`, chặn một người ký hai phòng cùng lúc.

Có test thật cho chuyện này trong `server/scripts/api-test.mjs`, nhóm "Đồng thời": gửi 2 request cùng lúc bằng `Promise.all`, kết quả luôn là một 201 và một 409.

### Luồng 3: Kết thúc hợp đồng

1. `ContractDetailPage.tsx` dòng 36 hàm `end`: gọi `PATCH /contracts/:id/end`.
2. Server, `contractController.ts` dòng 141 `endContract`: còn hóa đơn chưa thu và không gửi `force: true` thì trả 409 kèm `{ unpaid: số hóa đơn }` (dòng 148–151).
3. Client bắt đúng lỗi 409 có `unpaid` (dòng 46), hiện cảnh báo và nút "Vẫn kết thúc". Bấm thì gửi lại với `force: true`.
4. Server mở transaction (dòng 153–160): đổi hợp đồng sang `ended`, ghi `endedAt`, đổi phòng về `vacant`. Hóa đơn chưa thu vẫn giữ lại để theo dõi nợ.

### Luồng 4: Dãy trọ và phòng

1. `propertyController.ts` dòng 9 `listProperties`: một aggregation nối sang bảng phòng (`$lookup`), rồi đếm số phòng trống, đang thuê, đang sửa bằng `$filter` và `$size`. Không phải gọi thêm API nào để có các con số trên thẻ dãy trọ.
2. Mọi thao tác theo id đều qua `findOwnedProperty` hoặc `findOwnedRoom` trong `ownership.ts`: không tìm thấy thì 404, của chủ trọ khác thì 403.
3. Các quy tắc chặn: xóa dãy còn hợp đồng hiệu lực (`propertyController.ts` dòng 57–60), chuyển phòng đang thuê sang dãy khác (`roomController.ts` dòng 61), tự đổi trạng thái phòng đang thuê (dòng 71–73), xóa phòng đã từng có hợp đồng (dòng 81–84). Tất cả đều trả 409 với câu giải thích cho chủ trọ biết phải làm gì.
4. `models/Room.ts` dòng 23: index unique `{ property, code }`, trong một dãy không có hai phòng trùng mã.
5. `PropertyDetailPage.tsx` dòng 40: gom phòng theo tầng bằng `Map` trong `useMemo` để vẽ sơ đồ.
6. `RoomsPage.tsx` dòng 35 hàm `update`: bộ lọc ghi lên URL, giống trang chủ.

## 4. Đoạn code nên giải thích kỹ

**Transaction khi tạo hợp đồng** (`contractController.ts` dòng 99–124):

```ts
const session = await mongoose.startSession();
try {
  await session.withTransaction(async () => {
    const code = await nextContractCode(req.body.startDate);
    [created] = await Contract.create([{ ...req.body, code, room: room._id, status: 'active' /* ... */ }], { session });
    await Room.updateOne({ _id: room._id, status: 'vacant' }, { status: 'occupied' }, { session });
  });
} finally {
  await session.endSession();
}
```

Mọi lệnh ghi phải truyền `{ session }` thì mới nằm trong transaction. `Contract.create` nhận một mảng khi có session, đó là quy định của Mongoose. Transaction của MongoDB cần replica set; `dev:mem` tạo sẵn một replica set một node, MongoDB Atlas thì có sẵn.

**Kiểm tra quyền sở hữu** (`ownership.ts`):

```ts
export const findOwnedRoom = async (id: string, ownerId: Types.ObjectId) => {
  const room = await Room.findById(toObjectId(id, 'Mã phòng'));
  if (!room) throw AppError.notFound('Không tìm thấy phòng');
  if (!sameId(room.owner, ownerId)) throw AppError.forbidden('Phòng này không thuộc quyền quản lý của bạn');
  return room;
};
```

`toObjectId` biến id sai định dạng (ví dụ `abc`) thành lỗi 400, thay vì để Mongoose ném lỗi khó hiểu.

## 5. Câu thầy có thể hỏi

- **Vì sao cần transaction?** Tạo hợp đồng gồm hai lệnh ghi. Nếu tạo xong hợp đồng mà lệnh đổi trạng thái phòng lỗi, database sẽ có phòng "Trống" nhưng đang có hợp đồng. Transaction đảm bảo cả hai cùng thành công hoặc cùng hủy.
- **Đã kiểm tra "phòng có hợp đồng chưa" rồi, sao còn cần unique index?** Vì kiểm tra rồi mới tạo là hai bước tách rời. Hai request chen vào giữa nhau thì cả hai cùng qua bước kiểm tra. Chỉ database mới chặn được tuyệt đối. Bước kiểm tra trước vẫn giữ để trả câu báo lỗi rõ ràng (có tên người đang thuê).
- **Partial index khác index thường thế nào?** Chỉ áp dụng cho các bản ghi khớp điều kiện (`status: 'active'`). Index thường sẽ cấm một phòng có hai hợp đồng kể cả hợp đồng cũ, sai nghiệp vụ.
- **Chủ trọ A xem phòng của chủ trọ B được không?** Không. `findOwnedRoom` so `room.owner` với người đăng nhập, khác thì 403. Danh sách thì luôn lọc `owner: user._id`. Có test.
- **Kết thúc hợp đồng khi còn nợ thì hóa đơn đi đâu?** Giữ nguyên, vẫn ở trạng thái chưa thu để chủ trọ theo dõi. Chỉ là phải bấm xác nhận thêm (`force: true`).
- **Mã hợp đồng sinh thế nào?** `nextContractCode` (dòng 12): `HD` + năm tháng bắt đầu + số thứ tự trong tháng. Trường `code` có `unique: true`, nên nếu hai hợp đồng cùng tháng tạo đúng cùng lúc và lấy trùng số, request sau bị 409 và chỉ cần bấm lại.
- **Sao giá thuê trong hợp đồng tách khỏi giá phòng?** Giá phòng là giá niêm yết, có thể đổi sau này. Hợp đồng giữ giá đã thỏa thuận lúc ký, hóa đơn tính theo giá trong hợp đồng.

## 6. Việc nên tự làm và commit

Mỗi việc một commit. Làm xong chạy `npm run test:api` trên database mới.

1. **Test các quy tắc xóa.** Trong `server/scripts/api-test.mjs`, nhóm "Hợp đồng": gọi `DELETE /properties/<id dãy Xuân Thủy 165>` thì 409 (còn hợp đồng hiệu lực). Gọi `DELETE /rooms/<id một phòng đang thuê>` thì 409 (đã có lịch sử hợp đồng). Gọi `PATCH /rooms/<id phòng đang thuê>/status` với `{ status: 'maintenance' }` thì 409. Ba lệnh này đều bị từ chối nên không làm hỏng dữ liệu cho test phía sau.
2. **Test kết thúc hợp đồng còn nợ.** Lấy một hợp đồng có hóa đơn chưa thu (gọi `GET /stats/debtors` để biết phòng nào nợ, rồi `GET /contracts?q=<mã phòng>`). Gọi `PATCH /contracts/:id/end` không có `force`: mong đợi 409 và `data.errors.unpaid` lớn hơn 0. Để đoạn gửi `force: true` (mong đợi 200, phòng chuyển về `vacant`) ở cuối file, sau tất cả test khác, vì nó làm thay đổi dữ liệu.
3. **Lọc hợp đồng theo dãy trọ.** Server đã hỗ trợ `?property=<id>` (`contractController.ts` dòng 23) nhưng trang Hợp đồng chưa có ô chọn dãy. Trong `ContractsPage.tsx`: tải danh sách dãy bằng `useFetch('/properties')`, thêm một `Select` "Mọi dãy trọ", lưu lựa chọn lên URL với khóa `day`, và truyền `property` vào `useFetch('/contracts', ...)` ở dòng 34. Cách làm giống hệt ô chọn dãy trong `RoomsPage.tsx`, mở file đó ra làm mẫu.
