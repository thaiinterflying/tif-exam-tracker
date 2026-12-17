import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";

import { ToastRegion } from "@/components/app/toast-region";
import { TooltipProvider } from "@/components/ui/tooltip";

import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "TIF Exam Tracker",
    template: "%s | TIF Exam Tracker",
  },
  description: "CAAT knowledge exam progress tracking for Thai Inter Flying.",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${geistMono.variable}`}>
      <body className="font-sans antialiased">
        <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
        <ToastRegion />
      </body>
    </html>
  );
}
