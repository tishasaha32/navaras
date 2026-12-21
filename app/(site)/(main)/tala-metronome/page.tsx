import type { Metadata } from "next";
import Link from "next/link";
import Metronome from "@/components/Metronome";
import { MUSIC_SYSTEMS } from "@/lib/content/music-systems";
import Tabs from "@/components/Tabs";
import { Divider, Mandala, Toran } from "@/components/ui";

export const metadata: Metadata = {
  title: "Tala metronome",
  description:
    "Practise Hindustani and Carnatic talas with a free metronome: see the theka or sollu, follow the claps, fingers and waves, and play at 0.5×, 1×, 2× or 4× speed.",
};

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

export default function TalaMetronomePage() {
  return (
    <>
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
