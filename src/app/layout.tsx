import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import FirebaseAnalyticsInit from "@/components/FirebaseAnalyticsInit";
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
  title: "CalCal — Food Tracker",
  description: "ติดตามโปรตีนและแคลอรี่ด้วย AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
        <FirebaseAnalyticsInit />
        {children}
      </body>
    </html>
  );
}
