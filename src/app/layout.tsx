import type { Metadata, Viewport } from "next";
import { Rubik } from "next/font/google";
import "./globals.css";

// Rubik: clear Hebrew letters, easy to read on a phone. Next.js keeps a copy
// of the font with the app, so the browser does not fetch it from Google.
const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["hebrew", "latin"],
});

export const metadata: Metadata = {
  title: "מעקב אימונים",
  description: "מעקב אימונים למאמנים אישיים",
  // iPhone "Add to Home Screen": open full screen, with this name under the icon.
  appleWebApp: { capable: true, title: "מעקב אימונים", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={`${rubik.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
