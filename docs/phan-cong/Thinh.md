# Phần của Phạm Duy Thịnh: điện nước, hóa đơn, Redux

Bạn phụ trách phần tiền: chủ trọ ghi chỉ số điện nước cuối tháng, phát hành hóa đơn, tính điện bậc thang, xuất PDF, ghi nhận đã thu và gửi email nhắc nợ. Phía client, đây là phần dùng Redux Toolkit.

## 1. File phụ trách

| Phía | File | Làm gì |
|---|---|---|
| Server | `server/src/controllers/readingController.ts` | Dựng bảng nhập chỉ số, lưu cả bảng một lần |
| | `server/src/controllers/invoiceController.ts` | Danh sách, phát hành, thu tiền, hủy, PDF, nhắc nợ |
| | `server/src/services/billing.ts` | Tính tiền từng khoản, điện bậc thang, hạn đóng |
| | `server/src/services/pdf.ts` | Vẽ hóa đơn PDF bằng PDFKit |
| | `server/src/services/mail.ts` | Gửi email nhắc nợ bằng Nodemailer |
| | `server/src/models/MeterReading.ts`, `Invoice.ts` | Chỉ số và hóa đơn, index chặn trùng kỳ |
| | `server/tests/billing.test.ts` | 20 unit test tính tiền |
| Client | `client/src/store/` | Redux: `readingsSlice.ts` (bảng điện nước), `invoicesSlice.ts` (danh sách hóa đơn) |
| | `client/src/pages/owner/ReadingsPage.tsx` | Trang nhập chỉ số |
| | `client/src/components/readings/` | Dòng bảng, ô nhập số, cột tiêu thụ, thẻ tiến độ |
| | `client/src/pages/owner/InvoicesPage.tsx` | Danh sách hóa đơn có lọc, sắp xếp |
| | `client/src/pages/shared/InvoiceDetailPage.tsx` | Chi tiết hóa đơn, dùng chung cho chủ trọ và người thuê |
| | `client/src/lib/reminders.ts` | Gửi nhắc nợ và hiện thông báo |

Trong `docs/DEFENSE_GUIDE.md`, nắm chắc các câu 9–14, 23–24, 46–47 và 50–52.

## 2. Chạy thử trước khi đọc

Đăng nhập `chutro@rentora.vn`.

1. Điện nước: chọn tháng vừa qua (dữ liệu mẫu cố ý để tháng này chưa có hóa đơn). Gõ số mới, nhấn Enter: con trỏ sang ô kế tiếp. Mũi tên lên xuống để đổi phòng.
2. Gõ một số nhỏ hơn số cũ: ô đỏ ngay, thanh dưới báo "1 phòng có số chưa hợp lệ". Bấm Lưu khi còn lỗi: server từ chối và chỉ đúng dòng.
3. Gõ dở rồi tải lại trang: số đã gõ được khôi phục.
4. Sửa lại cho đúng, Lưu, rồi Phát hành hóa đơn. Bấm Phát hành lần nữa: báo đã phát hành.
5. Hóa đơn: mở một hóa đơn của Nhà trọ Chùa Láng 46 xem các bậc điện. Tải PDF. Bấm Đánh dấu đã thu, rồi Hoàn tác. Bấm Gửi email nhắc, bấm "Xem email" trên thông báo.

## 3. Các luồng chức năng

### Luồng 1: Dựng bảng nhập chỉ số

1. `ReadingsPage.tsx` dispatch `fetchSheet()` mỗi khi đổi tháng hoặc đổi dãy, và hủy request cũ khi đổi tiếp (`promise.abort()`).
2. `readingsSlice.ts` dòng 49 `fetchSheet` gọi `GET /api/readings?period=`.
3. Server, `readingController.ts` dòng 30 `buildSheet`: lấy các hợp đồng còn hiệu lực trong kỳ, chỉ số kỳ này, chỉ số kỳ trước, và các phòng đã có hóa đơn.
4. Dòng 65: số cũ lấy theo thứ tự ưu tiên: chỉ số đã lưu của kỳ này, không có thì lấy số mới của kỳ trước, không có nữa thì lấy số lúc bàn giao ghi trong hợp đồng. Phòng đã có hóa đơn thì `invoiced: true`, ô nhập bị khóa.

