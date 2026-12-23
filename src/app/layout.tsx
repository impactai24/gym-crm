import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";

// One clean family for everything. latin-ext carries the ₹ sign; Hindi letters use the phone's own font.
const figtree = Figtree({ subsets: ["latin", "latin-ext"], variable: "--font-figtree", display: "swap" });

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
  themeColor: "#1B3FAB",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={figtree.variable}>
      <body>{children}</body>
    </html>
  );
}
