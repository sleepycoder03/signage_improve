import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ShellProvider } from "@/components/layout/shell-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "适老化安全标识评估平台",
    template: "%s · 适老化安全标识评估平台",
  },
  description: "安全标识识别、评分与优化研究平台",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <ShellProvider>{children}</ShellProvider>
      </body>
    </html>
  );
}
