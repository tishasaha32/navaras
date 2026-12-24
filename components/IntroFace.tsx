"use client";

import { useEffect, useRef, useState } from "react";
import { Face, REST, RASAS, poseOf, type Pose } from "@/components/Dancer";

/** When the first petal lights, how long each rasa has and how long a face takes to change, as in app/globals.css. */
const START_MS = 1100;
const TURN_MS = 320;
const BLEND_MS = 220;
/** How she comes in: calm, her eyes closed, so that the first rasa is a change too. */
const ASLEEP: Pose = { ...REST, lid: 1 };

/** Her face at a moment of the opening: each rasa flows into the next. */
function poseAt(ms: number): Pose {
  if (ms <= START_MS) return ASLEEP;
  const i = Math.min(RASAS.length - 1, Math.floor((ms - START_MS) / TURN_MS));
  const to = poseOf(i);
  const from = i ? poseOf(i - 1) : ASLEEP;
  const t = Math.min(1, (ms - START_MS - i * TURN_MS) / BLEND_MS);
  const k = t * t * (3 - 2 * t);
  const pose = { ...to };
  for (const key of Object.keys(to) as (keyof Pose)[]) pose[key] = from[key] + (to[key] - from[key]) * k;
  return pose;
}

/** The dancer in the opening. She follows the opening's own clock, so her face always matches the petal lighting up. */
export default function IntroFace() {
  const ref = useRef<SVGGElement>(null);
  const [pose, setPose] = useState(() => poseAt(0));

  useEffect(() => {
    const clock = ref.current
      ?.closest(".intro")
      ?.getAnimations()
      .find((a) => a instanceof CSSAnimation && a.animationName === "intro-end");
    if (!clock) return;
    // The opening waits for this if the page is slow to load (components/Intro.tsx).
    dispatchEvent(new Event("intro-face"));
    let frame = requestAnimationFrame(function step() {
      if (!("intro" in document.documentElement.dataset)) return;
      setPose(poseAt(Number(clock.currentTime)));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <g ref={ref} transform="translate(0 6) scale(0.44) translate(-540 -520)">
      <Face p={pose} id="intro" />
    </g>
  );
}
