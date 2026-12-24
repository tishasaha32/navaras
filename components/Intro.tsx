import type { CSSProperties } from "react";
import { LotusBack, LotusDefs, PETAL, RASAS, VEIN } from "@/components/Dancer";
import IntroFace from "@/components/IntroFace";

/**
 * Decides, before anything is painted, whether the opening plays: only when a visit starts on the
 * home page, once per visit. A plain script, as React would start too late and the page would flash.
 * A tap, a key or a scroll goes straight to the curtains opening.
 */
function play() {
  const KEY = "navaras:intro";
  const OPEN_AT = 4150; // when the curtains start to part, as in app/globals.css
  const FACES_AT = 1050; // just before her first expression
  const root = document.documentElement;
  try {
    if (location.pathname !== "/" || location.hash || sessionStorage.getItem(KEY)) return;
    sessionStorage.setItem(KEY, "1");
  } catch {
    return;
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  root.dataset.intro = "";

  const parts = () => document.getAnimations().filter((a) => a instanceof CSSAnimation && a.animationName.startsWith("intro-"));
  // On a slow connection her face may not be ready to move yet: wait for it a little, so no expression is missed.
  let held: Animation[] = [];
  const go = () => {
    clearTimeout(wait);
    held.forEach((a) => a.play());
    held = [];
  };
  let wait = setTimeout(() => {
    held = parts().filter((a) => a.playState === "running");
    held.forEach((a) => a.pause());
    wait = setTimeout(go, 2500);
  }, FACES_AT);
  addEventListener("intro-face", go, { once: true });
  const skip = () => {
    go();
    parts().forEach((a) => {
      if (Number(a.currentTime) < OPEN_AT) a.currentTime = OPEN_AT;
    });
  };
  const events = ["pointerdown", "keydown", "wheel"];
  const done = () => {
    delete root.dataset.intro;
    events.forEach((e) => removeEventListener(e, skip));
    document.removeEventListener("animationend", ended);
    clearTimeout(timer);
    clearTimeout(wait);
    removeEventListener("intro-face", go);
  };
  const ended = (e: AnimationEvent) => {
    if (e.animationName === "intro-end") done();
  };
  events.forEach((e) => addEventListener(e, skip, { passive: true }));
  document.addEventListener("animationend", ended);
  // In case the animation never reports its end.
  const timer = setTimeout(done, 10000);
}

/**
 * The home page's opening, in the login page's lotus: nine petals open, one for each rasa, and turn
 * gold one after the other while the dancer in the middle makes that face; then the curtains part.
 */
export default function Intro() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `(${play.toString()})()` }} />
      <div className="intro" aria-hidden="true">
        <span className="intro__curtain intro__curtain--left" />
        <span className="intro__curtain intro__curtain--right" />
        <div className="intro__stage">
          <img src="/images/mandala-gold.svg" alt="" className="intro__mandala" />
          <div className="intro__lotus">
            <svg viewBox="-262 -262 524 524" className="intro__petals">
              <LotusDefs id="intro" />
              <LotusBack />
              {RASAS.map((r, i) => (
                <g key={r.id} transform={`rotate(${i * 40})`}>
                  <g className="intro__petal" style={{ "--i": i } as CSSProperties}>
                    <path className="rasa__leaf" d={PETAL} fill="url(#intropetal)" />
                    <path className="rasa__vein" d={VEIN} />
                    <path className="rasa__icon" d={r.icon} transform={`translate(0 -186) rotate(${-i * 40}) scale(1.2)`} />
                    <g className="intro__lit">
                      <path className="rasa__leaf" d={PETAL} fill="url(#introlit)" />
                      <path className="rasa__icon" d={r.icon} transform={`translate(0 -186) rotate(${-i * 40}) scale(1.2)`} />
                    </g>
                  </g>
                </g>
              ))}
              <clipPath id="introdisc">
                <circle r="122" />
              </clipPath>
              <g className="intro__disc">
                <circle r="134" fill="#5e1a26" />
                <circle r="131" fill="none" stroke="#c9921f" strokeWidth="2" />
                <circle r="124" fill="url(#introglow)" stroke="#ddb46a" strokeWidth="4" />
                <g clipPath="url(#introdisc)">
                  <g className="intro__face">
                    <IntroFace />
                  </g>
                </g>
              </g>
            </svg>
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
