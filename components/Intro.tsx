import type { CSSProperties } from "react";
import { img } from "@/lib/img";

/** The logo's own five colours, read from logo.png, in its order: yellow, red, maroon, green, blue. */
const COLOURS = ["#fcaf3c", "#eb1d23", "#9e2064", "#38b249", "#1b76ba"];
/** One petal for each of the nine rasas (nava rasa); no two neighbours share a colour. */
const PETALS = Array.from({ length: 9 }, (_, i) => COLOURS[i % COLOURS.length]);

/**
 * Decides, before anything is painted, whether the opening plays: only when a visit starts on the
 * home page, once per visit. A plain script, as React would start too late and the page would flash.
 * A tap, a key or a scroll goes straight to the curtains opening.
 */
function play() {
  const KEY = "navaras:intro";
  const OPEN_AT = 2100; // when the curtains start to part, as in app/globals.css
  const root = document.documentElement;
  try {
    if (location.pathname !== "/" || location.hash || sessionStorage.getItem(KEY)) return;
    sessionStorage.setItem(KEY, "1");
  } catch {
    return;
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  root.dataset.intro = "";

  const skip = () => {
    document.getAnimations().forEach((a) => {
      if (a instanceof CSSAnimation && a.animationName.startsWith("intro-") && Number(a.currentTime) < OPEN_AT) a.currentTime = OPEN_AT;
    });
  };
  const events = ["pointerdown", "keydown", "wheel"];
  const done = () => {
    delete root.dataset.intro;
    events.forEach((e) => removeEventListener(e, skip));
    document.removeEventListener("animationend", ended);
    clearTimeout(timer);
  };
  const ended = (e: AnimationEvent) => {
    if (e.animationName === "intro-end") done();
  };
  events.forEach((e) => addEventListener(e, skip, { passive: true }));
  document.addEventListener("animationend", ended);
  // In case the animation never reports its end.
  const timer = setTimeout(done, 8000);
}

/** The home page's opening: a lotus of nine petals blooms round the logo, then stage curtains part. */
export default function Intro() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `(${play.toString()})()` }} />
      <div className="intro" aria-hidden="true">
        <div className="intro__curtain intro__curtain--left" />
        <div className="intro__curtain intro__curtain--right" />
        <div className="intro__stage">
          <div className="intro__lotus">
            <img src="/images/mandala-gold.svg" alt="" aria-hidden="true" className="intro__mandala" />
            <svg viewBox="-100 -100 200 200" className="intro__petals">
              {PETALS.map((fill, i) => (
                <g key={i} transform={`rotate(${i * 40})`}>
                  <path d="M0 -44C-21 -58 -17 -80 0 -96C17 -80 21 -58 0 -44Z" fill={fill} style={{ "--i": i } as CSSProperties} />
                </g>
              ))}
            </svg>
            <span className="intro__disc">
              <img {...img("/images/logo.png", "128px", [128, 256])} alt="" aria-hidden="true" width={96} height={96} />
            </span>
          </div>
          <p className="intro__name">
            {[..."Navaras"].map((c, i) => (
              <span key={i} style={{ "--i": i } as CSSProperties}>
                {c}
              </span>
            ))}
          </p>
          <span className="intro__line" />
        </div>
      </div>
    </>
  );
}
