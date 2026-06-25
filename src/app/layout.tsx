import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/layout/sidebar";
import { AuthGuard } from "@/components/auth-guard";

export const metadata: Metadata = {
  title: "OmniOps - 全域 AI 矩阵自动化运营工作台",
  description: "AI 内容生产 + 智能排版适配 + RPA 一键静默分发 + 任务排期调度",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className="h-full antialiased"
    >
      <body className="min-h-full flex bg-background text-foreground">
        <AuthGuard>
          <Sidebar />
          <main className="flex-1 overflow-auto">{children}</main>
        </AuthGuard>
      </body>
    </html>
  );
}
