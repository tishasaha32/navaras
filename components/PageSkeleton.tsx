"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { HUB_PATH } from "@/lib/content/hub";
import Toran from "./Toran";

const times = (n: number, make: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => make(i));

/**
 * Shown while a page is on its way: shapes where that page's own heading, pictures and cards will be,
 * in the same places and on the same background, so nothing jumps when it arrives. The page is told
 * by its address; most shapes borrow the page's own layout classes.
 */
export default function PageSkeleton({ path }: { path?: string }) {
  const here = usePathname();
  return (
    <div className="page-skel" role="status" aria-label="Loading">
      {shapes(path ?? here)}
    </div>
  );
}

function shapes(path: string) {
  if (path === "/") return <Hero dark />;
  if (path === "/tala-metronome") return <Metronome />;
  if (path === "/abhyas") return <Journal />;
  if (path === "/contact") return <Contact />;
  if (path === "/privacy" || path === "/terms") return <Legal />;
  if (path === HUB_PATH) return <Library />;
  if (path === `${HUB_PATH}/my-learning`) return <Learning />;
  if (path === `${HUB_PATH}/login`) return <Login />;
  if (path.startsWith(`${HUB_PATH}/`)) return path.split("/").filter(Boolean).length > 2 ? <Lesson /> : <Section />;
  return <Hero />;
}

const Lines = ({ n = 3 }: { n?: number }) => <>{times(n, (i) => <span key={i} className={`skel skel--line${i === n - 1 ? " skel--short" : ""}`} />)}</>;

function Copy() {
  return (
    <div className="page-skel__copy">
      <span className="skel skel--pill" />
      <span className="skel skel--title" />
      <span className="skel skel--title skel--short" />
      <Lines />
      <span className="page-skel__buttons">
        <span className="skel skel--button" />
        <span className="skel skel--button" />
      </span>
    </div>
  );
}

/** Home and the services: words beside an arched picture. */
function Hero({ dark = false }: { dark?: boolean }) {
  return (
    <>
      <section className={`page-skel__hero${dark ? " hero--dark page-skel--dark" : ""}`}>
        {!dark && <Toran />}
        <div className="container page-skel__split">
          <Copy />
          <span className="skel skel--arch" />
        </div>
      </section>
      <section className="container page-skel__cards">
        {times(3, (i) => (
          <span key={i} className="page-skel__card">
            <span className="skel skel--media" />
            <span className="skel skel--title-sm" />
            <Lines n={2} />
          </span>
        ))}
      </section>
    </>
  );
}

function Library() {
  return (
    <>
      <section className="page-skel__hero hero--dark page-skel--dark">
        <Toran />
        <div className="container page-skel__split">
          <Copy />
          <span className="skel page-skel__login" />
        </div>
      </section>
      <section className="section section--cream" style={{ paddingTop: "clamp(48px, 10vw, 96px)" }}>
        <div className="container sec-feed">
          {times(10, (i) => (
            <span key={i} className="sec-tile">
              <span className="skel skel--wide" />
              <span className="sec-tile__body" style={{ gap: 8 }}>
                <span className="skel skel--line" />
                <span className="skel skel--line skel--short" />
              </span>
            </span>
          ))}
        </div>
      </section>
    </>
  );
}

function Rows({ n }: { n: number }) {
  return <>{times(n, (i) => <span key={i} className="skel skel--row" />)}</>;
}

function Section() {
  return (
    <section className="hero-section sec-over">
      <Toran />
      <div className="container sec-over__inner">
        <span className="skel skel--line" style={{ width: 220 }} />
        <div className="sec-over__top">
          <span className="skel sec-over__media" />
          <div className="sec-over__text" style={{ gap: 14 }}>
            <span className="skel skel--title" />
            <span className="skel skel--title-sm" />
            <Lines n={4} />
            <span className="skel skel--button" />
          </div>
        </div>
        <div className="sec-over__lists">
          <div className="ml-panel" style={{ flex: "2 1 420px" }}>
            <span className="skel skel--title-sm" style={{ width: 140 }} />
            <Rows n={5} />
          </div>
          <div className="ml-panel" style={{ flex: "1 1 300px" }}>
            <span className="skel skel--title-sm" style={{ width: 120 }} />
            <Rows n={2} />
          </div>
        </div>
      </div>
    </section>
  );
}

function Lesson() {
  return (
    <section className="section section--cream" style={{ padding: "24px clamp(16px, 5vw, 32px) 104px" }}>
      <div className="container" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <span className="skel skel--line" style={{ width: "min(320px, 70%)" }} />
        <div className="reader">
          <div className="reader-aside">
            <span className="skel skel--title-sm" />
            <Lines n={2} />
            <Rows n={7} />
          </div>
          <div className="reader-article">
            <span className="skel skel--title" />
            <span className="skel skel--media" />
            <Lines n={5} />
            <Lines n={4} />
          </div>
        </div>
      </div>
    </section>
  );
}

