import type { Metadata } from "next";
import "@/app/globals.css";
import { ThemeScript } from "@/components/layout/theme-script";

export const metadata: Metadata = {
  title: { default: "Lumina", template: "%s · Lumina" },
  description: "Read Scripture, reflect deeply, and remember what matters.",
  icons: { icon: "/brand/lumina-mark.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><ThemeScript /></head>
      <body>{children}</body>
    </html>
  );
}
