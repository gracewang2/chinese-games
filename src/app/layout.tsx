import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { strings } from "@/lib/strings";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: strings.siteName, template: `%s | ${strings.siteName}` },
  description: strings.tagline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-Hans" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-paper font-serif text-ink">
        <SiteHeader />
        {children}
        <footer className="px-5 py-6 text-center text-sm text-ink-soft">
          {strings.resetNote}
        </footer>
      </body>
    </html>
  );
}
