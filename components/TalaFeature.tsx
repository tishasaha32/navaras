import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowIcon, Divider, Highlight } from "./ui";

/** Teentaal, drawn as a wheel: 16 mātrās, tāli on 1, 5, 13 and khāli on 9. */
const THEKA = ["धा", "धिं", "धिं", "धा", "धा", "धिं", "धिं", "धा", "धा", "तिं", "तिं", "ता", "ता", "धिं", "धिं", "धा"];
const MARKS: Record<number, { sign: string; khali?: boolean }> = { 0: { sign: "X" }, 4: { sign: "2" }, 8: { sign: "0", khali: true }, 12: { sign: "3" } };
const BEAT_S = 0.6;

/** Small text badges for the feature points (in order). */
const ICONS = ["ताल", "धा", "X 0", "4×"];

/**
 * The homepage's feature section for the tāla metronome. The wheel and the ṭhekā below it light
 * up beat by beat on their own (CSS only, silent), like the metronome playing Teentaal.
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
  const timing = { "--cycle": `${THEKA.length * BEAT_S}s` } as CSSProperties;
  return (
    <section className="section tala-feature" id="tala-metronome" style={timing}>
      <div className="container tala-feature__inner">
        <div className="tala-feature__visual" aria-hidden="true">
          <div className="tala-wheel">
            <div className="tala-wheel__ring" />
            {THEKA.map((_, i) => (
              <span
                key={i}
                className="tala-wheel__beat"
                data-mark={MARKS[i] ? (MARKS[i].khali ? "khali" : "tali") : undefined}
                style={{ "--i": i, "--delay": `${i * BEAT_S}s` } as CSSProperties}
              >
                <span className="tala-wheel__dot">{i + 1}</span>
                {MARKS[i] && <span className="tala-wheel__sign">{MARKS[i].sign}</span>}
              </span>
            ))}
            <div className="tala-wheel__center">
              <span lang="hi" className="tala-wheel__name">
                तीनताल
              </span>
              <span className="tala-wheel__sub">Teentaal · 16 mātrās</span>
              <span className="tala-wheel__drum">Tabla ṭhekā</span>
            </div>
          </div>
          <div lang="hi" className="tala-feature__theka">
            {[0, 8].map((row) => (
              <p key={row}>
                {THEKA.slice(row, row + 8).map((b, j) => {
                  const i = row + j;
                  return (
                    <span key={i} style={{ "--delay": `${i * BEAT_S}s` } as CSSProperties} data-sep={j === 3 || undefined}>
                      {b}
                    </span>
                  );
                })}
              </p>
            ))}
          </div>
        </div>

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
          {text && <p className="lead">{text}</p>}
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
