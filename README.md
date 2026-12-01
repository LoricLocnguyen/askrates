# Askrates — Socratic Tutor (Next.js)

Agent truy vấn ý tưởng khởi nghiệp kiểu Socrates của **TSS TEAM** (FU Startup Club):
hỏi 8–12 lượt, mỗi lượt một câu, không bịa số liệu, cuối phiên ra thẻ kết quả 4 trục
(Vấn đề · Bằng chứng · Kinh tế đơn vị · Lợi thế) + 3 câu hỏi chưa trả lời được.

## Công nghệ

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS v3 + shadcn/ui (navigation-menu ở `src/components/ui/`)
- Three.js — nền shader WebGL 3 view (Trang chủ / Cách hoạt động / Rubric)
- Engine truy vấn Socrates ở `src/lib/engine.ts` (bản mẫu — luật hỏi chính thức: Trân & Kim Anh)
- Phiên làm việc lưu bằng localStorage trên trình duyệt người dùng
- Font (Inter, Pixelify Sans) và logo TSS được nhúng dạng data URI trong `src/lib/assets.ts` — repo tự chứa, không cần file media rời

## Chạy local

```bash
npm install
npm run dev
# mở http://localhost:3000
```

Build production: `npm run build` rồi `npm run start`.

## Deploy

Đẩy lên GitHub rồi Import repo vào Vercel — Vercel tự nhận diện Next.js, không cần cấu hình thêm.