### Luồng 2: Gõ số và kiểm tra ngay tại ô

1. `components/readings/MeterInput.tsx`: mỗi lần gõ dispatch `setDraft`, rời ô dispatch `validateField`.
2. `readingsSlice.ts` dòng 116 `setDraft`: lưu bản nháp theo phòng, và xóa lỗi cũ của ô đó (gõ lại thì lỗi tạm biến mất).
3. Dòng 124 `validateField`: gọi `validateValue` (dòng 38) kiểm tra để trống, không phải số, nhỏ hơn số cũ, tăng bất thường (trên 3.000 kWh hoặc 300 m³).
4. `selectDirtyRoomIds` (dòng 200) và `selectSheetSummary` (dòng 211) dùng `createSelector`: tính danh sách phòng chưa lưu và các con số tổng, chỉ tính lại khi `rows` hoặc `drafts` đổi.
5. `ReadingsPage.tsx` dòng 79 `register` và dòng 87 `handleKey`: giữ mọi ô input trong một `Map` đặt trong `useRef`. Enter thì nhảy sang ô kế, mũi tên lên xuống thì nhảy hai ô (sang cùng cột của phòng trên, phòng dưới).
6. Dòng 55–72: bản nháp được ghi vào localStorage theo kỳ, tải lại trang thì khôi phục. Dòng 46: `useUnsavedChanges` hỏi lại khi rời trang mà còn số chưa lưu.

### Luồng 3: Lưu cả bảng

1. `ReadingsPage.tsx` dòng 100 `save` dispatch `saveSheet()`.
2. `readingsSlice.ts` dòng 62 `saveSheet` gửi `POST /api/readings/bulk` với các phòng chưa có hóa đơn và đã có số nhập. Lỗi 400 thì `rejectWithValue` trả cả `errors` của server về reducer, để tô đỏ đúng ô.
3. Server, `readingController.ts` dòng 104 `saveBulk`: dựng lại bảng từ database (dòng 109), không dùng số cũ do client gửi. Với mỗi dòng: phòng phải có hợp đồng hiệu lực và thuộc chủ trọ này (dòng 119), không gửi trùng (dòng 123), chưa có hóa đơn (dòng 128), số mới không nhỏ hơn số cũ (dòng 136, 140).
4. Dòng 147–150: có dòng sai thì không lưu dòng nào, trả 400 với lỗi dạng `{ [roomId]: { electricNew: 'Nhỏ hơn số cũ (6175)' } }`.
5. Dòng 152–171: tất cả đúng thì `bulkWrite` với `upsert`: phòng đã có chỉ số kỳ này thì cập nhật, chưa có thì tạo.

### Luồng 4: Phát hành hóa đơn

1. Nút Phát hành dispatch `generateFromSheet()`, gọi `POST /api/invoices/generate`.
2. `invoiceController.ts` dòng 108 `generateInvoices`: lấy chỉ số của kỳ, bỏ các phòng đã có hóa đơn (dòng 119–127), tải hợp đồng và dãy trọ của các phòng còn lại.
3. Dòng 140: `buildInvoiceLines` trong `services/billing.ts` tính từng khoản: tiền phòng theo hợp đồng, điện (giá cố định hoặc bậc thang tùy dãy), nước, phí dịch vụ. Tổng bằng `reduce` cộng các khoản (dòng 128).
4. Dòng 163: hạn đóng do `dueDateFor` tính. Phát hành muộn thì hạn lùi thành ít nhất 5 ngày sau ngày phát hành (`billing.ts` dòng 137–145).
5. Dòng 167–180: `insertMany` trong transaction. `models/Invoice.ts` dòng 58 có index unique `{ room, period }`, mỗi phòng chỉ một hóa đơn mỗi kỳ. Hai người bấm phát hành cùng lúc thì người sau gặp lỗi trùng khóa, đổi thành 409.

### Luồng 5: Điện bậc thang

