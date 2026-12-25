# SWT301 Practice Test

Ứng dụng Flask chạy trên máy cá nhân. Mỗi đề thi chọn 60 câu từ ảnh và ghi chú trong SWT.pdf. Phiên bài làm nằm trong SQLite, Flask Session xác định phiên hiện tại, còn LocalStorage lưu bản nháp và lịch sử trên trình duyệt.

## Khởi động trên Windows

Chạy từ thư mục dự án trong PowerShell. Môi trường ảo đã được tạo trên máy hiện tại.

```powershell
& ./.venv/Scripts/python.exe app.py
```

Mở http://127.0.0.1:5000. Chọn **Bắt đầu làm bài** hoặc **Tiếp tục làm bài**. Kết quả và đáp án hiện sau khi xác nhận nộp. Chế độ ôn câu sai chỉ dùng những câu đã trả lời sai. Điểm của phiên ôn tính trên số câu của phiên đó.

Khi thiết lập dự án trên máy khác, cài Python và Tesseract OCR với dữ liệu tiếng Anh. Dùng Python để tạo môi trường ảo bằng `python -m venv .venv`, rồi chạy `& ./.venv/Scripts/python.exe -m pip install -r requirements.txt`.

## Ngân hàng câu hỏi

Bản trích xuất hiện tại đã đọc 386 trang, chọn 360 câu (356 câu chọn đơn, 4 câu chọn nhiều), loại 21 trang (gồm 1 câu trùng) và giữ 5 trang để kiểm tra. Các trang chờ có ghi chú không đủ rõ hoặc nội dung đã bị cắt trong ảnh chụp nguồn.

Dữ liệu đã trích xuất nằm trong `data/questions.json`. Có thể chạy lại khi cần.

```powershell
& ./.venv/Scripts/python.exe extract_questions.py
```

Nếu Tesseract nằm ngoài PATH và thư mục cài mặc định trên Windows, đặt biến môi trường `TESSERACT_CMD` thành đường dẫn tới tệp thực thi. Bộ trích xuất nhận diện các cạnh slide trong ảnh chụp, đọc lớp văn bản PDF theo vùng, dùng OCR khi cần và lưu ảnh PNG theo số trang nguồn. Chi tiết loại trừ và các trang cần kiểm tra nằm trong `data/extraction_report.json`. Tệp `data/extraction_pages.json` chứa kết quả trung gian của từng trang.

## Xác minh thủ công

```powershell
& ./.venv/Scripts/python.exe review_questions.py
```

Mở http://127.0.0.1:5001. Chọn một trang đang chờ kiểm tra rồi mở ảnh toàn trang để đối chiếu phần ghi chú. Nhập các ký hiệu đúng theo thứ tự, phân cách bằng dấu phẩy, sau đó nhấn **Xác nhận** nếu ảnh đầy đủ và ghi chú rõ ràng. Thay đổi được ghi vào `data/manual.json` và áp dụng ngay cho đề mới. Có thể tạo lại ngân hàng từ dữ liệu đã đọc bằng `extract_questions.py --rebuild`.

Chạy công cụ quản lý trên loopback. Thư mục `data` chứa khóa đáp án và thông tin rà soát. Khi di chuyển dự án, giữ chúng ngoài thư mục static.

## Kiểm thử

```powershell
& ./.venv/Scripts/python.exe -m unittest discover -s tests -v
```

Để chạy kiểm thử giao diện với Microsoft Edge, khởi động cả hai máy chủ ở trên, cài Playwright trong môi trường ảo rồi chạy:

```powershell
& ./.venv/Scripts/python.exe -m pip install playwright
& ./.venv/Scripts/python.exe tests/browser_check.py
```