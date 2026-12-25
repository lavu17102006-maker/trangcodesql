# 日本語 Vocabulary Lab

Ứng dụng học từ vựng tiếng Nhật chạy hoàn toàn trên trình duyệt bằng HTML5, CSS3 và JavaScript ES6. Dữ liệu, lịch sử quiz và thống kê được lưu trong `localStorage`.

## Chạy project

1. Cài [Visual Studio Code](https://code.visualstudio.com/).
2. Cài extension **Live Server**.
3. Mở folder `japanese-vocabulary` trong VS Code.
4. Chuột phải vào `index.html` và chọn **Open with Live Server**.
5. Website sẽ mở ở địa chỉ tương tự `http://127.0.0.1:5500/`.

Không cần backend hoặc bước build. Excel được đọc bằng SheetJS CDN, vì vậy cần internet khi dùng file `.xlsx`/`.xls` lần đầu.

## Định dạng file nhập

CSV cần có header, ví dụ:

```csv
kanji,hiragana,meaning,category
学校,がっこう,trường học,N5
先生,せんせい,giáo viên,N5
```

Excel dùng sheet đầu tiên với các cột `Kanji`, `Hiragana`, `Meaning`, `Category`. JSON là một mảng object:

```json
[{"kanji":"学校","hiragana":"がっこう","meaning":"trường học","category":"N5"}]
```

TXT dùng một từ trên mỗi dòng, các trường cách nhau bằng dấu `|`:

```text
学校|がっこう|trường học|N5
先生|せんせい|giáo viên|N5
```

Ứng dụng nhận diện các tên cột phổ biến như `漢字`, `kana`, `reading`, `読み`, `nghĩa`, `vietnamese`, `level`, `jlpt`. Dòng thiếu hiragana hoặc nghĩa, dòng trống và từ trùng hoàn toàn sẽ bị loại bỏ. Kanji có thể để trống.

## Chức năng

- Flashcard lật thẻ, đánh dấu nhớ/không nhớ.
- Quiz 4 dạng câu hỏi, 4 đáp án ngẫu nhiên, ưu tiên từ hay sai.
- Từ sai, quiz ôn lại, thống kê và lịch sử học.
- Nhập file và xem trước, thêm hoặc thay thế danh sách.
- Thêm/sửa/xóa từ thủ công, tìm kiếm và lọc category.
- Xuất danh sách hiện tại ra CSV hoặc JSON.
- Nút xóa toàn bộ dữ liệu có xác nhận.
