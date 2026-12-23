# TOEIC PART 6 PRACTICE (ETS 2026)

Ứng dụng web luyện tập **TOEIC Reading Part 6** gồm **5 đề thi thực chiến** (Câu **131–146**, 16 câu/đề), trích xuất từ bộ **ETS 2026 (Test 3, Test 4, Test 5, Test 9 và Test 10)**.

## Tính năng chính
- **Học viên làm bài (`#testTab`)**:
  - Nhập họ tên trước khi vào bài; mở khóa tuần tự từ **Test 1** đến **Test 5** theo điều khiển của Giảng viên.
  - Cổng **`▶ Bắt đầu làm bài`** kèm đồng hồ đếm thời lượng làm bài ẩn.
  - Giao diện 2 cột (Đoạn văn bên trái hiển thị rõ vị trí chỗ trống `[131]`–`[146]`, 4 câu hỏi trắc nghiệm bên phải).
  - **Chống mất bài khi lỡ tay tải lại trang**: khóa kéo-vuốt reload trên di động (`overscroll-behavior-y: contain`), cảnh báo `beforeunload` khi đang làm dở và **tự động lưu nháp tức thì vào trình duyệt ngay sau mỗi lần chọn đáp án**.
  - Chấm điểm ngay khi nộp bài: hiển thị tổng số câu đúng/sai trên 16 câu và đánh dấu đúng/sai từng câu (ẩn đáp án đúng).
- **Quản trị viên / Giáo viên (`#adminTab`)**:
  - Xác thực passcode hoàn toàn phía máy chủ Google Apps Script (không lưu passcode ở mã nguồn frontend).
  - Thể hiện rõ nguồn đề **ETS 2026 — Test 3, Test 4, Test 5, Test 9 và Test 10** trong Quản lý mở khóa đề, Bảng điểm, Xuất CSV, Email thông báo và Chế độ Sửa bài.
  - Nút bật/tắt nhận **Email thông báo bài nộp** (họ tên, tổng điểm, đúng/sai từng câu, thời lượng làm bài).
  - **Chế độ Giáo viên Sửa bài & Highlight 5 màu** trên nền trắng chữ đen (`#FFFFFF` / `#000000`) kèm nút hiện đáp án đúng.
