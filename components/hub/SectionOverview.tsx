"use client";

import Link from "next/link";
import { LockIcon, Toran } from "@/components/ui";
import { CARD, img } from "@/lib/img";
import { HUB_PATH, itemHref, type SectionSummary } from "@/lib/content/hub";
import { STATUS_BADGE, nextInSection, sectionStats } from "@/lib/learner/stats";
import { loginHref } from "./HubBar";
import { BookIcon, CheckCircle, QuizIcon } from "./icons";
import { useLearner } from "./LearnerProvider";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * A section's own page: its picture, the full description, every chapter and quiz, and (logged in)
 * how far the learner has got, with a button to start or carry on.
 */
export default function SectionOverview({ section: s, categoryName }: { section: SectionSummary; categoryName: string }) {
  const { ready, learner, progress } = useLearner();
  const st = sectionStats(s, progress);
  const next = nextInSection(s, progress);
  const first = s.chapters[0] ?? s.quizzes[0];
  const href = learner && st.status === "Completed" ? first && itemHref(s, first) : next?.href;
  const cta = !learner || st.status === "Not started" ? "Start reading" : st.status === "Completed" ? "Read again" : "Continue reading";

  return (
    <section className="hero-section sec-over">
      <Toran />
      <div className="container sec-over__inner">
        <nav aria-label="Breadcrumb" className="sec-over__crumbs">
          <Link href={HUB_PATH}>Natyashastra Hub</Link>
          <span aria-hidden="true">›</span>
          {categoryName ? <Link href={`${HUB_PATH}?category=${encodeURIComponent(s.cat)}#library`}>{categoryName}</Link> : <span>Library</span>}
        </nav>

        <div className="sec-over__top">
          <div className="sec-over__media">{s.img && <img {...img(s.img, "(max-width: 760px) 100vw, 480px", CARD)} alt={s.title} className="cover" decoding="async" />}</div>
          <div className="sec-over__text">
            {categoryName && <span className="eyebrow">{categoryName}</span>}
            <h1 className="display sec-over__title">{s.title}</h1>
            {s.dev && (
              <span lang="sa" className="sec-over__dev">
                {s.dev}
              </span>
            )}
            <p className="sec-over__desc">{s.desc}</p>
            <span className="sec-tile__meta">
              <span>
                <BookIcon />
                {plural(s.chapters.length, "chapter", "chapters")}
              </span>
              {s.quizzes.length > 0 && (
                <span>
                  <QuizIcon />
                  {plural(s.quizzes.length, "quiz", "quizzes")}
                </span>
              )}
            </span>
            {learner && (
              <div className="sec-over__progress">
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
                  <span className="status-pill" style={{ background: STATUS_BADGE[st.status].bg, color: STATUS_BADGE[st.status].ink }}>
                    {st.status}
                  </span>
                  <span className="muted" style={{ fontSize: 14 }}>
                    {st.read} of {plural(st.total, "chapter", "chapters")} read · {st.quizDone} of {plural(s.quizzes.length, "quiz", "quizzes")} taken
                  </span>
                </div>
                <div aria-hidden="true" className="progress" style={{ height: 8 }}>
                  <div style={{ width: `${st.pct}%` }} />
                </div>
              </div>
            )}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", marginTop: 6 }}>
              {href && (
                <Link href={href} className="btn btn--primary btn--sm" style={{ minHeight: 50 }}>
                  {cta} →
                </Link>
              )}
              {ready && !learner && (
                <Link href={loginHref(href ?? HUB_PATH)} style={{ fontWeight: 700 }}>
                  Log in to track progress
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="sec-over__lists">
          {s.chapters.length > 0 && (
            <div className="ml-panel" style={{ flex: "2 1 420px" }}>
              <h2 style={{ fontSize: 24 }}>Chapters</h2>
              <ol className="sec-over__list">
                {s.chapters.map((c, i) => {
                  const read = learner && progress.read[c.id];
                  return (
                    <li key={c.id}>
                      <Link href={itemHref(s, c)} className={`ml-item${read ? " ml-item--done" : ""}`}>
                        <span className="sec-over__num">{read ? <CheckCircle size={20} /> : i + 1}</span>
                        <span style={{ flex: 1, display: "flex", flexDirection: "column", lineHeight: 1.3 }}>
                          <strong>{c.title}</strong>
                          {c.desc && (
                            <span className="muted" style={{ fontSize: 13 }}>
                              {c.desc}
                            </span>
                          )}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
          {s.quizzes.length > 0 && (
            <div className="ml-panel" style={{ flex: "1 1 300px" }}>
              <h2 style={{ fontSize: 24 }}>Quizzes</h2>
              {ready && !learner && (
                <span className="muted" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 14 }}>
                  <LockIcon size={14} />
                  Quizzes need a free login
                </span>
              )}
              {s.quizzes.map((q) => {
                const r = learner && progress.quizzes[q.id];
                return (
                  <Link key={q.id} href={itemHref(s, q)} className={`ml-item${r ? " ml-item--done" : ""}`}>
                    {r ? <CheckCircle /> : <QuizIcon />}
                    <span style={{ flex: 1, display: "flex", flexDirection: "column", lineHeight: 1.3 }}>
                      <strong>{q.title}</strong>
                      <span className="muted" style={{ fontSize: 13 }}>
                        {q.type}
                      </span>
                    </span>
                    {r ? (
                      <span style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 600, color: "var(--green)" }}>{r.best}%</span>
                    ) : (
                      <span style={{ fontWeight: 700, color: "var(--rose)" }}>Start</span>
                    )}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
