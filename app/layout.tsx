import type { Metadata, Viewport } from "next";
import { Eczar, Mukta } from "next/font/google";
import MediaLoading from "@/components/MediaLoading";
import { SITE_NAME, SITE_URL, ogImage } from "@/lib/seo";
import "./globals.css";

const eczar = Eczar({
  variable: "--font-eczar",
  // Only Latin is preloaded; the Devanagari files still load, on pages that use them.
  subsets: ["latin"],
  // Not a list of weights: for those Google sometimes sends links next/font can't read, which stops the whole site building.
  weight: "variable",
});

const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: "Navaras — Natyashastra Hub and Tala Metronome for Indian Classical Dance",
    template: "%s — Navaras",
  },
  description:
    "Learn the Natyashastra and the theory of Indian classical dance in simple words, and practise every Hindustani and Carnatic tala with a free metronome.",
  openGraph: { siteName: SITE_NAME, locale: "en_IN", type: "website", images: [ogImage("home")] },
  twitter: { card: "summary_large_image", images: ["/og/home"] },
  // The name under the icon on an iPhone's home screen (Android reads app/manifest.ts).
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#fffbf3" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // components/Intro.tsx marks <html> before React starts.
    <html lang="en" className={`${eczar.variable} ${mukta.variable}`} suppressHydrationWarning>
      <body>
        <MediaLoading />
        {children}
      </body>
    </html>
  );
}
