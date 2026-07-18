import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Uply — Website & API Monitoring",
    template: "%s · Uply",
  },
  description:
    "Monitor every client website, detect incidents, and communicate recovery from one focused workspace.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