function Heading() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <span className="skel skel--line" style={{ width: 110 }} />
      <span className="skel skel--title" style={{ width: "min(420px, 100%)" }} />
      <span className="skel skel--line" style={{ width: "min(360px, 90%)" }} />
    </div>
  );
}

function Learning() {
  return (
    <section className="hero-section" style={{ padding: "clamp(64px, 10vw, 96px) clamp(16px, 5vw, 32px)" }}>
      <Toran />
      <div className="container" style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        <Heading />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 22, alignItems: "stretch" }}>
          <span className="skel page-skel__current" />
          <div className="ml-stats">
            <Stats />
          </div>
        </div>
        <div className="ml-panel">
          <span className="skel skel--title-sm" style={{ width: 180 }} />
          <Rows n={4} />
        </div>
      </div>
    </section>
  );
}

const Stats = () => (
  <>
    {times(4, (i) => (
      <span key={i} className="ml-stat">
        <span className="skel skel--line" style={{ width: "60%" }} />
        <span className="skel skel--title-sm" style={{ width: "45%", height: 34 }} />
        <span className="skel skel--line" style={{ height: 8 }} />
      </span>
    ))}
  </>
);

function Journal() {
  return (
    <section className="hero-section" style={{ padding: "clamp(64px, 10vw, 96px) clamp(16px, 5vw, 32px)" }}>
      <Toran />
      <div className="container" style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        <Heading />
        <div className="abh-top">
          <div className="abh-stats">
            <Stats />
          </div>
          <span className="skel page-skel__chart" />
        </div>
        <div className="abh-list">
          <Rows n={3} />
        </div>
      </div>
    </section>
  );
}

function Metronome() {
  return (
    <section className="hero-section tala-page__practice">
      <Toran />
      <div className="container" style={{ maxWidth: 980, display: "flex", flexDirection: "column", gap: 18 }}>
        <span className="skel" style={{ alignSelf: "center", width: "min(600px, 100%)", height: 52, borderRadius: 999 }} />
        <div className="metronome" style={{ margin: 0, display: "flex", flexDirection: "column", gap: 18 }}>
          <span className="skel" style={{ width: "min(320px, 100%)", height: 46 }} />
          <Lines n={2} />
          <span className="skel" style={{ height: "clamp(240px, 32vw, 320px)", borderRadius: 16 }} />
          <span className="page-skel__buttons">
            <span className="skel skel--button" />
            <span className="skel skel--button" />
          </span>
        </div>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section className="hero-section">
      <Toran />
      <div className="container split" style={{ alignItems: "flex-start", gap: "clamp(32px, 6vw, 72px)" }}>
        <div className="stack" style={{ flex: "1 1 360px", gap: 18 }}>
          <span className="skel skel--line" style={{ width: 100 }} />
          <span className="skel skel--title" />
          <span className="skel skel--title skel--short" />
          <Lines />
          <span className="skel skel--button" />
        </div>
        <div className="ml-panel" style={{ flex: "1.3 1 480px", gap: 18 }}>
          <span className="skel skel--title-sm" style={{ width: 220 }} />
          <Rows n={4} />
          <span className="skel skel--button" />
        </div>
      </div>
    </section>
  );
}

function Legal() {
  return (
    <section className="section section--ivory" style={{ paddingTop: "clamp(48px, 8vw, 96px)" }}>
      <div className="legal" style={{ gap: 16 }}>
        <span className="skel skel--title" />
        <span className="skel skel--line" style={{ width: 160 }} />
        <Lines n={5} />
        <Lines n={4} />
        <Lines n={5} />
      </div>
    </section>
  );
}

/** The login box alone, too, while it finds out whether someone is logged in already. */
export function LoginShapes() {
  return (
    <div className="auth-form__stack page-skel" role="status" aria-label="Loading">
      <span className="skel skel--title-sm" style={{ height: 36 }} />
      <Lines n={2} />
      <span className="skel" style={{ height: 54, borderRadius: 999 }} />
      <Lines n={2} />
    </div>
  );
}

function Login() {
  return (
    <section className="hero-section auth-page">
      <Toran />
      <div className="auth-shell">
        <div className="auth-aside page-skel--dark">
          <span className="skel skel--title-sm" style={{ height: 34 }} />
          <span className="skel rasa__lotus" style={{ aspectRatio: 1, borderRadius: "50%" }} />
        </div>
        <div className="auth-form">
          <LoginShapes />
        </div>
      </div>
    </section>
  );
}
