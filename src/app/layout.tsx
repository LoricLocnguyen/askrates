import type { Metadata } from "next";
import "./globals.css";
import { INTER_WOFF2, PIXELIFY_TTF } from "@/lib/assets";

const FONT_CSS = `
@font-face { font-family: Pixelify; src: url(${PIXELIFY_TTF}) format("truetype"); font-weight: 400 700; font-style: normal; font-display: block; }
@font-face { font-family: Inter; src: url(${INTER_WOFF2}) format("woff2"); font-weight: 100 900; font-style: normal; font-display: block; }
`;

export const metadata: Metadata = {
  title: "Askrates — Pitch your idea. Survive the questions.",
  description:
    "Askrates — agent truy vấn ý tưởng khởi nghiệp kiểu Socrates của TSS TEAM: 8–12 lượt hỏi, thẻ kết quả 4 trục.",
  icons: {
    icon: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2034%2034%22%3E%3Crect%20width%3D%2234%22%20height%3D%2234%22%20rx%3D%227%22%20fill%3D%22%23111%22%2F%3E%3Cg%20fill%3D%22%23fff%22%3E%3Crect%20x%3D%226%22%20y%3D%225%22%20width%3D%225%22%20height%3D%2224%22%2F%3E%3Crect%20x%3D%2223%22%20y%3D%225%22%20width%3D%225%22%20height%3D%2224%22%2F%3E%3Crect%20x%3D%226%22%20y%3D%225%22%20width%3D%2222%22%20height%3D%225%22%2F%3E%3Crect%20x%3D%2211%22%20y%3D%2216%22%20width%3D%2212%22%20height%3D%225%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <head>
        <style dangerouslySetInnerHTML={{ __html: FONT_CSS }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
