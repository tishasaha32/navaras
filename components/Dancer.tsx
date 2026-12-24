import type { ReactNode } from "react";

/* The site's dancer and the lotus she sits in, shared by the login page, the opening and the metronome's
   "coming soon" tabs. Plain drawing (not "use client"), so server pages can use it too. */

/** The lotus is drawn round 0,0: nine petals 40 degrees apart, reaching out to 250. */
export const PETAL = "M0-112C-68-148-62-212 0-250C62-212 68-148 0-112Z";
export const VEIN = "M0-128C-52-156-48-206 0-237C48-206 52-156 0-128Z";
const NINE = Array.from({ length: 9 }, (_, i) => i * 40);

export function LotusDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}petal`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#a02c50" />
        <stop offset="1" stopColor="#6d1c2c" />
      </linearGradient>
      <linearGradient id={`${id}lit`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffe29a" />
        <stop offset="1" stopColor="#e89a2c" />
      </linearGradient>
      <radialGradient id={`${id}glow`}>
        <stop offset="0" stopColor="#f5e6ca" />
        <stop offset="1" stopColor="#d9a556" />
      </radialGradient>
    </defs>
  );
}

/** The faint row of petals behind, outlined in gold. */
export function LotusBack() {
  return (
    <g aria-hidden="true" className="rasa__back">
      {NINE.map((deg) => (
        <g key={deg} transform={`rotate(${deg + 20})`}>
          <path d="M0-110C-64-150-58-212 0-248C58-212 64-150 0-110Z" />
          <circle cy="-255" r="3" />
        </g>
      ))}
    </g>
  );
}

/** What the face can do. Every number blends from one expression to the next. */
export type Pose = {
  /** Brow shapes, each from 0 to 1: bent down to the nose, drooping at the ends, raised high. */
  frown: number;
  sad: number;
  lift: number;
  /** One brow a little higher than the other. */
  cock: number;
  /** 0 is open, 1 is closed. */
  lid: number;
  /** Eyes opened wider, in px. */
  wide: number;
  lookX: number;
  lookY: number;
  /** The mouth: half its width, how far its corners drop, how far its middle drops, and how open it is. */
  mouth: number;
  corner: number;
  dip: number;
  open: number;
  blush: number;
  tilt: number;
  rise: number;
};

export const REST: Pose = { frown: 0, sad: 0, lift: 0, cock: 0, lid: 0, wide: 0, lookX: 0, lookY: 0, mouth: 40, corner: 0, dip: 0, open: 0, blush: 0, tilt: 0, rise: 0 };

type Rasa = { id: string; name: string; dev: string; mood: string; line: string; icon: string; pose: Partial<Pose> };

export const RASAS: Rasa[] = [
  {
    id: "shringara", name: "Shringara", dev: "शृंगार", mood: "Love", line: "One sidelong glance says it all.",
    icon: "M0 11C-15 1-12-11-5-11C-2-11 0-9 0-6C0-9 2-11 5-11C12-11 15 1 0 11Z",
    pose: { lid: 0.2, lookX: 15, lift: 0.25, cock: 6, mouth: 46, corner: -9, dip: 5, blush: 0.75, tilt: 7 },
  },
  {
    id: "hasya", name: "Hasya", dev: "हास्य", mood: "Joy", line: "The giggle you can’t hold in.",
    icon: "M-12-2A12 12 0 0 0 12-2ZM-8-11V-7M8-11V-7",
    pose: { lift: 0.7, lid: 0.42, mouth: 62, corner: -18, dip: 2, open: 62, blush: 0.9, tilt: -5 },
  },
  {
    id: "karuna", name: "Karuna", dev: "करुण", mood: "Compassion", line: "Your heart aches for them.",
    icon: "M0-13C6-4 9 0 9 4A9 9 0 0 1-9 4C-9 0-6-4 0-13Z",
    pose: { sad: 1, lid: 0.4, lookY: 6, mouth: 36, corner: 9, dip: -12, tilt: 5, rise: 8 },
  },
  {
    id: "raudra", name: "Raudra", dev: "रौद्र", mood: "Fury", line: "Eyes blazing. Better step back.",
    icon: "M1-14C3-7 10-4 9 4C8 10 4 13 0 13C-6 13-10 9-9 3C-8-1-5-3-4-7C-2-5-1-3 0-1C2-5 2-9 1-14Z",
    pose: { frown: 1.15, wide: 9, mouth: 42, corner: 9, dip: -14, open: 15, rise: 2 },
  },
  {
    id: "veera", name: "Veera", dev: "वीर", mood: "Courage", line: "Chin up. Nothing can shake you.",
    icon: "M0-13L11-9V0C11 7 5 11 0 13C-5 11-11 7-11 0V-9Z",
    pose: { lift: 0.55, wide: 4, mouth: 43, corner: -5, dip: 1, rise: -9 },
  },
  {
    id: "bhayanaka", name: "Bhayanaka", dev: "भयानक", mood: "Fear", line: "Wait… did something just move?",
    icon: "M4-14L-9 2H-1L-4 14L9-3H1Z",
    pose: { sad: 0.7, lift: 0.6, wide: 13, lookX: -14, mouth: 30, corner: 6, dip: -8, open: 20, tilt: -6, rise: 6 },
  },
  {
    id: "bibhatsa", name: "Bibhatsa", dev: "बीभत्स", mood: "Disgust", line: "Ugh. Take it away, please.",
    icon: "M-13-5C-9-11-5-11 0-5S9 1 13-5M-13 6C-9 0-5 0 0 6S9 12 13 6",
    pose: { frown: 0.7, cock: 12, lid: 0.48, lookX: 13, lookY: 3, mouth: 34, corner: 13, dip: -20, tilt: -9 },
  },
  {
    id: "adbhuta", name: "Adbhuta", dev: "अद्भुत", mood: "Wonder", line: "How is that even possible?",
    icon: "M0-14L4-4L14 0L4 4L0 14L-4 4L-14 0L-4-4Z",
    pose: { lift: 1.25, wide: 15, lookY: -4, mouth: 25, corner: 4, dip: -16, open: 54, blush: 0.3, rise: -3 },
  },
  {
    id: "shanta", name: "Shanta", dev: "शान्त", mood: "Peace", line: "Breathe out. All is still.",
    icon: "M5-12A13 13 0 1 0 12 7A10 10 0 0 1 5-12Z",
    pose: { lid: 1, lift: 0.15, mouth: 44, corner: -7, dip: 4, blush: 0.35 },
  },
];

export const poseOf = (i: number): Pose => ({ ...REST, ...RASAS[i].pose });
const n = (v: number) => Number(v.toFixed(1));

/** The viewer's left brow as two curves, outer end first; the other one is its mirror. */
const BROW = [408, 442, 426, 431, 445, 425, 464, 423, 483, 422, 503, 425, 524, 432];
const BROW_FROWN = [404, 426, 422, 422, 442, 424, 460, 431, 480, 438, 502, 449, 526, 462];
const BROW_SAD = [406, 464, 424, 455, 442, 447, 462, 437, 482, 427, 504, 414, 522, 410];
const BROW_LIFT = [406, 438, 420, 418, 442, 402, 466, 399, 488, 396, 508, 402, 524, 412];

function brow(p: Pose, mirror: boolean) {
  const v = BROW.map((a, i) => {
    const at = a + (BROW_FROWN[i] - a) * p.frown + (BROW_SAD[i] - a) * p.sad + (BROW_LIFT[i] - a) * p.lift;
    if (i % 2) return n(at + (mirror ? -p.cock : p.cock * 0.4));
    return n(mirror ? 1080 - at : at);
  });
  return `M${v[0]} ${v[1]}C${v.slice(2, 8).join(" ")}C${v.slice(8).join(" ")}`;
}

function Eye({ x, p, clip }: { x: number; p: Pose; clip: string }) {
  const [l, r, up, low] = [x - 55, x + 55, n(446 - p.wide * 1.3), n(509 + p.wide)];
  const shape = `M${l} 482Q${x} ${up} ${r} 482Q${x} ${low} ${l} 482Z`;
  const [top, bottom] = [(482 + up) / 2, (482 + low) / 2];
  const lid = n(top + (bottom - top) * p.lid);
  const out = x < 540 ? -1 : 1;
  const corner = x + out * 54;
  return (
    <>
      <clipPath id={clip}>
        <path d={shape} />
      </clipPath>
      <path d={shape} fill="#f4efe4" />
      <g clipPath={`url(#${clip})`}>
        <g transform={`translate(${n(p.lookX)} ${n(p.lookY)})`}>
          <circle cx={x} cy="481" r="18" fill="#3b2216" />
          <circle cx={x} cy="481" r="8" fill="#0c0605" />
          <circle cx={x + 6} cy="475" r="4" fill="#fff" />
        </g>
        <rect x={l - 5} y="420" width="120" height={n(Math.max(0, lid - 420))} fill="#b97a54" />
        {p.lid > 0.03 && <path d={`M${l} ${lid}H${r}`} stroke="#120806" strokeWidth="5" />}
      </g>
      <g fill="none" stroke="#120806" strokeLinecap="round">
        <path d={`M${l - 2} 483Q${x} ${n(up - 6)} ${r + 2} 482`} strokeWidth="6" opacity={n(1 - p.lid * 0.75)} />
        <path d={`M${corner} 482l${out * 22} -16`} strokeWidth="5" />
        <path d={`M${l + 2} 484Q${x} ${low + 3} ${r - 2} 484`} strokeWidth={n(2.5 + p.lid * 3)} />
      </g>
    </>
  );
}

