import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Campus Hub | 校园互动平台",
  description: "面向校园问答、活动、搭子、地图与通知的一体化互动平台",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
