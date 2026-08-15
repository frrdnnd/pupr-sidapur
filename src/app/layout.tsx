import type { Metadata } from "next";
import { Inter } from "next/font/google";

import { AuthProvider } from "@/components/auth-provider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "SIDAPUR — Sistem Informasi Data PUPR-PKPP",
    template: "%s · SIDAPUR",
  },
  description:
    "Sistem informasi dan manajemen dokumen internal Dinas Pekerjaan Umum dan Penataan Ruang - Perumahan dan Kawasan Permukiman.",
  // Aplikasi internal: jangan diindeks mesin pencari.
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="min-h-full font-sans antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