/** What another tradition changes about her. */
export type Look = {
  skin?: string;
  shade?: string;
  costume?: string;
  metal?: string;
  lips?: [string, string];
  /** Drawn behind her head, over her hair and over her whole face. */
  back?: ReactNode;
  crown?: ReactNode;
  over?: ReactNode;
  /** Her own jasmine, jhumkas, nath and tikka, on unless said otherwise. */
  jasmine?: boolean;
  jhumkas?: boolean;
  nath?: boolean;
  tikka?: boolean;
};

/**
 * The site's dancer. Her jasmine, jhumkas, tikka and nath stay as they are while her face changes;
 * a `look` dresses her for another tradition. Drawn in the 1080 square she was first made in.
 */
export function Face({ p, id, look = {} }: { p: Pose; id: string; look?: Look }) {
  const { skin = "#c98b62", shade = "#b97a54", costume = "#8e2443", metal = "#d4a24c", lips = ["#8e1a28", "#a82434"], jasmine = true, jhumkas = true, nath = true, tikka = true } = look;
  const [l, r, end] = [n(540 - p.mouth), n(540 + p.mouth), n(630 + p.corner)];
  const inner = n(642 + p.dip);
  const under = n(inner + p.open);
  /** A broad laugh shows them. */
  const teeth = n(Math.min(1, Math.max(0, (-p.corner - 10) / 6)));
  const peak = n(p.dip < 0 ? p.dip * 0.4 : 0);
  return (
    <>
      <path d="M200 1080C230 920 380 870 470 846H610C700 870 850 920 880 1080Z" fill={costume} />
      <path d="M478 680C482 760 474 820 462 852H618C606 820 598 760 602 680Z" fill={shade} />
      <ellipse cx="540" cy="722" rx="70" ry="26" fill="#6e3c26" opacity="0.5" />
      <path d="M474 812Q540 872 606 812" fill="none" stroke={metal} strokeWidth="7" />
      <circle cx="540" cy="846" r="13" fill="#b3121f" stroke={metal} strokeWidth="5" />
      <g transform={`translate(0 ${n(p.rise)}) rotate(${n(p.tilt)} 540 740)`}>
        {look.back}
        <ellipse cx="540" cy="272" rx="120" ry="62" fill="#1a0f0c" />
        {jasmine && <path d="M446 252Q540 204 634 252" fill="none" stroke="#f4efe4" strokeWidth="18" strokeLinecap="round" strokeDasharray="1 23" />}
        <ellipse cx="540" cy="482" rx="218" ry="246" fill="#1a0f0c" />
        {[1, -1].map((side) => (
          <g key={side} transform={side < 0 ? "matrix(-1 0 0 1 1080 0)" : undefined}>
            {jasmine && <path d="M728 340Q782 392 762 464" fill="none" stroke="#f4efe4" strokeWidth="22" strokeLinecap="round" strokeDasharray="0.1 26" />}
            <ellipse cx="706" cy="524" rx="22" ry="42" fill={shade} />
            {jhumkas && (
              <g className="rasa-jhumka">
                <circle cx="712" cy="566" r="9" fill={metal} />
                <path d="M688 608Q712 566 736 608Z" fill={metal} />
                <path d="M692 616H734" stroke="#f4efe4" strokeWidth="8" strokeLinecap="round" strokeDasharray="0.1 13" />
              </g>
            )}
          </g>
        ))}
        <path d="M540 300C652 300 712 392 706 502C700 612 640 718 540 734C440 718 380 612 374 502C368 392 428 300 540 300Z" fill={skin} />
        <path d="M362 488C356 330 452 268 540 268C628 268 724 330 718 488C700 404 640 350 546 344L540 338L534 344C440 350 380 404 362 488Z" fill="#1a0f0c" />
        <path d="M540 272V338" stroke="#b3121f" strokeWidth="4" />
        {tikka && (
          <>
            <path d="M540 280V346" stroke={metal} strokeWidth="3" />
            <circle cx="540" cy="354" r="12" fill={metal} />
            <circle cx="540" cy="354" r="6" fill="#b3121f" />
          </>
        )}
        {look.crown}
        <g fill="#d9776a" opacity={n(p.blush)}>
          <ellipse cx="446" cy="562" rx="36" ry="19" />
          <ellipse cx="634" cy="562" rx="36" ry="19" />
        </g>
        <path d={brow(p, false)} fill="none" stroke="#1a0f0c" strokeWidth="9" strokeLinecap="round" />
        <path d={brow(p, true)} fill="none" stroke="#1a0f0c" strokeWidth="9" strokeLinecap="round" />
        <path d="M533 440L536 462M547 440L544 462" stroke="#8a5235" strokeWidth="4" strokeLinecap="round" opacity={n(Math.min(1, p.frown))} />
        <circle cx="540" cy="412" r="10" fill="#b3121f" />
        <Eye x={470} p={p} clip={`${id}l`} />
        <Eye x={610} p={p} clip={`${id}r`} />
        <path d="M546 500Q550 548 562 572Q550 586 540 582Q530 586 518 572" fill="none" stroke="#8a5235" strokeWidth="3.5" strokeLinecap="round" />
        {nath && (
          <>
            <circle cx="516" cy="590" r="15" fill="none" stroke={metal} strokeWidth="4" />
            <circle cx="505" cy="601" r="5" fill="#f4efe4" />
          </>
        )}
        <path d={`M${l} ${end}Q540 ${inner} ${r} ${end}Q540 ${under} ${l} ${end}Z`} fill="#4a0d16" />
        {teeth > 0 && <path d={`M${l} ${end}Q540 ${inner} ${r} ${end}Q540 ${n(inner + p.open * 0.5)} ${l} ${end}Z`} fill="#fffbf3" opacity={teeth} />}
        <path d={`M${l} ${end}Q520 ${n(616 + peak)} 540 ${n(625 + peak)}Q560 ${n(616 + peak)} ${r} ${end}Q540 ${inner} ${l} ${end}Z`} fill={lips[0]} />
        <path d={`M${l} ${end}Q540 ${n(under + 22)} ${r} ${end}Q540 ${under} ${l} ${end}Z`} fill={lips[1]} />
        {look.over}
      </g>
    </>
  );
}
