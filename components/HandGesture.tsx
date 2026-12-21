/**
 * Small drawings of the hand actions used to keep a tala: a clap (tali), a wave (khali), and finger
 * counts, where the finger being counted is coloured in.
 */

const FINGERS = {
  Thumb: { x: 4, y: 33, h: 22, rotate: -38 },
  Index: { x: 14, y: 11, h: 31 },
  Middle: { x: 24, y: 6, h: 35 },
  Ring: { x: 34, y: 9, h: 32 },
  Little: { x: 44, y: 17, h: 25 },
} as const;
type Finger = keyof typeof FINGERS;

/** One open hand, fingers up. `lit` colours one finger, or the whole hand. */
function Hand({ lit }: { lit?: Finger | "all" }) {
  return (
    <g strokeWidth="2" strokeLinejoin="round">
      {(Object.keys(FINGERS) as Finger[]).map((f) => {
        const p = FINGERS[f];
        const on = lit === "all" || lit === f;
        return (
          <rect
            key={f}
            x={p.x}
            y={p.y}
            width="9"
            height={p.h}
            rx="4.5"
            className={on ? "hand__on" : "hand__off"}
            transform={"rotate" in p ? `rotate(${p.rotate} ${p.x + 4.5} ${p.y + p.h})` : undefined}
          />
        );
      })}
      <rect x="12" y="35" width="42" height="30" rx="13" className={lit === "all" ? "hand__on" : "hand__off"} />
    </g>
  );
}

export type HandAction = "Clap" | "Wave" | Finger | string;

export default function HandGesture({ action }: { action: HandAction }) {
  if (action === "Clap") {
    return (
      <svg viewBox="0 0 84 76" className="hand" data-action="clap" aria-hidden="true">
        {/* Two palms meeting, tilted in towards each other. */}
        <g transform="translate(-4 14) rotate(24 33 66) scale(0.82)">
          <Hand lit="all" />
        </g>
        <g transform="translate(88 14) scale(-1 1) rotate(24 33 66) scale(0.82)">
          <Hand lit="all" />
        </g>
        <g className="hand__spark" strokeWidth="2.5" strokeLinecap="round">
          <line x1="42" y1="2" x2="42" y2="9" />
          <line x1="31" y1="5" x2="35" y2="11" />
          <line x1="53" y1="5" x2="49" y2="11" />
        </g>
      </svg>
    );
  }
  if (action === "Wave") {
    return (
      <svg viewBox="0 0 84 76" className="hand" data-action="wave" aria-hidden="true">
        <g transform="translate(14 6) rotate(-14 33 70)">
          <Hand lit="all" />
        </g>
        <g className="hand__motion" strokeWidth="2.5" strokeLinecap="round" fill="none">
          <path d="M8 22 q-6 10 0 20" />
          <path d="M3 18 q-8 14 0 28" />
          <path d="M76 22 q6 10 0 20" />
          <path d="M81 18 q8 14 0 28" />
        </g>
      </svg>
    );
  }
  const finger = action in FINGERS ? (action as Finger) : undefined;
  return (
    <svg viewBox="0 0 84 76" className="hand" data-action={finger ? "finger" : "rest"} aria-hidden="true">
      <g transform="translate(14 4)">
        <Hand lit={finger} />
      </g>
    </svg>
  );
}
