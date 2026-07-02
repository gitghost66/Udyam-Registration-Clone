import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Udyam Registration | MSME Onboarding",
  description:
    "Register your Micro, Small, and Medium Enterprise (MSME) under the Udyam Registration portal. Aadhaar-verified, quick, and paperless.",
  keywords: ["Udyam Registration", "MSME", "Aadhaar", "PAN", "business registration"],
  openGraph: {
    title: "Udyam Registration | MSME Onboarding",
    description: "Register your MSME quickly with Aadhaar + PAN verification.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
