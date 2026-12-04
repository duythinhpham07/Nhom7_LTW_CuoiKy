# Tiến độ

Cập nhật 04/12/2026.

## Đã xong

- Toàn bộ chức năng bắt buộc và 4 mục nâng cao của Đề 4 (xem `REQUIREMENTS_MATRIX.md`).
- Kiểm thử: 16 unit test, 60 test API (gồm 6 test request đồng thời), kiểm tra giao diện ở 5 kích thước màn hình, sáng và tối (`TEST_REPORT.md`).
- Tài liệu: README, kiến trúc, database, API, quyết định, kiểm thử, triển khai, phân công, kịch bản video, ôn bảo vệ, bản thảo báo cáo.

## Thay đổi trong lần rà soát 04/12

- Thu tiền, hoàn tác, hủy hóa đơn, chuyển trạng thái và rút yêu cầu sửa chữa: đổi sang cập nhật nguyên tử có điều kiện trạng thái.
- Phát hành hóa đơn chạy trong transaction.
- Thêm partial unique index một người thuê một hợp đồng hiệu lực; câu báo 409 riêng cho từng index.
- Upload quá 3 MB trả 413.
- Bảng Phòng, Điện nước, Người thuê, Hóa đơn hết tràn ngang ở màn hình hẹp; bảng Hóa đơn ở 768–1024px không còn bị cắt cột.
- `TZ=Asia/Ho_Chi_Minh` trên Render; bỏ biến `PUBLIC_URL` không dùng; xóa hook `useInView` không dùng.

## Còn lại (việc của nhóm)

- Tạo Atlas, Render, Vercel theo `DEPLOYMENT.md` (cần tài khoản của nhóm).
- Quay video theo `DEMO_SCRIPT.md`.
- Điền bảng đóng góp thực tế trong báo cáo.
- Email GitHub của Kiều Trung Thành (nếu Thành tự commit phần của mình).

## Vấn đề đã biết

- Chưa có bộ E2E tự động và unit test phía client.
- `test:api` cần database vừa seed.
- Ảnh người dùng tải lên mất khi Render khởi động lại (ổ đĩa tạm).
- 44 cảnh báo lint (không có lỗi), chi tiết ở `TEST_REPORT.md`.
