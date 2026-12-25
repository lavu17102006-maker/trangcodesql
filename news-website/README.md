# Tin Mạch

Website tin tức tiếng Việt dùng HTML, CSS và JavaScript thuần; có backend Node.js nhỏ để lấy metadata bài viết công khai từ Dân trí và tránh CORS.

## Công nghệ

- Frontend: HTML5, CSS3, JavaScript ES modules.
- Backend: Node.js 20+, Express 5, Cheerio.
- Lưu dữ liệu trình duyệt: LocalStorage; backend không lưu bài viết lâu dài.

## Chạy dự án

```bash
npm install
npm start
```

Mở http://localhost:4173. Không mở HTML bằng `file://` vì trình duyệt chặn tải JSON và API. Dừng server bằng Ctrl+C.

## Cấu trúc

- `index.html`, `category.html`, `article.html`: trang chủ, chuyên mục và chi tiết.
- `crawler.html`: giao diện crawler.
- `css/`: giao diện và responsive.
- `js/storage.js`: chuẩn hóa và API LocalStorage.
- `js/app.js`, `js/crawler.js`, `js/utils.js`: giao diện và tiện ích.
- `server/server.js`, `server/scraper.js`: API crawler, đồng bộ tin mới và phân tích HTML nguồn.
- `data/categories.json`, `data/posts.json`: dữ liệu ban đầu.
- `data/collection-report.json`: số lượng đã xác minh và ghi chú giới hạn.
- `scripts/collect.js`: thử thu thập tối đa 10 bài cho mỗi chuyên mục chính.
- `tests/`: kiểm tra URL và parser bằng Node.js built-in test runner.

## Dữ liệu và chuẩn hóa

Cây chuyên mục trong `categories.json` được lập từ các mục và URL hiển thị công khai trên trang chủ Dân trí đã kiểm tra ngày 18/10/2026; các nhánh chưa xác minh không được tự thêm. `posts.json` hiện có 220 URL bài đã thu thập qua backend. 201 bài có nội dung body, 211 có ngày đăng và cả 220 đều có URL ảnh. Trường không lấy được từ nguồn được để trống, không suy diễn.

Schema lưu trong ứng dụng thống nhất `author`, `category`, `content` thành chuỗi và có trường `image`. `normalizePost()` chấp nhận author object hoặc string, category array hoặc string rồi chuẩn hóa về chuỗi; các trường dư từ đầu vào được giữ lại. Nguồn gốc vẫn được giữ qua `source` và URL gốc. UI tạo các phần tử DOM bằng `textContent`, không chèn HTML bài báo.

Khi tải lần đầu, dữ liệu JSON được sao chép vào LocalStorage. Khi mở trang chủ/chuyên mục, frontend đồng bộ tối đa 8 bài mới qua `/api/latest`; backend lấy danh sách trực tiếp từ Dân trí, cache tối đa 90 giây và không lưu bài lâu dài. Bài live được hợp nhất vào LocalStorage, dữ liệu người dùng khác không bị xóa khi refresh. Nút “Cập nhật tin” yêu cầu lấy mới ngoài cache. `savePost()` và `importPosts()` chống trùng bằng ID/URL. Có thể gọi các hàm `getCategories()`, `getPosts()`, `getPostById(id)`, `getPostsByCategory(id)`, `deletePost(id)`, `importPosts(data)` từ `js/storage.js`.

## Thu thập bài viết

Vào mục Công cụ thu thập, nhập URL bài viết hợp lệ thuộc `https://dantri.com.vn/`, sau đó thu thập, lưu và mở bài. Backend giới hạn đúng hostname, HTTPS, mẫu đường dẫn bài viết, timeout, kích thước HTML, redirect và JSON request; không nhận URL IP, cổng tùy ý hay domain gần giống. Nếu trang chặn, đổi HTML hoặc không cung cấp metadata, giao diện hiển thị lỗi thay vì tạo dữ liệu thay thế.

Để thử thu thập ban đầu từ các chuyên mục chính:

```bash
npm run collect
```

Lệnh này chờ giữa các request, lấy tối đa số bài còn thiếu để hướng tới 10 bài tổng cho mỗi chuyên mục chính và cập nhật `data/posts.json` cùng báo cáo. Lượt xác minh hiện có 10 bài ở 21 chuyên mục chính; “Tin mới” là danh sách tổng hợp, còn DT360 không trả về bài báo chuẩn nên được ghi là thiếu 10. Xem `data/collection-report.json`; không chạy thường xuyên để tránh tải nguồn không cần thiết. Chỉ dùng dữ liệu công khai và tôn trọng điều khoản, giới hạn truy cập của nguồn.

## Kiểm tra

```bash
npm test
```

Mười kiểm thử tự động bao gồm URL, chặn domain giả/HTTP/đường dẫn không phải bài, lấy link mới, trích xuất metadata/schema JSON-LD, chuẩn hóa, lọc category lồng, import chống trùng, đồng bộ phiên bản seed/tombstone và khôi phục chủ ý qua import. Giao diện đã kiểm tra trên browser ở 375, 768, 1024 và 1440 px; trang có nút đồng bộ live, ảnh CDN và luồng lưu/mở/reload LocalStorage.

## Đưa lên GitHub

Tạo repository mới trên GitHub, rồi từ thư mục dự án chạy `git init`, `git add .`, `git commit -m "Tao website tin tuc Tin Mach"`, thêm remote repository của bạn và `git push -u origin main`. Không đưa thông tin xác thực hoặc dữ liệu cá nhân vào repository.

## Trạng thái và giới hạn

Nguồn trang chủ xác nhận được 23 mục danh sách/chuyên mục (không tính Trang chủ), có nhánh con trong JSON. Bộ dữ liệu có 220 URL duy nhất: 210 bài thuộc 21 chuyên mục chính, 10 bài nằm trong các chuyên mục con đã xác minh. 19 bài chưa có toàn văn và 9 bài chưa có ngày; toàn bộ 220 có ảnh URL. DT360 không trả về bài viết theo cấu trúc báo, nên không được lấp bằng nội dung giả. API live phụ thuộc khả năng truy cập và cấu trúc HTML công khai tại thời điểm chạy.