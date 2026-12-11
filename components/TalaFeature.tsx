import Link from "next/link";
import TalaWheel from "./TalaWheel";
import { ArrowIcon, Divider, Highlight } from "./ui";

/** Small text badges for the feature points (in order). */
const ICONS = ["ताल", "धा", "X 0", "4×"];

/**
 * The homepage's feature section for the tala metronome. The wheel beside it plays, silently,
 * one cycle of Teentaal and then one of Adi Talam.
 */
export default function TalaFeature({
  eyebrow,
  kicker,
  heading,
  text,
  features,
  soon,
  btn,
  href,
}: {
  eyebrow: string;
  kicker: string;
  heading: string;
  text: string;
  features: { title?: string; text?: string }[];
  soon: string;
  btn: string;
  href: string;
}) {
  return (
    <section className="section section--jaal tala-feature" id="tala-metronome">
      <div className="container tala-feature__inner">
        <TalaWheel />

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
            {soon && <span className="tala-feature__soon">{soon}</span>}
          </div>
        </div>
      </div>
    </section>
  );
}
