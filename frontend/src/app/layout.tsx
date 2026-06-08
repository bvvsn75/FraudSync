import type { Metadata } from "next";
import { GlobalBackground } from "@/components/GlobalBackground";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "FraudOps Sentinel",
  description:
    "Gemini and Elastic powered fraud operations dashboard for suspicious financial transactions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <GlobalBackground />
        <Navbar />
        <main className="relative z-10 min-h-screen w-full px-4 py-6 sm:px-6 lg:px-8 2xl:px-10">
          {children}
        </main>
      </body>
    </html>
  );
}
