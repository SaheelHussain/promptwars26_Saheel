import type { Metadata } from "next";
import { ForkProvider } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "FORK — Career OS",
  description:
    "Try the work. Discover your strengths. Build a career plan that adapts to your life.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#09090B] text-zinc-100 antialiased selection:bg-[#B8FF3B] selection:text-zinc-950">
        <ForkProvider>{children}</ForkProvider>
      </body>
    </html>
  );
}
