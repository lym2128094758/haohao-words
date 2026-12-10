import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "好好记单词",
  description: "好好记单词 — 词库学习、听写默写与 AI 助记（本地完整版）",
  manifest: "/manifest.json",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <ToastProvider>
          <AppShell>{children}</AppShell>
        </ToastProvider>
      </body>
    </html>
  );
}
