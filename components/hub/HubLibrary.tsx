"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Divider, Mandala, Sparkle, Toran } from "@/components/ui";
import { THUMB, img } from "@/lib/img";
import { HUB_PATH, type HubSummary, type SectionSummary } from "@/lib/content/hub";
import { currentSection, nextInSection, sectionStats, totals } from "@/lib/learner/stats";
import { loginHref } from "./HubBar";
import { useLearner } from "./LearnerProvider";
import SectionTile from "./SectionTile";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Cards a shelf shows before "View more": one row on a wide screen. A chosen category shows more. */
const SHELF = 4;
const SHELF_ALONE = 12;
/** Cards each "View more" adds. */
const MORE = 8;

type Shelf = { id: string; name: string; dev: string; sections: SectionSummary[] };

export default function HubLibrary({ hub }: { hub: HubSummary }) {
  const { ready, learner, progress } = useLearner();
  const [filter, setFilter] = useState("all");
  /** How many cards each shelf shows, by shelf id, once "View more" or "Show fewer" is pressed. */
  const [shown, setShown] = useState<Record<string, number>>({});

  // A ?category= link (the footer has them) opens with that filter. Read here, not on the server,
  // so the page itself can be cached and every section is in the HTML search engines read.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("category");
    if (id && hub.categories.some((c) => c.id === id)) setFilter(id);
  }, [hub.categories]);
  const t = totals(hub, progress);

  // One shelf per category, in the admin's order; a learner's finished sections move to their own
  // Completed shelf at the end, and sections already begun lead their category.
  const done = (s: SectionSummary) => !!learner && sectionStats(s, progress).status === "Completed";
  const rank = (s: SectionSummary) => (learner && sectionStats(s, progress).status === "In progress" ? 0 : 1);
  const open = (list: SectionSummary[]) => list.filter((s) => !done(s)).sort((a, b) => rank(a) - rank(b));
  const loose = hub.sections.filter((s) => !hub.categories.some((c) => c.id === s.cat));
  const shelves: Shelf[] = [
    ...hub.categories.map((c) => ({ id: c.id, name: c.name, dev: c.dev, sections: open(hub.sections.filter((s) => s.cat === c.id)) })),
    { id: "other", name: "More sections", dev: "", sections: open(loose) },
    { id: "completed", name: "Completed", dev: "", sections: learner ? hub.sections.filter(done) : [] },
  ].filter((g) => g.sections.length > 0);
  const active = shelves.some((g) => g.id === filter) ? filter : "all";
  const limitOf = (g: Shelf) => shown[g.id] ?? (active === "all" ? SHELF : SHELF_ALONE);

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
                  <span style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 600, lineHeight: 1.15 }}>{cur.title}</span>
                  <span className="muted" style={{ fontSize: 14 }}>
                    Next: {curNext.title}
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
      <section id="library" className="section section--jaal hub-lib" style={{ paddingTop: "clamp(48px, 10vw, 96px)", paddingBottom: "clamp(56px, 10vw, 104px)", scrollMarginTop: 60 }}>
        <div className="container" style={{ display: "flex", flexDirection: "column", gap: 36 }}>
          <div className="section-head hub-lib-head">
            <p className="eyebrow">Library</p>
            <h2 className="h2" style={{ fontSize: "clamp(30px, 3.4vw, 44px)" }}>
              Choose a section
            </h2>
            {shelves.length > 1 && (
              <div role="group" aria-label="Filter by category" className="hub-chips">
                {[{ id: "all", name: "All sections", dev: "" }, ...shelves].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="chip chip--dev"
                    aria-pressed={active === c.id}
                    onClick={() => {
                      setFilter(c.id);
                      setShown({});
                    }}
                  >
                    {c.name}
                    {c.dev && <span lang="sa">{c.dev}</span>}
                  </button>
                ))}
              </div>
            )}
            <span className="muted" style={{ fontSize: 14 }}>
              {plural(hub.sections.length, "section", "sections")} · pick one to see its chapters
            </span>
          </div>

          {hub.sections.length === 0 ? (
            <p className="muted" style={{ textAlign: "center" }}>
              New sections are on their way. Check back soon.
            </p>
          ) : (
            <div className="shelves">
              {shelves.map((g) => {
                const base = active === "all" ? SHELF : SHELF_ALONE;
                const limit = limitOf(g);
                const more = g.sections.length - limit;
                // Every shelf and card is in the HTML so search engines find them all; the rest are only hidden.
                return (
                  <section key={g.id} id={`shelf-${g.id}`} className="shelf" hidden={active !== "all" && active !== g.id} aria-labelledby={`shelf-${g.id}-title`}>
                    <div className="shelf__head">
                      <h3 id={`shelf-${g.id}-title`} className="shelf__title">
                        {g.name}
                        {g.dev && <span lang="sa">{g.dev}</span>}
                      </h3>
                      <span className="muted shelf__count">{plural(g.sections.length, "section", "sections")}</span>
                    </div>
                    <div className="shelf__grid">
                      {g.sections.map((s, i) => (
                        <SectionTile key={s.id} s={s} progress={progress} tracked={!!learner} hidden={i >= limit} />
                      ))}
                    </div>
                    {g.sections.length > base ? (
                      <button
                        type="button"
                        className="shelf__more"
                        aria-controls={`shelf-${g.id}`}
                        onClick={() => {
                          if (more > 0) setShown((x) => ({ ...x, [g.id]: limit + MORE }));
                          else {
                            setShown((x) => ({ ...x, [g.id]: base }));
                            document.getElementById(`shelf-${g.id}`)?.scrollIntoView({ block: "nearest" });
                          }
                        }}
                      >
                        {more > 0 ? `View more · ${plural(more, "section", "sections")}` : "Show fewer"}
                      </button>
                    ) : null}
                  </section>
                );
              })}
            </div>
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
