import Link from "next/link";
import { CARD, img } from "@/lib/img";
import { sectionHref, type SectionSummary } from "@/lib/content/hub";
import { STATUS_BADGE, sectionStats } from "@/lib/learner/stats";
import type { Progress } from "@/lib/learner/types";
import { BookIcon, QuizIcon } from "./icons";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * A small card for a section: picture, title, chapter and quiz counts, and (logged in) progress.
 * It opens the section's own page, where the full description and the chapter list are.
 */
export default function SectionTile({ s, progress, tracked, hidden }: { s: SectionSummary; progress: Progress; tracked: boolean; hidden?: boolean }) {
  const st = sectionStats(s, progress);
  return (
    <Link href={sectionHref(s)} className="sec-tile" hidden={hidden}>
      <div className="sec-tile__media">
        {s.img && <img {...img(s.img, "(max-width: 640px) 50vw, 300px", CARD)} alt="" className="cover" loading="lazy" decoding="async" />}
        {tracked && st.status !== "Not started" && (
          <span className="sec-tile__status" style={{ background: STATUS_BADGE[st.status].bg, color: STATUS_BADGE[st.status].ink }}>
            {st.status}
          </span>
        )}
      </div>
      <div className="sec-tile__body">
        <span className="sec-tile__title">{s.title}</span>
        {s.dev && (
          <span lang="sa" className="sec-tile__dev">
            {s.dev}
          </span>
        )}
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
        {tracked && (
          <div aria-hidden="true" className="progress sec-tile__bar">
            <div style={{ width: `${st.pct}%` }} />
          </div>
        )}
      </div>
    </Link>
  );
}
