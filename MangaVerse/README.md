# MangaVerse

Website đọc truyện tranh responsive dùng React, Vite, Tailwind CSS, React Router và Lucide React. Dự án chạy hoàn toàn trong trình duyệt, không cần backend hoặc tài khoản.

## Chạy trong VS Code

1. Cài Node.js bản LTS từ https://nodejs.org/ (npm được cài kèm).
2. Mở terminal tại thư mục `MangaVerse`.
3. Chạy:

   ```bash
   npm install
   npm run dev
   ```

4. Mở URL Vite hiển thị trong terminal (thường là http://localhost:5173).

Để kiểm tra bản production, chạy `npm run build`, rồi `npm run preview`.

## Dữ liệu demo và hình ảnh

`src/data/stories.js` tạo 20 bộ truyện hư cấu, mỗi bộ có 5 chapter riêng (100 chapter tổng cộng). Mỗi chapter có 8 ảnh SVG minh họa được tạo tại chỗ, với cảnh và số trang phù hợp từng truyện/chapter. Tổng cộng có 800 trang placeholder. Chúng được gắn nhãn **MINH HỌA PLACEHOLDER** trong ảnh và giao diện; đây không phải tranh truyện hoàn chỉnh, không phải ảnh được tạo bằng AI, và không được giới thiệu như vậy. Ảnh bìa cũng là SVG minh họa.

Để thêm ảnh thật, đặt JPG, PNG hoặc WEBP trong thư mục theo quy ước:

```text
public/stories/story-01/chapters/chapter-01/001.webp
public/stories/story-01/chapters/chapter-01/002.webp
```

Sau đó sửa `images` của chapter tương ứng trong `src/data/stories.js` hoặc trang **Quản lý dữ liệu** để liệt kê đường dẫn chính xác, ví dụ:

```json
{
  "src": "/stories/story-01/chapters/chapter-01/001.webp",
  "alt": "Mô tả trang 1",
  "placeholder": false
}
```

Trình duyệt tải ảnh theo đúng thứ tự trong `chapter.images`; ứng dụng tĩnh không thể tự liệt kê file trong thư mục, nên cần cập nhật danh sách này khi thêm ảnh. Nếu ảnh lỗi, trình đọc hiển thị thông báo thay vì âm thầm thay thế bằng một ảnh khác.

## Chức năng

- Tìm kiếm tức thời theo tên; lọc thư viện theo thể loại.
- Trang chi tiết và chapter có URL `/story/{storyId}` và `/story/{storyId}/chapter/{number}`.
- Chuyển chapter trong cùng truyện, chọn chapter, đọc dọc, đổi chiều rộng ảnh, toàn màn hình và thanh tiến trình.
- Lưu chapter gần nhất, thời điểm đọc và vị trí cuộn theo chapter trong trình duyệt.
- Lưu/xóa truyện yêu thích, quản lý lịch sử và đổi giao diện sáng/tối.
- **Quản lý dữ liệu** ở cuối trang: sửa JSON truyện, chapter, bìa và ảnh; lưu LocalStorage, tải JSON hoặc khôi phục dữ liệu mẫu.
- Giao diện responsive, loading ảnh và thông báo lỗi tải ảnh.

Thay đổi ở trang quản lý chỉ lưu trong LocalStorage của trình duyệt hiện tại. Muốn đưa dữ liệu vào source dự án, hãy cập nhật `src/data/stories.js` và các file trong `public/stories/`. Có thể xóa khóa `mangaverse:*` trong LocalStorage để xóa cài đặt, lịch sử và yêu thích đã lưu.