`billing.ts` dòng 1–48. Các biểu giá EVN nằm ở `EVN_TARIFFS`, mỗi biểu có kỳ bắt đầu áp dụng `from`. `tiersFor(period)` chọn biểu theo kỳ hóa đơn: tới kỳ 10/2026 là 6 bậc, từ kỳ 11/2026 là 5 bậc theo Quyết định 2892/QĐ-BCT. Hóa đơn cũ vì vậy vẫn giữ đúng giá lúc đó. `calcTieredElectric` lần lượt trừ số kWh qua từng bậc, mỗi bậc nhân giá của bậc đó. Phòng đông người được nhân định mức: cứ 4 người tính một định mức (`factor`, dòng 36), nên phòng 5 người có mỗi bậc gấp đôi. Ví dụ 130 kWh, 1 người: kỳ 10/2026 là 50 × 1.984 + 50 × 2.050 + 30 × 2.380 = 273.100 đ, kỳ 11/2026 là 100 × 1.901 + 30 × 2.289 = 258.770 đ.

### Luồng 6: Thu tiền, hủy, PDF, nhắc nợ

1. Thu tiền: `payInvoice` (dòng 208) gọi `transitionInvoice` (dòng 197), dùng `findOneAndUpdate({ _id, status: 'unpaid' }, ...)`. Điều kiện và cập nhật là một lệnh duy nhất trong database, nên bấm "Đã thu" 5 lần cùng lúc thì chỉ 1 lần thành công, 4 lần còn lại 409.
2. Hoàn tác: `unpayInvoice` (dòng 217), cùng cách, điều kiện ngược lại.
3. Hủy: `deleteInvoice` (dòng 222) chỉ xóa được hóa đơn chưa thu. Hủy xong thì sửa lại chỉ số và phát hành lại được.
4. PDF: `invoicePdf` (dòng 98) qua `loadInvoiceFor` (dòng 75), hàm này kiểm tra người thuê chỉ xem được hóa đơn của mình, chủ trọ chỉ xem hóa đơn của dãy mình. Rồi `renderInvoicePdf` trong `services/pdf.ts` vẽ thẳng vào response.
5. Nhắc nợ: `remindInvoice` (dòng 229) và `remindAllOverdue` (dòng 249) gọi `sendReminderMail` (`services/mail.ts` dòng 62). Có cấu hình SMTP thật trong `.env` thì gửi thật. Không có thì dùng tài khoản thử của Ethereal (dòng 28), trả `previewUrl` để bấm xem email. Nếu không kết nối được máy chủ mail trong 5 giây, server trả `sent: false` kèm `previewHtml` để xem trước, và không ghi hóa đơn là đã nhắc. Phía client, `lib/reminders.ts` hiện thông báo kèm nút "Xem email".

### Luồng 7: Danh sách hóa đơn dùng Redux

1. `invoicesSlice.ts` giữ bộ lọc (kỳ, trạng thái, dãy, từ khóa, sắp xếp, trang) và kết quả.
2. `InvoicesPage.tsx` dòng 59: lần đầu vào trang, đọc bộ lọc từ URL (ví dụ `?ky=2026-11` khi bấm "Xem hóa đơn" sau khi phát hành) rồi đưa vào store.
3. Dòng 83: mỗi khi `filters` đổi thì dispatch `fetchInvoices()`. Ô tìm kiếm đi qua `useDebounce(..., 350)` trước khi vào store (dòng 77–81).
4. Vì bộ lọc nằm trong Redux, mở một hóa đơn rồi quay lại thì danh sách vẫn giữ đúng bộ lọc và trang cũ.

## 4. Đoạn code nên giải thích kỹ

**Thu tiền an toàn khi bấm nhiều lần** (`invoiceController.ts`):

```ts
const updated = await Invoice.findOneAndUpdate({ _id: invoice._id, status: from }, { $set: update }, { new: true });
if (!updated) {
  throw AppError.conflict(from === 'unpaid' ? `Hóa đơn ${invoice.code} đã được thu trước đó` : 'Hóa đơn đang ở trạng thái chưa thu');
}
```

