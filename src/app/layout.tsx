import type { Metadata, Viewport } from "next";
import { Anek_Latin } from "next/font/google";
import "./globals.css";

// The family of CreateVerse Billing and Presence Badhao; its width axis is used for headings. latin-ext carries the ₹ sign.
const anek = Anek_Latin({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-anek", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Gym Manager", template: "%s | Gym Manager" },
  description: "Members, plans, renewals, payments and WhatsApp reminders for your gym.",
  robots: { index: false, follow: false },
  // Added to the phone's home screen it opens full screen, like an app.
  appleWebApp: { capable: true, title: "Gym Manager", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f4eee3",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={anek.variable}>
      <body>{children}</body>
    </html>
  );
}
