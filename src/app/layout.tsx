import type { Metadata, Viewport } from "next";
import { Inter_Tight, Poppins } from "next/font/google";
import "./globals.css";

// Poppins (with Hindi letters) for text, Inter Tight for headings and big numbers: the CreateVerse pairing.
const sans = Poppins({ subsets: ["latin", "devanagari"], weight: ["400", "500", "600", "700"], variable: "--font-sans", display: "swap" });
const display = Inter_Tight({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Gym Manager", template: "%s · Gym Manager" },
  description: "Members, plans, renewals, payments and WhatsApp reminders for your gym.",
  robots: { index: false, follow: false },
  // Added to the phone's home screen it opens full screen, like an app.
  appleWebApp: { capable: true, title: "Gym Manager", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFFFFF",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
