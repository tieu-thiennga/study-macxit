# CNXHKH Liquid Glass — Web ôn tập 521 câu Chương 5, 6, 7

Ứng dụng web trắc nghiệm phong cách **Apple Liquid Glass** cho môn **Nhập môn Chủ nghĩa Xã hội Khoa học** (Chương 5 – 6 – 7), tích hợp đầy đủ **521 câu hỏi** đồng bộ chính xác với file Word `Ngan_Hang_Cau_Hoi_CNXHKH_Chuong_5_6_7.docx` và **9 thẻ tóm tắt lý thuyết** bám sát giáo trình đính kèm (tr. 46–81).

## Tính năng nổi bật
- **Giao diện Liquid Glass** hiện đại (kính mờ đa lớp, nền aurora mềm, nút pill, Dark/Light mode), responsive hoàn chỉnh cho cả máy tính và điện thoại.
- **Thông báo chào mừng** khi mở web hiển thị đúng tiến độ đang làm dở + nút vào học/thi thử nhanh.
- **Tài khoản & Lưu vết 2 lớp**:
  - **Chế độ mặc định (`localStorage`)**: Dùng ngay không cần cấu hình, kèm nút **Xuất / Nhập JSON** để chuyển tiến độ qua lại giữa các máy.
  - **Chế độ Cloud (`Supabase`)**: Khi thêm 2 biến môi trường bên dưới trên Vercel, tài khoản & tiến độ tự động đồng bộ trên **mọi thiết bị**.
- **Luyện tập thông minh**: Lọc theo Chương / Mục / 4 mức độ khó (`Dễ`, `Trung bình`, `Khó`, `Vận dụng cao`), tìm kiếm từ khóa, ôn lại câu sai, đánh dấu (bookmark), phím tắt (`1–4`, `←/→`, `Enter`, `B`), mở nhanh **Lý thuyết giáo trình** ngay khi làm câu khó.
- **Phòng thi thử tính giờ**: Trộn ngẫu nhiên 20/40/50/60 câu, đồng hồ đếm ngược, gắn cờ câu phân vân, chấm thang điểm 10 và xem lại từng câu kèm giải thích.
- **Bảng thành tích**: Tiến độ từng chương, % đúng theo độ khó, biểu đồ 7 ngày gần nhất, chuỗi ngày học liên tiếp (streak), 9 huy hiệu thành tích và lịch sử thi thử.

## 1. Chạy thử trên máy (Local)
```bash
npm install
npm run dev
```

## 2. Deploy lên Vercel (1 click)
1. Push thư mục `cnxhkh-liquid-glass` lên GitHub.
2. Vào [vercel.com](https://vercel.com) → **Add New Project** → chọn repo GitHub vừa tạo.
3. Framework tự nhận là **Vite** (`Build Command: npm run build`, `Output Directory: dist`). Nhấn **Deploy**.

## 3. (Tùy chọn) Bật đồng bộ tài khoản đa thiết bị với Supabase (miễn phí)
1. Tạo project miễn phí tại [supabase.com](https://supabase.com).
2. Vào **SQL Editor**, copy & chạy toàn bộ nội dung file `supabase_schema.sql` trong thư mục này.
3. Vào **Project Settings → API**, lấy `Project URL` và `anon public key`.
4. Trên **Vercel → Settings → Environment Variables**, thêm 2 biến:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Redeploy trên Vercel là xong!
