import Link from "next/link";
import { ArrowIcon, Divider, Highlight, Mandala } from "./ui";

/** Small text badges for the feature points (in order). */
const ICONS = ["✎", "ताल", "7", "→"];

/** A made-up last 7 days for the picture: minutes each day, ending today. */
const WEEK = [
  { day: "Tue", mins: 30 },
  { day: "Wed", mins: 45 },
  { day: "Thu", mins: 0 },
  { day: "Fri", mins: 60 },
  { day: "Sat", mins: 90 },
  { day: "Sun", mins: 40 },
  { day: "Mon", mins: 45 },
];

/** The homepage's feature section for Abhyas, the practice journal, with a picture of a journal beside it. */
export default function AbhyasFeature({
  eyebrow,
  kicker,
  heading,
  text,
  features,
  note,
  btn,
  href,
}: {
  eyebrow: string;
  kicker: string;
  heading: string;
  text: string;
  features: { title?: string; text?: string }[];
  note: string;
  btn: string;
  href: string;
}) {
  return (
    <section className="section abhyas-feature" id="abhyas">
      <div className="container abhyas-feature__inner">
        <div className="stack tala-feature__copy">
          <p className="tala-feature__top">
            {eyebrow && <span className="hero-new__tag">{eyebrow}</span>}
            {kicker && (
              <span lang="hi" className="dev">
                {kicker}
              </span>
            )}
          </p>
          <h2 className="h2" style={{ fontSize: "clamp(31px, 3.4vw, 46px)", lineHeight: 1.08, textWrap: "balance" }}>
            <Highlight text={heading} />
          </h2>
          <Divider />
          {text && <p className="lead tala-feature__lead">{text}</p>}
          {features.length > 0 && (
            <ul className="tala-feature__points">
              {features.map((f, i) => (
                <li key={i}>
                  <span className="tala-feature__icon" aria-hidden="true">
                    {ICONS[i % ICONS.length]}
                  </span>
                  <strong>{f.title}</strong>
                  {f.text && <span>{f.text}</span>}
                </li>
              ))}
            </ul>
          )}
          <div className="tala-feature__cta">
            {btn && (
              <Link href={href} className="btn btn--primary" style={{ minHeight: 56, padding: "0 30px" }}>
                {btn}
                <ArrowIcon />
              </Link>
            )}
            {note && <span className="tala-feature__soon">{note}</span>}
          </div>
        </div>

        <Link href={href} className="abhyas-book" aria-label="Open Abhyas, your practice journal" tabIndex={-1}>
          <Mandala style={{ right: -220, top: -200, width: 460, height: 460 }} />
          <div className="abhyas-book__head">
            <div>
              <span className="abhyas-book__label">Abhyas · अभ्यास</span>
              <strong className="abhyas-book__title">My practice journal</strong>
            </div>
            <div className="abhyas-book__streak">
              <strong>4</strong>
              <span>day streak</span>
            </div>
          </div>
          <ol className="abhyas-book__week" aria-hidden="true">
            {WEEK.map((d, i) => (
              <li key={d.day} data-today={i === WEEK.length - 1 ? "" : undefined}>
                <span className="abhyas-book__bar" style={{ height: d.mins ? `${(d.mins / 90) * 100}%` : 0 }} />
                <b>{d.day}</b>
              </li>
            ))}
          </ol>
          <div className="abhyas-book__entry" aria-hidden="true">
            <div className="abhyas-book__date">
              <strong>21</strong>
              <span>Mon</span>
            </div>
            <div className="abhyas-book__main">
              <span className="abhyas-book__badges">
                <b>45 min</b>
                <em>Great</em>
              </span>
              <span>Warm-up, footwork in three speeds, then the first half of my new piece.</span>
              <span className="abhyas-book__next">
                <b>Next time:</b> the ending, slowly, then at full speed
              </span>
            </div>
          </div>
        </Link>
      </div>
    </section>
  );
}
