"use client";

/**
 * Beside the 3D hands or feet: the bol, large, with the move under it in a few words, and an arrow on
 * either side to step through the beats. The same panel stays while the tala plays, following the bols,
 * so nothing moves when Play is pressed; only the arrows and Slow motion go, as they do nothing then.
 */
export default function StagePanel({
  beat,
  total,
  section,
  bol,
  move,
  how,
  playing,
  slow,
  onSlow,
  onStep,
}: {
  /** The beat shown, from 0. */
  beat: number;
  total: number;
  /** The beat's Vibhag or Anga, e.g. "Vibhag 2". */
  section: string;
  /** The bol on it; without one the move takes its place. */
  bol: string;
  move: string;
  /** How to do the move, in full, for screen readers: the 3D model shows it to everyone else. */
  how: string;
  playing: boolean;
  slow: boolean;
  onSlow: (slow: boolean) => void;
  onStep: (by: 1 | -1) => void;
}) {
  const big = bol || move;
  return (
    <div className="hand-stage__info" data-playing={playing || undefined} aria-live={playing ? "off" : "polite"}>
      <span className="hand-stage__beat">
        Beat {beat + 1} of {total}
        {section && ` · ${section}`}
      </span>
      <div className="hand-stage__step">
        <button type="button" onClick={() => onStep(-1)} disabled={playing} aria-label="Previous beat">
          ‹
        </button>
        <span className="hand-stage__bol" data-size={big.length > 12 ? "s" : big.length > 5 ? "m" : undefined}>
          {big}
        </span>
        <button type="button" onClick={() => onStep(1)} disabled={playing} aria-label="Next beat">
          ›
        </button>
      </div>
      {bol && <span className="hand-stage__move">{move}</span>}
      {!playing && <span className="sr-only">{how}</span>}
      <label className="hand-stage__slow">
        <input type="checkbox" checked={slow} disabled={playing} onChange={(e) => onSlow(e.target.checked)} />
        Slow motion
      </label>
    </div>
  );
}
