# Hướng dẫn thêm và sửa đề thi (JSON)

Toàn bộ câu hỏi và lý thuyết được tách riêng khỏi code giao diện để bạn có thể tự thêm, sửa hoặc xóa đề bất kỳ lúc nào mà **không cần đụng vào code React**.

---

## 1. Cấu trúc thư mục dữ liệu

```text
src/data/
├── cnxhkh/                    # Môn Chủ nghĩa Xã hội Khoa học (906 câu)
│   ├── meta.json              # Tên môn & tên các chương
│   ├── ly_thuyet.json         # Lý thuyết tóm tắt (9 mục)
│   ├── chuong_5.json          # 174 câu giáo trình Chương 5
│   ├── chuong_6.json          # 171 câu giáo trình Chương 6
│   ├── chuong_7.json          # 176 câu giáo trình Chương 7
│   ├── de_thi_pdf.json        # 38 câu Đề thi PDF
│   ├── van_kien_xiv.json      # 30 câu Văn kiện Đại hội XIV
│   ├── olympic_bo_gd.json     # 215 câu Olympic Bộ GD&ĐT
│   ├── de_tong_hop_50.json    # 50 câu Đề tổng hợp
│   └── chuong_5_dhbk.json     # 52 câu Chương 5 ĐHBK TP.HCM
└── pldc/                      # Môn Pháp luật Đại cương (255 câu)
    ├── meta.json              # Tên môn & tên các chương
    ├── ly_thuyet.json         # Lý thuyết tóm tắt (8 chương)
    ├── de_mau_1.json          # 50 câu Đề thi mẫu số 1
    ├── de_mau_2.json          # 50 câu Đề thi mẫu số 2
    ├── bo_40_cau.json         # 40 câu Bộ 40 câu tổng hợp
    └── ngan_hang_chon_loc.json# 115 câu Ngân hàng chọn lọc
```

> **Tự động nhận đề mới:** Web dùng `import.meta.glob`, nên bạn chỉ cần thả thêm một file `.json` mới vào `src/data/cnxhkh/` hoặc `src/data/pldc/`. Số câu, danh sách chương và danh sách đề sẽ **tự tính lại hoàn toàn**.

---

## 2. Định dạng một câu hỏi chuẩn

Mỗi file đề là một mảng JSON `[ ... ]`, mỗi phần tử gồm các trường:

| Trường | Bắt buộc | Kiểu | Mô tả |
| :--- | :---: | :--- | :--- |
| `id` | Có | `string` | Mã duy nhất trên toàn hệ thống (không trùng). **Không đổi `id` của câu cũ** để giữ nguyên tiến độ đã lưu. |
| `chapter` | Có | `number` | Số chương (số nguyên `>= 1`, ví dụ `1`, `5`, `6`). |
| `question` | Có | `string` | Nội dung câu hỏi. |
| `options` | Có | `string[]` | Mảng các phương án (tối thiểu 2 đáp án, thường là 4). |
| `answerIndex` | Có | `number` | Chỉ số đáp án đúng bắt đầu từ `0`: `0 = A`, `1 = B`, `2 = C`, `3 = D`. |
| `explanation` | Không | `string` | Giải thích đáp án (có thể để `""` nếu chưa có). |
| `textbookRef` | Không | `string` | Nguồn tham khảo ngắn (ví dụ: `"Giáo trình tr. 46"`). |
| `difficulty` | Không | `string` | Một trong: `"Dễ"`, `"Trung bình"`, `"Khó"`, `"Vận dụng cao"`. |
| `deckLabel` | Không | `string` | Tên hiển thị ngắn gọn của bộ đề trên web. |
| `section` | Không | `string` | Mã mục lý thuyết liên kết (ví dụ: `"5.1"`, `"L3"`). |

### Ví dụ mẫu (copy & dán để thêm đề mới)

Ví dụ tạo file `src/data/pldc/de_on_tap_moi.json`:

```json
[
  {
    "id": "pldc-moi-1",
    "chapter": 1,
    "section": "L1",
    "difficulty": "Dễ",
    "question": "Nhà nước có hai chức năng cơ bản nào sau đây?",
    "options": [
      "Đối nội và đối ngoại",
      "Lập pháp và tư pháp",
      "Kinh tế và văn hóa",
      "Thu thuế và ngoại giao"
    ],
    "answerIndex": 0,
    "explanation": "Mọi nhà nước đều thực hiện hai nhóm chức năng lớn là đối nội và đối ngoại.",
    "textbookRef": "Đề ôn tập mới • Câu 1",
    "deckLabel": "Đề ôn tập mới"
  },
  {
    "id": "pldc-moi-2",
    "chapter": 2,
    "section": "L2",
    "difficulty": "Trung bình",
    "question": "Cơ quan thường trực của Quốc hội là cơ quan nào?",
    "options": [
      "Chính phủ",
      "Ủy ban Thường vụ Quốc hội",
      "Tòa án nhân dân tối cao",
      "Viện kiểm sát nhân dân tối cao"
    ],
    "answerIndex": 1,
    "explanation": "",
    "textbookRef": "Đề ôn tập mới • Câu 2",
    "deckLabel": "Đề ôn tập mới"
  }
]
```

---

## 3. Cách sửa một câu hỏi có sẵn

1. Mở đúng file JSON chứa câu đó trong `src/data/cnxhkh/` hoặc `src/data/pldc/`.
2. Tìm theo nội dung hoặc `id`.
3. Sửa `question`, `options`, `answerIndex`, hoặc `explanation`.
4. **Giữ nguyên trường `id`** để tài khoản của bạn và Supabase không bị mất lịch sử đã làm.

---

## 4. Kiểm tra lỗi định dạng & trùng ID

Ứng dụng kiểm tra dữ liệu theo **2 lớp**:

### Lớp 1: Chạy lệnh kiểm tra trước khi đẩy lên GitHub / Vercel
```bash
npm run validate
```

Các lỗi thường gặp và cách sửa:
- `Lỗi cú pháp JSON`: thường do thiếu dấu phẩy `,`, dư dấu phẩy cuối mảng `[a, b,]`, hoặc quên đóng ngoặc kép `"`.
- `trùng id "..."`: hai câu hỏi (trong cùng file hoặc khác file) có chung mã `id` → đổi một trong hai sang mã mới (ví dụ thêm tiền tố tên file như `pldc-moi-1`).
- `"answerIndex" không hợp lệ`: số vượt ngoài `0..options.length-1` (với 4 đáp án A/B/C/D chỉ được dùng `0`, `1`, `2`, `3`).
- `"options" phải có tối thiểu 2 đáp án`: có đáp án bị bỏ trống `""` hoặc không phải mảng.
- `file đề phải là mảng JSON [...]`: quên cặp ngoặc vuông `[` ở đầu và `]` ở cuối file.

### Lớp 2: Báo lỗi trực tiếp trên web
Nếu file đề sai định dạng hoặc trùng `id` khi mở web, ứng dụng sẽ bỏ qua đúng câu lỗi đó (không làm sập trang) và **hiển thị một dải cảnh báo rõ ràng** nêu đúng tên file và mã câu bị lỗi để bạn sửa lại nhanh chóng.
