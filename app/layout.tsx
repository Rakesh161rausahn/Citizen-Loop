import type { Metadata } from "next";
import { DM_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ToastProvider from "@/components/ToastProvider";

const display = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const body = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Citizen Loop - Urban Sustainability & Civic Engagement",
  description:
    "Report, resolve, and visualize city issues with SDG-aligned impact tracking.",
  metadataBase: new URL("https://citizen-loop.local"),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} antialiased`}>
        <div className="min-h-screen bg-slate-950 text-slate-100">
          <Navbar />
          <main className="min-h-[70vh]">{children}</main>
          <Footer />
        </div>
        <ToastProvider />
      </body>
    </html>
  );
}