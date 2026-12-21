import type { Metadata } from "next";
import Metronome from "@/components/Metronome";
import { MUSIC_SYSTEMS } from "@/lib/content/music-systems";
import Tabs from "@/components/Tabs";
import { Toran } from "@/components/ui";
import JsonLd from "@/components/JsonLd";
import { SITE_NAME, SITE_URL, absolute, pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Tala Metronome: Free Hindustani and Carnatic Tala Practice",
  description:
    "Free online tala metronome with real tabla and mridangam. Practise Teentaal, Adi Talam, the Chapu and Suladi talas: see the theka or sollu and where to clap, count and wave.",
  path: "/tala-metronome",
  og: "tala",
});

/** Just the metronome, on the plain beige of the learner pages (My learning, Abhyas), under the toran. */
export default function TalaMetronomePage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Navaras Tala Metronome",
          url: absolute("/tala-metronome"),
          applicationCategory: "MusicApplication",
          operatingSystem: "Any (web browser)",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
          description: "A free metronome for Indian classical dance: Hindustani and Carnatic talas with real tabla and mridangam, and where to clap, count and wave.",
          publisher: { "@type": "Organization", name: SITE_NAME, url: `${SITE_URL}/` },
        }}
      />
      <section className="hero-section tala-page__practice">
        <Toran />
        <div className="container" style={{ maxWidth: 980 }}>
          {/* The page's title, for screen readers and search engines; nothing shows but the metronome. */}
          <h1 className="sr-only">Tala metronome</h1>
          <Tabs
            id="tala-systems"
            tabs={MUSIC_SYSTEMS.filter((m) => m.value !== "simple").map((m) => ({ title: m.label, content: <Metronome system={m.value} /> }))}
          />
        </div>
      </section>
    </>
  );
}