Cách sai là đọc hóa đơn, thấy `unpaid` rồi mới `save()`: hai request cùng đọc thấy `unpaid` và cùng ghi. Đặt điều kiện `status: 'unpaid'` ngay trong lệnh cập nhật thì MongoDB chỉ cho một lệnh khớp.

**Thunk trả lỗi có cấu trúc về reducer** (`readingsSlice.ts`):

```ts
>('readings/saveSheet', async (_arg, { getState, rejectWithValue }) => {
  const { period, rows, drafts } = getState().readings
  // ... gom các phòng đã có số nhập thành payload
  try {
    return await api.post<{ message: string; rows: SheetRow[] }>('/readings/bulk', { period, rows: payload })
  } catch (error) {
    const apiError = error as ApiError
    return rejectWithValue({ message: apiError.message, errors: apiError.errors as Record<string, RowErrors> })
  }
})
```

`createAsyncThunk` tự sinh ba action `pending`, `fulfilled`, `rejected`. `getState` cho thunk đọc thẳng bản nháp trong store, component không phải truyền vào. `extraReducers` bắt `saveSheet.rejected` (dòng 178) và đổ `errors` vào `state.errors`, nên ô sai tự đỏ mà component không phải tự xử lý.

## 5. Câu thầy có thể hỏi

- **Sao không tin số cũ client gửi lên?** Người dùng có thể sửa request, nâng số cũ lên cho số tiêu thụ ít đi, trả ít tiền hơn. Server tự lấy số cũ từ database.
- **Sao lưu cả bảng một lần mà không lưu từng ô?** Chủ trọ ghi 30–40 phòng một lúc. Một request cho cả bảng, có dòng sai thì không lưu gì, tránh tình trạng lưu được nửa bảng.
- **Phát hành hai lần thì sao?** Lần hai: không còn phòng nào chưa có hóa đơn, trả 409. Hai người bấm cùng lúc: index unique `{ room, period }` chặn, người sau nhận 409. Có test 3 request đồng thời.
- **Vì sao dùng Redux cho phần này mà chỗ khác dùng `useFetch`?** Bảng điện nước có nhiều trạng thái liên quan nhau (bản nháp, lỗi từng ô, trạng thái lưu, phát hành) và nhiều component con cùng đọc ghi. Danh sách hóa đơn cần giữ bộ lọc khi chuyển trang. Các trang đọc dữ liệu đơn giản thì `useFetch` là đủ.
- **Tổng tiền có thể lệch tổng các khoản không?** Không. `total` được tính bằng `reduce` cộng các `amount`. Có unit test và test API kiểm tra.
- **Sửa chỉ số sau khi đã phát hành thì sao?** Bị khóa, server trả 400. Muốn sửa thì hủy hóa đơn (chỉ hóa đơn chưa thu) rồi phát hành lại.
- **Không có SMTP thì email đi đâu?** Gửi qua Ethereal, một hộp thư thử của Nodemailer. Email không tới người thật, nhưng có link xem nội dung, đủ để demo. Bản chạy trên Render gói miễn phí bị chặn cổng mail 587 nên chỉ xem trước được nội dung, email chưa gửi đi.

## 6. Việc nên tự làm và commit

Mỗi việc một commit. Làm xong chạy `npm run test:api` trên database mới.

1. **Test hoàn tác thu tiền.** Trong `server/scripts/api-test.mjs`, nhóm "Hóa đơn", ngay sau test "Thu lần 2 → 409": gọi `PATCH /invoices/<id đó>/unpay` thì 200, gọi lần nữa thì 409.
2. **Test hóa đơn đã thu không hủy, không nhắc được.** Lấy một hóa đơn đã thu bằng `GET /invoices?status=paid&limit=1` với token chủ trọ. `DELETE /invoices/:id` thì 409. `POST /invoices/:id/reminders` thì 409. Cả hai đều bị từ chối nên không làm đổi dữ liệu.
3. **Unit test điện bậc thang có số người.** Trong `server/tests/billing.test.ts`, thêm test `calcTieredElectric(230, '2026-11', 8)`: 8 người thì `factor` là 2, bậc 1 chứa được 200 kWh, nên 230 kWh chia thành 200 + 30 ở hai bậc đầu. Tính tay số tiền mong đợi rồi so.
