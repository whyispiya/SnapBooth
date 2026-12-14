import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SnapBooth — Little moments, beautifully framed",
  description: "Your own little Korean-inspired photo booth studio.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
