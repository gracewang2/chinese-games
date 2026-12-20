import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "每日一典",
  description: "每日一题，品味中文之美",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-Hans" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-paper font-serif text-ink">
        {children}
      </body>
    </html>
  );
}
