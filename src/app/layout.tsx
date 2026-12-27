import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

// The same typeface as the 2mg site: Google Sans Flex (SIL Open Font License), served from here.
const site = localFont({ src: "./fonts/google-sans-flex-latin.woff2", variable: "--font-site", weight: "400 800", display: "swap" });
// Only for the signs that file does not have, such as ₹.
const archivo = Archivo({ subsets: ["latin", "latin-ext"], variable: "--font-archivo", display: "swap", preload: false });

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
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${site.variable} ${archivo.variable}`}>
      <body>{children}</body>
    </html>
  );
}
