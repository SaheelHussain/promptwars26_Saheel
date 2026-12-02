import type { Metadata } from "next";
import { ForkProvider } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "FORK — Career OS for Adaptive Exploration",
  description:
    "Try the work. Discover your strengths. Build a career plan that adapts to your life.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900">
        <ForkProvider>{children}</ForkProvider>
      </body>
    </html>
  );
}
