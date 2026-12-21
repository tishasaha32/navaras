import type { Metadata } from "next";
import Link from "next/link";
import Metronome from "@/components/Metronome";
import { MUSIC_SYSTEMS } from "@/lib/content/music-systems";
import Tabs from "@/components/Tabs";
import { Divider, Mandala, Toran } from "@/components/ui";
import JsonLd from "@/components/JsonLd";
import { SITE_NAME, SITE_URL, absolute, pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Tala Metronome: Free Hindustani and Carnatic Tala Practice",
  description:
    "Free online tala metronome with real tabla and mridangam. Practise Teentaal, Adi Talam, the Chapu and Suladi talas: see the theka or sollu and where to clap, count and wave.",
  path: "/tala-metronome",
  og: "tala",
});

const STEPS = [
  { n: "1", title: "Pick a system", text: "Choose Hindustani or Carnatic. More dance tala systems are on their way." },
  { n: "2", title: "Choose a tala", text: "Teentaal, Ektaal, a Chapu or a Suladi tala: the theka or sollu appears above the beats." },
  { n: "3", title: "Press Play", text: "Clap, count and wave along with the lit beat. Change the tempo or speed any time." },
];

const DRUMS = [
  { kind: "tabla", name: "Tabla", text: "Hindustani thekas play on the tabla, stroke by stroke: dha, dhin, tirakita…" },
  { kind: "mridangam", name: "Mridangam", text: "Carnatic sollu play on the mridangam: ta ka dhi mi becomes tham, ka, dhi, nam." },
];

const SOUNDS = [
  { kind: "clap", name: "Clap · Tali", text: "A soft palm thud. Beat 1, Sam, is a little fuller." },
  { kind: "finger", name: "Finger count", text: "A light tick for each finger." },
  { kind: "wave", name: "Wave · Khali", text: "A quiet low click as the hand turns over." },
  { kind: "pause", name: "Pause", text: "Silent. The beat still lights up so you keep count." },
];

/** A short plain-language guide, so the page explains talas as well as playing them. */
const ABOUT = [
  {
    q: "What is a tala?",
    a: "A tala is the rhythmic cycle that holds Indian classical music and dance together. It has a fixed number of beats, grouped into sections, and the cycle repeats again and again. Dancers and musicians keep it with claps, finger counts and waves of the hand.",
  },
  {
    q: "Hindustani talas",
    a: "In Hindustani music the beats are called matras and the sections vibhags. The first beat is Sam, marked X. A clap is called tali; a wave, khali, marks the empty section with a 0. The tabla plays the theka, the set pattern of bols such as dha, dhin and na. Teentaal has 16 matras in four sections of 4.",
  },
  {
    q: "Carnatic talas",
    a: "In Carnatic music a tala is built from angas: the Laghu (a clap and finger counts), the Drutam (a clap and a wave) and the Anudrutam (a single clap). The seven Suladi talas, each in five Jatis, give the 35 talas. Adi Talam, the most common, has 8 beats: a Laghu of 4 and two Drutams. The Chapu talas are quick folk-style cycles such as Misra Chapu, 3 + 4.",
  },
  {
    q: "How to practise with the metronome",
    a: "Start slowly at 1× and clap, count and wave along with the lit beat until the cycle feels natural. Then try 2× and 4×, which fit two or four strokes into each beat, the way a dancer moves into faster speeds of the same tala.",
  },
];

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
      <section className="hero-section hero--dark tala-page__hero">
        <Toran />
        <Mandala style={{ right: -280, top: -240, width: 700, height: 700 }} />
        <Mandala variant="light" reverse style={{ left: -380, bottom: -420, width: 640, height: 640, opacity: 0.2 }} />
        <div className="container stack" style={{ gap: 18, maxWidth: 860, position: "relative", zIndex: 1 }}>
          <p className="tala-page__kicker">
            <span className="hero__kicker-dev">ताल</span>
            <span className="tala-page__new">New</span>
          </p>
          <h1 className="display hero__title" style={{ fontSize: "clamp(38px, 4.8vw, 66px)", lineHeight: 1.05 }}>
            Keep time with every <span style={{ color: "var(--saffron)" }}>tala</span>.
          </h1>
          <Divider />
          <p className="lead hero__lead">
            A metronome made for Indian classical dance. See the theka or sollu, follow where to clap, count and wave, and practise at half,
            normal, double or four times the speed.
          </p>
          <ol className="tala-page__steps">
            {STEPS.map((s) => (
              <li key={s.n}>
                <span className="tala-page__step-n">{s.n}</span>
                <strong>{s.title}</strong>
                <span>{s.text}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section--jaal tala-page__practice">
        <div className="container" style={{ maxWidth: 980 }}>
          <Tabs
            id="tala-systems"
            tabs={MUSIC_SYSTEMS.filter((m) => m.value !== "simple").map((m) => ({ title: m.label, content: <Metronome system={m.value} /> }))}
          />

          <div className="tala-page__sounds">
            <h2 className="h2" style={{ fontSize: "clamp(24px, 2.4vw, 30px)" }}>
              What you’ll hear
            </h2>
            <p className="muted" style={{ marginTop: 6 }}>
              The theka or sollu plays on its drum. Switch <strong>Sound</strong> to <strong>Hand claps</strong> to hear the hand actions instead.
            </p>
            <div className="tala-page__sound-grid">
              {DRUMS.map((s) => (
                <div key={s.kind} className="tala-page__sound" data-kind={s.kind}>
                  <i aria-hidden="true" />
                  <strong>{s.name}</strong>
                  <span>{s.text}</span>
                </div>
              ))}
            </div>
            <h3 className="tala-page__sub">Hand claps</h3>
            <div className="tala-page__sound-grid">
              {SOUNDS.map((s) => (
                <div key={s.kind} className="tala-page__sound" data-kind={s.kind}>
                  <i aria-hidden="true" />
                  <strong>{s.name}</strong>
                  <span>{s.text}</span>
                </div>
              ))}
            </div>
            <div className="tala-page__about">
              <h2 className="h2" style={{ fontSize: "clamp(24px, 2.4vw, 30px)" }}>
                About talas
              </h2>
              {ABOUT.map((x) => (
                <div key={x.q}>
                  <h3>{x.q}</h3>
                  <p>{x.a}</p>
                </div>
              ))}
            </div>
            <p className="muted" style={{ marginTop: 18 }}>
              New to tala and laya? Read about them in the{" "}
              <Link href="/natyashastra-hub" style={{ color: "var(--rose)", fontWeight: 700 }}>
                Natyashastra Hub
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
