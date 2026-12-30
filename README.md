# Study Studio 2.0 — Nền tảng ôn tập CNXHKH & Pháp luật Đại cương

![Version](https://img.shields.io/badge/version-2.0.0-8d6ec9?style=flat-square)
![React](https://img.shields.io/badge/React-19.0-61dafb?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.2-646cff?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Optional_Cloud_Sync-3ecf8e?style=flat-square&logo=supabase&logoColor=white)

Ứng dụng web ôn tập trắc nghiệm đa môn học theo phong cách **Bento Studio Pastel 2.0**, hỗ trợ giao diện Sáng / Tối, luyện tập xác nhận đáp án trước khi chấm (**Submit-before-reveal**), thi thử tính giờ, tra cứu lý thuyết theo chương, lưu tiến độ độc lập từng môn trên trình duyệt và đồng bộ đám mây tự động qua **Supabase**.

---

## 1. Tổng quan ngân hàng dữ liệu

Tổng cộng **1.161 câu hỏi trắc nghiệm** kèm giải thích và căn cứ tham khảo:

### Môn 1: Chủ nghĩa Xã hội Khoa học (CNXHKH) — 906 câu

| Bộ dữ liệu | Tệp nguồn | Số câu | Phạm vi |
| :--- | :--- | :---: | :--- |
| Ngân hàng giáo trình | `src/data/questions.json` | **521** | Chương 5 (174), Chương 6 (171), Chương 7 (176) — tr. 46–81 |
| Đề thi PDF & Văn kiện XIV | `src/data/updatedExams.json` | **68** | 38 câu Đề thi PDF (có câu Đúng/Sai) + 30 câu Văn kiện Đại hội XIV |
| Ngân hàng Olympic Bộ GD&ĐT | `src/data/cnxhExtraDecks.json` | **215** | Đầy đủ Chương 1–7, đối chiếu khớp bảng đáp án gốc (tr. 38–39) |
| Đề trắc nghiệm tổng hợp | `src/data/cnxhExtraDecks.json` | **50** | Tổng hợp trọng tâm ôn thi cuối kỳ (Chương 2–7) |
| Bộ câu hỏi Chương 5 (ĐHBK) | `src/data/cnxhExtraDecks.json` | **52** | Cơ cấu xã hội - giai cấp & liên minh giai cấp, tầng lớp (HK223) |
| Tóm tắt lý thuyết | `src/data/theory.ts` | **9 mục** | Mục `5.1` – `7.3` bám sát giáo trình |

### Môn 2: Pháp luật Đại cương (PLĐC) — 255 câu

| Bộ đề | Giá trị `deck` | Số câu | Ghi chú |
| :--- | :--- | :---: | :--- |
| Đề thi mẫu số 1 | `dm1` | **50** | Theo tài liệu VnDoc, giữ nguyên thứ tự phương án theo bảng đáp án tr. 16 |
| Đề thi mẫu số 2 | `dm2` | **50** | Theo tài liệu VnDoc, giữ nguyên thứ tự phương án theo bảng đáp án tr. 25 |
| Bộ 40 câu tổng hợp | `s40` | **40** | Tổng hợp từ tài liệu SinhVienThamDinh (có ghi chú đính chính theo BLLĐ) |
| Ngân hàng chọn lọc | `bank` | **115** | Đã xác minh đáp án chuẩn, phủ đều 8 chương |
| Tóm tắt lý thuyết | `src/data/lawTheory.ts` | **8 chương** | Từ Chương 1 (`L1`) đến Chương 8 (`L8`) |

> **Phân bố theo chương (PLĐC):** Ch.1 = 40 • Ch.2 = 36 • Ch.3 = 67 • Ch.4 = 23 • Ch.5 = 15 • Ch.6 = 31 • Ch.7 = 28 • Ch.8 = 15.

> **Lưu ý về tính thời sự của dữ liệu đề gốc:** Một số đề thi mẫu cũ tham chiếu mốc lịch sử trước sửa đổi (Cương lĩnh 1991, Hiến pháp 1992, BLDS 2005, BLHS 1999 hoặc số liệu thống kê cũ). Ứng dụng giữ nguyên đáp án theo bảng đáp án gốc của đề để thuận tiện đối chiếu và bổ sung ghi chú cập nhật (Cương lĩnh 2011, Hiến pháp 2013, BLDS 2015, BLHS 2015) ngay trong phần giải thích.

---

## 2. Tính năng chính

- **Trang chủ đa môn học (Subject Hub):** 2 thẻ môn học riêng biệt với hệ màu chủ đề độc lập (`CNXHKH`: Peach / Dusty Rose / Lilac; `PLĐC`: Periwinkle Indigo / Sage Mint), hiển thị tiến độ, độ chính xác, chuỗi ngày học và tổng lượt thi.
- **Luyện tập chuẩn xác (Submit-before-reveal):** Chọn phương án chỉ đánh dấu *Đã chọn*, kết quả đúng/sai và giải thích chỉ hiển thị sau khi bấm **Xác nhận đáp án (Submit)** hoặc nhấn **`Enter`**. Hỗ trợ làm lại từng câu, lọc theo chương/mục/bộ đề/độ khó, tìm kiếm từ khóa, ôn lại câu sai và đánh dấu (bookmark).
- **Thi thử & thư mục đề theo nguồn:**
  - `CNXHKH`: Thư mục **Đề thi update** (6 bộ đề, tổng 385 câu) + trình tạo đề ngẫu nhiên từ 521 câu giáo trình (20/40/50/60 câu, 15/30/45 phút).
  - `PLĐC`: Thư mục **Bộ đề thi mẫu PLĐC** (Đề mẫu 1, Đề mẫu 2, Bộ 40 câu) + trình tạo đề ngẫu nhiên từ toàn bộ 8 chương.
  - Mọi bộ đề đều hỗ trợ cả 2 chế độ: **Luyện có Submit & giải thích** và **Thi tính giờ thang điểm 10**.
- **Tra cứu lý thuyết tích hợp:** Trang lý thuyết đầy đủ kèm ngăn kéo (`TheoryDrawer`) mở nhanh ngay trong câu hỏi đang luyện.
- **Thống kê & thành tích độc lập từng môn:** Theo dõi tiến độ theo chương, độ chính xác theo mức độ khó, biểu đồ 7 ngày gần nhất, chuỗi ngày học liên tiếp (streak), 9 huy hiệu thành tích và lịch sử thi thử.
- **Bảo vệ chống thoát/tải lại nhầm:**
  - Chặn thao tác kéo-xuống-tải-lại (`overscroll-behavior-y: contain`).
  - Bắt sự kiện `popstate` (vuốt quay lại trên di động / nút Back) và hiển thị thẻ cảnh báo trước khi rời trang.
  - Kích hoạt xác nhận mặc định của trình duyệt (`beforeunload`) khi reload hoặc đóng tab.
- **Lưu trữ 2 lớp & sao lưu JSON:** Hoạt động tức thì bằng `localStorage` mà không cần cấu hình backend, hỗ trợ **Xuất / Nhập JSON** để sao lưu thủ công và tự động đồng bộ ngầm qua **Supabase Cloud** khi có cấu hình.

---

## 3. Phím tắt hỗ trợ

| Phím | Chức năng |
| :--- | :--- |
| `↑` / `↓` | Di chuyển chọn phương án trước khi xác nhận |
| `1` – `4` | Chọn trực tiếp phương án A / B / C / D |
| `Enter` | Lần 1: Xác nhận đáp án (Submit) • Lần 2: Chuyển sang câu tiếp theo |
| `←` / `→` | Chuyển câu trước / câu tiếp theo |
| `B` | Đánh dấu / bỏ đánh dấu câu hỏi hiện tại |

---

## 4. Kiến trúc hệ thống & đồng bộ dữ liệu

Ứng dụng là **SPA chạy hoàn toàn phía trình duyệt** (không yêu cầu backend/server riêng). Khi bật đồng bộ đám mây, frontend kết nối trực tiếp tới Supabase thông qua **`@supabase/supabase-js`** (không cần cài `@supabase/server`).

```mermaid
flowchart LR
    UI["React 19 + TypeScript UI"] --> State["Per-Subject StudyState\n(cnxh | pldc)"]
    State --> Local["localStorage\ncnxhkh_lg_state_v1_*\npldc_state_v1_*"]
    State -. "Debounced auto-sync (1.2s)\nkhi đăng nhập Cloud" .-> Supa["Supabase PostgreSQL\npublic.user_study_state"]
    State --> JSON["Xuất / Nhập JSON"]
```

- **Tương thích tiến độ cũ:** Dữ liệu CNXHKH giữ nguyên khóa `cnxhkh_lg_state_v1_{userId|'guest'}`; dữ liệu PLĐC dùng khóa riêng `pldc_state_v1_{userId|'guest'}`.
- **Lưu trữ Supabase một dòng mỗi tài khoản:** Bảng `public.user_study_state` dùng `user_id` kiểu `uuid` khớp `auth.uid()` (Row Level Security). Trong cột `state_json`, dữ liệu CNXHKH đặt ở cấp ngoài và dữ liệu PLĐC lưu tại trường `_pldc` — đảm bảo không xung đột và không cần thay đổi schema SQL.

---

## 5. Cấu trúc thư mục

```text
.
├── index.html                  # Metadata & Google Font (Be Vietnam Pro)
├── package.json                # Dependencies & build scripts
├── supabase_schema.sql         # Schema bảng & RLS policies cho Supabase
├── vercel.json                 # Cấu hình rewrite SPA cho Vercel
├── .env.example                # Mẫu biến môi trường Supabase
└── src/
    ├── App.tsx                 # Điều phối đa môn, đồng bộ ngầm & leave-guard
    ├── index.css               # Design tokens Bento Studio Pastel 2.0 (Light/Dark)
    ├── types.ts                # Kiểu dữ liệu & metadata 2 môn học
    ├── lib/
    │   ├── storage.ts          # Quản lý localStorage, auth & đồng bộ Supabase
    │   ├── supabase.ts         # Khởi tạo Supabase client (optional)
    │   └── achievements.ts     # Tính toán huy hiệu thành tích theo môn
    ├── data/
    │   ├── questions.json      # CNXHKH: 521 câu giáo trình (Ch.5–7)
    │   ├── updatedExams.json   # CNXHKH: 68 câu PDF & Văn kiện Đại hội XIV
    │   ├── cnxhExtraDecks.json # CNXHKH: 317 câu (Olympic, Tổng hợp 50, Ch.5 ĐHBK)
    │   ├── theory.ts           # CNXHKH: 9 mục lý thuyết
    │   ├── lawQuestions.json   # PLĐC: 255 câu (dm1, dm2, s40, bank)
    │   └── lawTheory.ts        # PLĐC: 8 chương lý thuyết
    └── components/
        ├── SubjectHubView.tsx  # Trang chủ 2 môn học
        ├── HomeView.tsx        # Tổng quan từng môn
        ├── PracticeView.tsx    # Chế độ luyện tập (Submit & bàn phím)
        ├── ExamView.tsx        # Bộ đề mẫu, Đề thi update & thi tính giờ
        ├── TheoryView.tsx      # Trang tra cứu lý thuyết
        ├── TheoryDrawer.tsx    # Ngăn kéo xem nhanh lý thuyết
        ├── StatsView.tsx       # Thống kê, biểu đồ 7 ngày & huy hiệu
        ├── WelcomeModal.tsx    # Hộp thoại chào mừng theo khung giờ
        ├── AuthModal.tsx       # Đăng nhập, đăng ký & Xuất/Nhập JSON
        └── GlassUI.tsx         # Thành phần UI dùng chung
```

---

## 6. Cài đặt & chạy cục bộ

Yêu cầu: **Node.js 18+**

```bash
npm install
npm run dev
```

Kiểm tra kiểu dữ liệu và build bản production:

```bash
npx tsc --noEmit
npm run build
npm run preview
```

---

## 7. Triển khai lên Vercel

1. Đẩy toàn bộ mã nguồn lên repository GitHub (chỉ cần các tệp nguồn, không cần tải lên `node_modules/` hay `dist/`).
2. Truy cập [vercel.com](https://vercel.com) → **Add New Project** → chọn repository.
3. Vercel tự nhận preset **Vite** (`Build Command: npm run build`, `Output Directory: dist`). Nhấn **Deploy**.

### Cấu hình Supabase Cloud (tùy chọn)

1. Tạo project tại [supabase.com](https://supabase.com).
2. Vào **SQL Editor**, dán và chạy toàn bộ tệp `supabase_schema.sql`.
3. Vào **Project Settings → API**, lấy `Project URL` và `anon public key`.
4. Trên **Vercel → Settings → Environment Variables**, thêm 2 biến:

```env
VITE_SUPABASE_URL=<Project URL>
VITE_SUPABASE_ANON_KEY=<anon public key>
```

5. **Redeploy** dự án trên Vercel để áp dụng biến môi trường. Khi chạy cục bộ, có thể sao chép `.env.example` thành `.env.local` và điền 2 giá trị tương tự.

---

## 8. Công nghệ sử dụng

- **Core:** React 19, TypeScript 5.7, Vite 6.2
- **Styling & Animation:** Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion 12, Lucide React
- **Persistence & Sync:** Browser `localStorage`, JSON Backup/Restore, Supabase JS v2 (Auth + PostgreSQL RLS)
- **Hosting:** Vercel (SPA routing qua `vercel.json`)
