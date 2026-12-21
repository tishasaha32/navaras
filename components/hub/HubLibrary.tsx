"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Divider, Mandala, Sparkle, Toran } from "@/components/ui";
import { THUMB, img } from "@/lib/img";
import { HUB_PATH, type HubSummary, type SectionSummary } from "@/lib/content/hub";
import { currentSection, nextInSection, sectionStats, totals, type SectionStatus } from "@/lib/learner/stats";
import { loginHref } from "./HubBar";
import { useLearner } from "./LearnerProvider";
import SectionTile from "./SectionTile";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Cards shown before "View more" (two rows on a wide screen), and how many each press adds. */
const FIRST = 10;
const MORE = 10;

export default function HubLibrary({ hub }: { hub: HubSummary }) {
  const { ready, learner, progress } = useLearner();
  const [filter, setFilter] = useState("all");
  const [limit, setLimit] = useState(FIRST);
  const [status, setStatus] = useState<"any" | SectionStatus>("any");

  // A ?category= link (the footer has them) opens with that filter. Read here, not on the server,
  // so the page itself can be cached and every section is in the HTML search engines read.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("category");
    if (id && hub.categories.some((c) => c.id === id)) setFilter(id);
  }, [hub.categories]);
  const t = totals(hub, progress);

  // The chips pick a category; a logged-in learner can also narrow the feed by status.
  // Sections already begun come first.
  const statusOf = (s: SectionSummary) => sectionStats(s, progress).status;
  const rank = (s: SectionSummary) => (learner && statusOf(s) === "In progress" ? 0 : 1);
  const byStatus = hub.sections.filter((s) => !learner || status === "any" || statusOf(s) === status).sort((a, b) => rank(a) - rank(b));
  const tabs = [
    { id: "all", name: "All sections", dev: "" },
    ...hub.categories.filter((c) => hub.sections.some((s) => s.cat === c.id)),
  ];
  const tab = tabs.find((k) => k.id === filter) ?? tabs[0];
  const list = tab.id === "all" ? byStatus : byStatus.filter((s) => s.cat === tab.id);
  const pick = (id: string) => {
    setFilter(id);
    setLimit(FIRST);
  };

  const cur = learner ? currentSection(hub, progress) : undefined;
  const curStats = cur && sectionStats(cur, progress);
  const curNext = cur && nextInSection(cur, progress);

  return (
    <>
      {/* HERO */}
      <section className="hero-section hero--dark hub-hero" style={{ padding: "clamp(64px, 9vw, 96px) clamp(16px, 5vw, 32px) clamp(48px, 8vw, 84px)" }}>
        <Toran />
        <Mandala style={{ right: -300, top: -240, width: 700, height: 700 }} />
        <Mandala variant="light" reverse style={{ left: -360, bottom: -400, width: 640, height: 640 }} />
        <div className="container" style={{ position: "relative", zIndex: 1, display: "flex", flexWrap: "wrap", gap: 48, alignItems: "center", justifyContent: "space-between" }}>
          <div className="stack" style={{ flex: "1 1 560px", minWidth: 0, gap: 16 }}>
            <p className="hero__kicker">
              <span lang="sa" className="hero__kicker-dev">
                नाट्यशास्त्र
              </span>
            </p>
            <h1 className="display hero__title" style={{ fontSize: "clamp(40px, 4.8vw, 68px)" }}>
              Natyashastra Hub
            </h1>
            <Divider />
            <p className="hero__lead" style={{ fontSize: 18, maxWidth: 620 }}>
              {learner
                ? `Welcome back${learner.name && `, ${learner.name}`}. Pick a section to keep reading, or take a quiz to test yourself.`
                : "The theory behind classical Indian dance, organised into sections and chapters. Reading is free for everyone — log in to save your progress and take the quizzes."}
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <span className="count-pill count-pill--dark">{plural(hub.sections.length, "section", "sections")}</span>
              <span className="count-pill count-pill--dark">{plural(t.chapters, "chapter", "chapters")}</span>
              <span className="count-pill count-pill--dark">{plural(t.quizzes, "quiz", "quizzes")}</span>
            </div>
          </div>

          {!ready && <div className="hub-login-card" aria-hidden="true" style={{ visibility: "hidden", minHeight: 280 }} />}

          {ready && !learner && (
            <div className="hub-login-card">
              <span className="label" style={{ color: "var(--gold-soft)" }}>
                Reading is free
              </span>
              <span style={{ fontFamily: "var(--font-display)", fontSize: 25, fontWeight: 600, lineHeight: 1.2 }}>
                Log in to track your progress and take quizzes.
              </span>
              <ul className="sparkle-list" style={{ gap: 8, fontSize: 15 }}>
                {["Read every chapter, photos and videos — no account needed", "Mark chapters as read and see your progress", "Take quizzes and keep your scores"].map(
                  (p) => (
                    <li key={p} style={{ alignItems: "center" }}>
                      <Sparkle stroke="#F2C46D" />
                      {p}
                    </li>
                  ),
                )}
              </ul>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
                <Link href={loginHref(HUB_PATH)} className="btn btn--saffron btn--sm" style={{ minHeight: 50 }}>
                  Log in
                </Link>
                <Link href={loginHref(HUB_PATH)} style={{ color: "var(--gold-soft)", fontWeight: 700 }}>
                  Create a free account
                </Link>
              </div>
            </div>
          )}

          {learner && cur && curStats && curNext && (
            <div className="hub-continue">
              <span className="label" style={{ color: "var(--rose)" }}>
                Continue where you left off
              </span>
              <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <div className="hub-continue__img">{cur.img && <img {...img(cur.img, "168px", THUMB)} alt="" className="cover" decoding="async" />}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                  <span className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase" }}>
                    Section
                  </span>
                  <span style={{ color: "var(--ink)", fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 600, lineHeight: 1.2 }}>{cur.title}</span>
                  <span className="muted" style={{ fontSize: 14, marginTop: 4 }}>
                    Next chapter: <strong style={{ color: "var(--ink)" }}>{curNext.title}</strong>
                  </span>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div aria-hidden="true" className="progress" style={{ height: 10 }}>
                  <div style={{ width: `${curStats.pct}%` }} />
                </div>
                <span className="muted" style={{ fontSize: 13 }}>
                  {curStats.read} of {curStats.total} chapters read
                </span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
                <Link href={curNext.href} className="btn btn--primary btn--sm" style={{ minHeight: 50 }}>
                  Continue reading
                </Link>
                <Link href={`${HUB_PATH}/my-learning`} style={{ fontWeight: 700 }}>
                  Go to My learning →
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* LIBRARY */}
      <section id="library" className="section section--cream hub-lib" style={{ paddingTop: "clamp(48px, 10vw, 96px)", paddingBottom: "clamp(56px, 10vw, 104px)", scrollMarginTop: 60 }}>
        <div className="container" style={{ display: "flex", flexDirection: "column", gap: 36 }}>
          <div className="section-head hub-lib-head">
            <p className="eyebrow">Library</p>
            <h2 className="h2" style={{ fontSize: "clamp(30px, 3.4vw, 44px)" }}>
              Choose a section
            </h2>
            <div className="hub-lib-filters">
              {tabs.length > 1 && (
                <div role="group" aria-label="Filter by category" className="hub-chips">
                  {tabs.map((c) => (
                    <button key={c.id} type="button" className="chip chip--dev" aria-pressed={tab.id === c.id} onClick={() => pick(c.id)}>
                      {c.name}
                      {c.dev && <span lang="sa">{c.dev}</span>}
                    </button>
                  ))}
                </div>
              )}
              {learner && (
                <label className="hub-lib-status">
                  <span className="sr-only">Show sections by progress</span>
                  <select
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value as typeof status);
                      setLimit(FIRST);
                    }}
                  >
                    <option value="any">All progress</option>
                    <option value="Not started">Not started</option>
                    <option value="In progress">In progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </label>
              )}
            </div>
            <span className="muted" style={{ fontSize: 14 }}>
              {plural(list.length, "section", "sections")} · pick one to see its chapters
            </span>
          </div>

          {hub.sections.length === 0 ? (
            <p className="muted" style={{ textAlign: "center" }}>
              New sections are on their way. Check back soon.
            </p>
          ) : (
            <>
              {/* Every card is in the HTML so search engines find them all; the ones not shown are only hidden. */}
              {list.length === 0 && (
                <p className="muted" style={{ margin: 0, textAlign: "center" }}>
                  {status === "Completed" ? "Sections you finish will show here." : "No sections here yet."}
                </p>
              )}
              <div className="sec-feed">
                {[...list, ...hub.sections.filter((s) => !list.includes(s))].map((s) => {
                  const at = list.indexOf(s);
                  return <SectionTile key={s.id} s={s} progress={progress} tracked={!!learner} hidden={at === -1 || at >= limit} />;
                })}
              </div>
              {list.length > FIRST && (
                <button
                  type="button"
                  className="shelf__more"
                  style={{ alignSelf: "center", marginTop: -12 }}
                  onClick={() => {
                    if (limit < list.length) setLimit(limit + MORE);
                    else {
                      setLimit(FIRST);
                      document.getElementById("library")?.scrollIntoView();
                    }
                  }}
                >
                  {limit < list.length ? `View more · ${plural(list.length - limit, "section", "sections")}` : "Show fewer"}
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* HOW IT WORKS (logged out) */}
      {ready && !learner && (
        <section className="section section--cream" style={{ paddingTop: "clamp(56px, 10vw, 104px)", paddingBottom: "clamp(56px, 10vw, 104px)" }}>
          <div className="container" style={{ maxWidth: 1120, display: "flex", flexDirection: "column", gap: 40 }}>
            <div className="section-head">
              <p className="eyebrow">How the Hub works</p>
              <h2 className="h2" style={{ fontSize: "clamp(28px, 3.2vw, 40px)" }}>
                Read freely. Log in when you want to track.
              </h2>
              <Divider />
            </div>
            <ol className="grid-auto" style={{ "--min": "260px", margin: 0, padding: 0, listStyle: "none", gap: 20 } as React.CSSProperties}>
              {[
                ["१", "Read any chapter", "Every chapter, photo and video is open to everyone."],
                ["२", "Create a free account", "Log in with your Google account."],
                ["३", "Track and test yourself", "Mark chapters as read, take quizzes and keep your scores."],
              ].map(([n, title, text], i) => (
                <li key={n} className={`card card--center${i === 2 ? " card--maroon" : ""}`}>
                  <span lang="hi" className="numeral" style={i === 2 ? { borderColor: "var(--gold-soft)", color: "var(--gold-soft)" } : undefined}>
                    {n}
                  </span>
                  <span style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 22 }}>{title}</span>
                  <span style={{ color: i === 2 ? "var(--blush)" : "var(--muted)" }}>{text}</span>
                </li>
              ))}
            </ol>
            <Link href={loginHref(HUB_PATH)} className="btn btn--primary" style={{ alignSelf: "center" }}>
              Create a free account
            </Link>
          </div>
        </section>
      )}
    </>
  );
}
