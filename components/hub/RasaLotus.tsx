"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Face, LotusBack, LotusDefs, PETAL, VEIN, RASAS, poseOf, type Pose } from "@/components/Dancer";

const START = 1;
const TURN_MS = 2800;
const BLEND_MS = 420;

/**
 * The nine rasas as a lotus: press a petal and the dancer in the middle makes that face.
 * It goes round by itself until someone picks one, or not at all where less motion is asked for.
 */
export default function RasaLotus() {
  const id = `rasa${useId().replace(/\W/g, "")}`;
  const [picked, setPicked] = useState(START);
  const [auto, setAuto] = useState(true);
  const [pose, setPose] = useState<Pose>(() => poseOf(START));
  const shown = useRef(pose);
  const petals = useRef<(SVGGElement | null)[]>([]);
  const rasa = RASAS[picked];

  useEffect(() => {
    if (!auto || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      if (!document.hidden) setPicked((i) => (i + 1) % RASAS.length);
    }, TURN_MS);
    return () => clearInterval(t);
  }, [auto]);

  useEffect(() => {
    const from = shown.current;
    const to = poseOf(picked);
    const ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : BLEND_MS;
    let start = 0;
    let frame = requestAnimationFrame(function step(now) {
      start ||= now;
      const t = ms ? Math.min(1, (now - start) / ms) : 1;
      const k = 1 - (1 - t) ** 3;
      const next = { ...to };
      for (const key of Object.keys(to) as (keyof Pose)[]) next[key] = from[key] + (to[key] - from[key]) * k;
      shown.current = next;
      setPose(next);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [picked]);

  const pick = (i: number) => {
    setAuto(false);
    setPicked(i);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const i = (picked + by + RASAS.length) % RASAS.length;
    pick(i);
    petals.current[i]?.focus();
  };

  return (
    <div className="rasa">
      <svg viewBox="-262 -262 524 524" className="rasa__lotus" role="radiogroup" aria-label="The nine rasas" onKeyDown={onKeyDown}>
        <LotusDefs id={id} />
        <LotusBack />
        {RASAS.map((r, i) => (
          <g
            key={r.id}
            ref={(el) => {
              petals.current[i] = el;
            }}
            role="radio"
            aria-checked={i === picked}
            aria-label={`${r.name}, ${r.mood.toLowerCase()}`}
            tabIndex={i === picked ? 0 : -1}
            className="rasa__petal"
            transform={`rotate(${i * 40})`}
            onClick={() => pick(i)}
          >
            <g className="rasa__lift">
              <path className="rasa__leaf" d={PETAL} fill={`url(#${id}${i === picked ? "lit" : "petal"})`} />
              <path className="rasa__vein" d={VEIN} />
              <path className="rasa__icon" d={r.icon} transform={`translate(0 -186) rotate(${-i * 40}) scale(1.2)`} />
            </g>
          </g>
        ))}
        <clipPath id={`${id}disc`}>
          <circle r="122" />
        </clipPath>
        <g className="rasa__centre" aria-hidden="true">
          <circle r="134" fill="#5e1a26" />
          <circle r="131" fill="none" stroke="#c9921f" strokeWidth="2" />
          <circle r="124" fill={`url(#${id}glow)`} stroke="#ddb46a" strokeWidth="4" />
          <g clipPath={`url(#${id}disc)`}>
            <g key={rasa.id} className="rasa__head" data-rasa={rasa.id}>
              <g transform="translate(0 6) scale(0.44) translate(-540 -520)">
                <Face p={pose} id={id} />
              </g>
            </g>
          </g>
        </g>
      </svg>
      <div key={rasa.id} className="rasa__caption">
        <p className="rasa__name">
          <span lang="sa" className="dev">
            {rasa.dev}
          </span>
          {rasa.name}
        </p>
        <p>
          <strong>{rasa.mood}.</strong> {rasa.line}
        </p>
      </div>
    </div>
  );
}
