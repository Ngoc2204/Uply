import type { Metadata } from "next";
import "./globals.css";
import { LanguageProvider } from "@/lib/language-context";
import { WorkspaceProvider } from "@/lib/workspace-context";
import { translations } from "@/lib/translations";

export const metadata: Metadata = {
  title: {
    default: translations.vi.pageTitle,
    template: "%s · Uply",
  },
  description: translations.vi.pageDescription,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body>
        <LanguageProvider initialLang="vi">
          <WorkspaceProvider>{children}</WorkspaceProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
