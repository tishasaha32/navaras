import type { Metadata } from "next";
import { Eczar, Mukta } from "next/font/google";
import MediaLoading from "@/components/MediaLoading";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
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
  openGraph: { siteName: SITE_NAME, locale: "en_IN", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${eczar.variable} ${mukta.variable}`}>
      <body>
        <MediaLoading />
        {children}
      </body>
    </html>
  );
}
