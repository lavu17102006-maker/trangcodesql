# Trang SQL Studio

Ứng dụng thực hành SQL với cơ sở dữ liệu âm nhạc mẫu trên MySQL hoặc MariaDB. HeidiSQL là công cụ để quản lý/kết nối cơ sở dữ liệu; website kết nối tới cùng server thông qua backend Node.js.

## Chuẩn bị cơ sở dữ liệu

1. Mở HeidiSQL và kết nối tới server MySQL/MariaDB của bạn.
2. Mở file `schema.sql` trong HeidiSQL rồi chạy toàn bộ script để tạo database `trang`, các bảng mẫu và dữ liệu.
3. Tạo file `.env` từ `.env.example`. Điền host, port, tài khoản và mật khẩu trùng với cấu hình kết nối trong HeidiSQL. Nếu database có tên khác `trang`, hãy đổi `DB_NAME` và sửa tiền tố `trang.` trong các truy vấn mẫu.

Không đưa file `.env` hoặc mật khẩu lên GitHub.

## Chạy trên máy

Cần Node.js 18 trở lên, npm và một server MySQL/MariaDB đang chạy.

```sh
npm install
npm run dev
```

Mở địa chỉ Vite in ra trên terminal. Lệnh này chạy giao diện và backend API ở máy bạn. Backend chỉ lắng nghe trên máy cục bộ; không mở cổng API này ra Internet vì trình soạn thảo cho phép chạy câu lệnh SQL.

## Dùng HeidiSQL và website

Bạn có thể chạy SQL ở cả HeidiSQL lẫn website. Cả hai cùng kết nối tới server/database đã cấu hình. Truy vấn `SELECT`, `INSERT`, `UPDATE`, `DELETE` và các lệnh SQL khác có thể làm thay đổi dữ liệu thật trong database; website không tự khôi phục dữ liệu mẫu khi tải lại.

Ví dụ truy vấn:

```sql
SELECT b.ten AS bai_hat, n.ten AS nghe_si, b.luot_nghe
FROM trang.bai_hat b
JOIN trang.album a ON a.id = b.album_id
JOIN trang.nghe_si n ON n.id = a.nghe_si_id
ORDER BY b.luot_nghe DESC
LIMIT 5;
```

Nhập một câu lệnh vào trình soạn thảo rồi bấm **Chạy truy vấn** hoặc dùng `Ctrl+Enter`. Chọn tên bảng ở thanh bên để tạo câu `SELECT` nhanh.

## Triển khai

GitHub Pages chỉ phục vụ file tĩnh, không chạy backend Node.js và không thể kết nối an toàn trực tiếp tới MySQL/MariaDB. Vì vậy, ứng dụng này cần được chạy trên máy có backend hoặc được triển khai cùng backend trên một máy chủ phù hợp; không dùng workflow GitHub Pages để chạy ứng dụng.
