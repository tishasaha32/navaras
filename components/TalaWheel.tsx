"use client";

import { useEffect, useState, type CSSProperties } from "react";

type Beat = { bol: string; kind?: "clap" | "wave"; sign?: string };
type Cycle = { name: string; lang: string; sub: string; drum: string; lang2: string; beats: Beat[]; rows: number[][]; bars: number[] };

const plain = (bols: string): Beat[] => bols.split(" ").map((bol) => ({ bol }));
const mark = (beats: Beat[], at: Record<number, Omit<Beat, "bol">>) => beats.map((b, i) => ({ ...b, ...at[i] }));

/** One cycle of Teentaal, then one of Adi Talam, round and round. */
const CYCLES: Cycle[] = [
  {
    name: "तीनताल",
    lang: "hi",
    sub: "Teentaal · 16 matras",
    drum: "Tabla theka",
    lang2: "hi",
    beats: mark(plain("धा धिं धिं धा धा धिं धिं धा धा तिं तिं ता ता धिं धिं धा"), {
      0: { kind: "clap", sign: "X" },
      4: { kind: "clap", sign: "2" },
      8: { kind: "wave", sign: "0" },
      12: { kind: "clap", sign: "3" },
    }),
    rows: [
      [0, 8],
      [8, 16],
    ],
    bars: [3, 11],
  },
  {
    name: "आदि ताल",
    lang: "hi",
    sub: "Adi Talam · 8 aksharas",
    drum: "Mridangam sollu",
    lang2: "en",
    // Laghu of 4 (clap and three finger counts), then two Drutams (clap, wave).
    beats: mark(plain("ta ka dhi mi ta ka ju nu"), {
      0: { kind: "clap", sign: "I" },
      4: { kind: "clap", sign: "O" },
      5: { kind: "wave" },
      6: { kind: "clap", sign: "O" },
      7: { kind: "wave" },
    }),
    rows: [[0, 8]],
    bars: [3, 5],
  },
];
const BEAT_MS = 600;

/** The homepage feature's silent wheel: the beat moves round it, and the bols below light up with it. */
export default function TalaWheel() {
  const [step, setStep] = useState({ cycle: 0, beat: 0 });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setStep(({ cycle, beat }) =>
        beat + 1 < CYCLES[cycle].beats.length ? { cycle, beat: beat + 1 } : { cycle: (cycle + 1) % CYCLES.length, beat: 0 },
      );
    }, BEAT_MS);
    return () => window.clearInterval(id);
  }, []);

  const c = CYCLES[step.cycle];
  return (
    <div className="tala-feature__visual" aria-hidden="true">
      <div key={step.cycle} className="tala-wheel" style={{ "--n": c.beats.length } as CSSProperties}>
        <div className="tala-wheel__ring" />
        {c.beats.map((b, i) => (
          <span
            key={i}
            className="tala-wheel__beat"
            data-mark={b.kind === "clap" ? "tali" : b.kind === "wave" ? "khali" : undefined}
            data-on={i === step.beat || undefined}
            style={{ "--i": i } as CSSProperties}
          >
            <span className="tala-wheel__dot">{i + 1}</span>
            {b.sign && <span className="tala-wheel__sign">{b.sign}</span>}
          </span>
        ))}
        <div className="tala-wheel__center">
          <span lang={c.lang} className="tala-wheel__name">
            {c.name}
          </span>
          <span className="tala-wheel__sub">{c.sub}</span>
          <span className="tala-wheel__drum">{c.drum}</span>
        </div>
      </div>
      <div key={`bols-${step.cycle}`} lang={c.lang2} className="tala-feature__theka">
        {c.rows.map(([from, to]) => (
          <p key={from}>
            {c.beats.slice(from, to).map((b, j) => {
              const i = from + j;
              return (
                <span key={i} data-on={i === step.beat || undefined} data-sep={c.bars.includes(i) || undefined}>
                  {b.bol}
                </span>
              );
            })}
          </p>
        ))}
      </div>
    </div>
  );
}
