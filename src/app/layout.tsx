import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "WhasLap - WhatsApp Gateway Platform",
    template: "%s | WhasLap",
  },
  description:
    "WhasLap adalah platform WhatsApp Gateway untuk mengelola koneksi WhatsApp dan integrasi API aplikasi bisnis.",
  applicationName: "WhasLap",
  keywords: [
    "WhasLap",
    "WhatsApp Gateway",
    "WhatsApp API",
    "Integrasi WhatsApp",
    "Gateway WhatsApp Indonesia",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
