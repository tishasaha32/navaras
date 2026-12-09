"use client";

import { Fragment, useEffect, useRef, useState } from "react";

export type MusicSystem = "hindustani" | "carnatic";
export const MUSIC_SYSTEMS: { value: MusicSystem; label: string }[] = [
  { value: "hindustani", label: "Hindustani" },
  { value: "carnatic", label: "Carnatic" },
];

type Tala = {
  name: string;
  /** Beats in each section (Vibhāg or Aṅga); the first beat of each is accented. */
  groups: number[];
  /** The ṭhekā, bols or sollu, one per beat ("" when there is none). */
  bols: string[];
  /** What the hand does on each beat: Clap, a finger count or Wave. */
  hands: string[];
  /** Optional mark above each section: X 2 0 3 in Hindustani, the Aṅga name in Carnatic. */
  marks?: string[];
  /** Aṅga symbols, e.g. "1 0 0", for Sulādi tālas. */
  symbols?: string;
};

const FINGERS = ["Little", "Ring", "Middle", "Index", "Thumb"];
/** Clap (or Wave) on the first beat, then count the rest on the fingers. */
const count = (size: number, first = "Clap") => [first, ...Array.from({ length: size - 1 }, (_, i) => FINGERS[i % FINGERS.length])];

/* ---------- Hindustani ---------- */

/** Each Vibhāg starts with a clap (Tāḷī), or a wave on Khālī (marked 0). */
const hindustani = (name: string, groups: number[], marks: string[], bols: string): Tala => ({
  name,
  groups,
  marks,
  bols: bols ? bols.split(" ") : Array(groups.reduce((a, b) => a + b, 0)).fill(""),
  hands: groups.flatMap((g, i) => count(g, marks[i] === "0" ? "Wave" : "Clap")),
});

const HINDUSTANI: Tala[] = [
  hindustani("Teentaal", [4, 4, 4, 4], ["X", "2", "0", "3"], "dhā dhin dhin dhā dhā dhin dhin dhā dhā tin tin tā tā dhin dhin dhā"),
  hindustani("Rupak", [3, 2, 2], ["0", "1", "2"], "tī tī nā dhī nā dhī nā"),
  hindustani("Ektaal", [2, 2, 2, 2, 2, 2], ["X", "0", "2", "0", "3", "4"], "dhin dhin dhāge tirakiṭa tū nā kat tā dhāge tirakiṭa dhī nā"),
  hindustani("Dhamaar", [5, 2, 3, 4], ["X", "2", "0", "3"], "ka dhi ṭa dhi ṭa dhā – ga ti ṭa ti ṭa tā –"),
  hindustani("Pancham Sawari", [3, 4, 4, 4], ["X", "2", "0", "3"], ""),
];

/* ---------- Carnatic ---------- */

const chapu = (name: string, groups: number[], sollu: string): Tala => ({ name, groups, bols: sollu.split(" "), hands: groups.flatMap((g) => count(g)) });

const CHAPU: Tala[] = [
  chapu("Tisra Chāpu", [1, 2], "ta ki ṭa"),
  chapu("Caturaśra Chāpu", [2, 2], "ta ka dhi mi"),
  chapu("Khaṇḍa Chāpu", [2, 3], "ta ka ta ki ṭa"),
  chapu("Miśra Chāpu", [3, 2, 2], "ta ki ṭa ta ka dhi mi"),
  chapu("Saṅkīrṇa Chāpu", [4, 5], "ta ka dhi mi ta ka ta ki ṭa"),
];

const JATIS = [
  { name: "Tisra", count: 3, sollu: "ta ki ṭa" },
  { name: "Caturaśra", count: 4, sollu: "ta ka dhi mi" },
  { name: "Khaṇḍa", count: 5, sollu: "ta ka ta ki ṭa" },
  { name: "Miśra", count: 7, sollu: "ta ki ṭa ta ka dhi mi" },
  { name: "Saṅkīrṇa", count: 9, sollu: "ta ka dhi mi ta ka ta ki ṭa" },
];

/** I = Laghu, O = Druta, U = Anudruta. */
const SULADI = [
  { name: "Dhruva", angas: "IOII" },
  { name: "Maṭhya", angas: "IOI" },
  { name: "Rūpaka", angas: "OI" },
  { name: "Jhampa", angas: "IUO" },
  { name: "Triputa", angas: "IOO" },
  { name: "Aṭa", angas: "IIOO" },
  { name: "Eka", angas: "I" },
];

const ANGA = {
  I: { name: "Laghu", symbol: "1", hands: (n: number) => count(n), sollu: (j: (typeof JATIS)[number]) => j.sollu.split(" ") },
  O: { name: "Druta", symbol: "0", hands: () => ["Clap", "Wave"], sollu: () => ["ta", "ka"] },
  U: { name: "Anudruta", symbol: "U", hands: () => ["Clap"], sollu: () => ["ta"] },
};
const symbolsOf = (angas: string) => [...angas].map((a) => ANGA[a as keyof typeof ANGA].symbol).join(" ");

function suladi(taIndex: number, jatiIndex: number): Tala {
  const t = SULADI[taIndex];
  const j = JATIS[jatiIndex];
  const parts = [...t.angas].map((a) => ANGA[a as keyof typeof ANGA]);
  const adi = t.name === "Triputa" && j.name === "Caturaśra" ? " (Ādi tāla)" : "";
  return {
    name: `${j.name} jāti ${t.name} tāla${adi}`,
    groups: parts.map((p) => p.hands(j.count).length),
    hands: parts.flatMap((p) => p.hands(j.count)),
    bols: parts.flatMap((p) => p.sollu(j)),
    marks: parts.map((p) => p.name),
    symbols: symbolsOf(t.angas),
  };
}

/* ---------- Player ---------- */

const SPEEDS = [
  { value: 0.5, label: "0.5×", hint: "Half speed" },
  { value: 1, label: "1×", hint: "Base speed" },
  { value: 2, label: "2×", hint: "Double" },
  { value: 4, label: "4×", hint: "Four times" },
];

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_S = 0.1;

type Family = "chapu" | "suladi";

function Choice<T extends string | number>({ label, options, value, onChange }: { label: string; options: { value: T; label: string; sub?: string }[]; value: T | null; onChange: (v: T) => void }) {
  return (
    <div className="metronome__step">
      <span className="metronome__step-label">{label}</span>
      <div className="metronome__options" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
            {o.label}
            {o.sub && <span>{o.sub}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * A tāla metronome for lessons: choose a tāla, and the beat cells light up in time with the clicks.
 * With `system` set (e.g. inside a Hindustani tab) it offers only that system's tālas.
 */
export default function Metronome({ system: fixedSystem }: { system?: MusicSystem }) {
  const [chosenSystem, setSystem] = useState<MusicSystem | null>(null);
  const system = fixedSystem ?? chosenSystem;
  const [hIndex, setHIndex] = useState<number | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [chapuIndex, setChapuIndex] = useState<number | null>(null);
  const [jatiIndex, setJatiIndex] = useState<number | null>(null);
  const [suladiIndex, setSuladiIndex] = useState<number | null>(null);

  const [bpm, setBpm] = useState(60);
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [cycle, setCycle] = useState(0);

  const tala: Tala | null =
    system === "hindustani" && hIndex !== null
      ? HINDUSTANI[hIndex]
      : system === "carnatic" && family === "chapu" && chapuIndex !== null
        ? CHAPU[chapuIndex]
        : system === "carnatic" && family === "suladi" && jatiIndex !== null && suladiIndex !== null
          ? suladi(suladiIndex, jatiIndex)
          : null;
  const talaKey = tala ? `${tala.name}|${tala.hands.length}` : "";

  // The scheduler reads these on every tick, so changes apply from the next beat without a restart.
  const live = useRef({ tala, bpm, speed });
  live.current = { tala, bpm, speed };

  const root = useRef<HTMLDivElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const timer = useRef<number>(0);
  const frame = useRef<number>(0);
  const next = useRef({ time: 0, beat: 0, cycle: 1 });
  const queue = useRef<{ time: number; beat: number; cycle: number }[]>([]);

  const stop = () => {
    window.clearInterval(timer.current);
    cancelAnimationFrame(frame.current);
    queue.current = [];
    setPlaying(false);
    setBeat(-1);
  };

  const click = (ctx: AudioContext, time: number, level: 0 | 1 | 2) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = [880, 1175, 1568][level];
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime([0.3, 0.55, 0.9][level], time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.07);
  };

  const start = async () => {
    const ctx = (audio.current ??= new AudioContext());
    await ctx.resume();
    next.current = { time: ctx.currentTime + 0.05, beat: 0, cycle: 1 };
    queue.current = [];

    const schedule = () => {
      const { tala, bpm, speed } = live.current;
      if (!tala) return;
      const total = tala.hands.length;
      const starts = tala.groups.reduce<number[]>((acc, g) => [...acc, (acc.at(-1) ?? 0) + g], [0]);
      while (next.current.time < ctx.currentTime + SCHEDULE_AHEAD_S) {
        const b = next.current.beat % total;
        click(ctx, next.current.time, b === 0 ? 2 : starts.includes(b) ? 1 : 0);
        queue.current.push({ time: next.current.time, beat: b, cycle: next.current.cycle });
        next.current.time += 60 / (bpm * speed);
        next.current.beat = b + 1;
        if (b + 1 === total) next.current.cycle += 1;
      }
    };

    const draw = () => {
      while (queue.current.length && queue.current[0].time <= ctx.currentTime) {
        const q = queue.current.shift()!;
        setBeat(q.beat);
        setCycle(q.cycle);
      }
      frame.current = requestAnimationFrame(draw);
    };

    schedule();
    timer.current = window.setInterval(schedule, LOOKAHEAD_MS);
    frame.current = requestAnimationFrame(draw);
    setPlaying(true);
  };

  // A new tāla restarts the count from Sam; with no tāla chosen, the player stops.
  useEffect(() => {
    next.current.beat = 0;
    next.current.cycle = 1;
    queue.current = [];
    setBeat(-1);
    setCycle(1);
    if (!talaKey) stop();
  }, [talaKey]);

  // Stop when hidden, e.g. when the learner switches to another tab.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === 0) stop();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(
    () => () => {
      window.clearInterval(timer.current);
      cancelAnimationFrame(frame.current);
      void audio.current?.close();
    },
    [],
  );

  let offset = 0;
  const sections = (tala?.groups ?? []).map((size, g) => {
    const beats = Array.from({ length: size }, (_, i) => offset + i);
    offset += size;
    return { beats, mark: tala?.marks?.[g] };
  });
  const hasBols = Boolean(tala?.bols.some(Boolean));

  return (
    <div ref={root} className="metronome" role="group" aria-label="Tāla metronome">
      <div className="metronome__steps">
        {!fixedSystem && <Choice<MusicSystem> label="Music system" value={system} onChange={setSystem} options={MUSIC_SYSTEMS} />}

        {system === "hindustani" && (
          <Choice label="Tāla" value={hIndex} onChange={setHIndex} options={HINDUSTANI.map((t, i) => ({ value: i, label: t.name, sub: `${t.hands.length} beats` }))} />
        )}

        {system === "carnatic" && (
          <Choice<Family>
            label="Tāla family"
            value={family}
            onChange={setFamily}
            options={[
              { value: "chapu", label: "Chāpu tāla" },
              { value: "suladi", label: "Sulādi Sapta tāla" },
            ]}
          />
        )}

        {system === "carnatic" && family === "chapu" && (
          <Choice label="Chāpu" value={chapuIndex} onChange={setChapuIndex} options={CHAPU.map((t, i) => ({ value: i, label: t.name, sub: `${t.groups.join(" + ")} = ${t.hands.length}` }))} />
        )}

        {system === "carnatic" && family === "suladi" && (
          <>
            <Choice label="Jāti" value={jatiIndex} onChange={setJatiIndex} options={JATIS.map((j, i) => ({ value: i, label: j.name, sub: `Laghu of ${j.count}` }))} />
            <Choice label="Tāla" value={suladiIndex} onChange={setSuladiIndex} options={SULADI.map((t, i) => ({ value: i, label: t.name, sub: symbolsOf(t.angas) }))} />
          </>
        )}
      </div>

      {!tala ? (
        <p className="metronome__status">
          {system === "carnatic" && family === "suladi" ? "Choose a Jāti and a Tāla to start." : "Choose a tāla above to start the metronome."}
        </p>
      ) : (
        <>
          <p className="metronome__title">
            <strong>{tala.name}</strong>
            {tala.symbols && <span> · {tala.symbols}</span>}
            <span> · {tala.hands.length} beats</span>
          </p>

          {hasBols && (
            <div className="metronome__bols">
              <span className="metronome__step-label">{system === "hindustani" ? "Ṭhekā" : "Sollu"}</span>
              <p>
                {sections.map((sec, g) => (
                  <Fragment key={g}>
                    {g > 0 && <span className="metronome__bar"> | </span>}
                    {sec.beats.map((b) => (
                      <span key={b} className="metronome__bol" data-active={b === beat || undefined}>
                        {tala.bols[b]}
                      </span>
                    ))}
                  </Fragment>
                ))}
              </p>
            </div>
          )}

          <div className="metronome__controls">
            <button type="button" className="metronome__play" onClick={() => (playing ? stop() : void start())} aria-pressed={playing}>
              {playing ? "■ Stop" : "▶ Play"}
            </button>
            <label className="metronome__field metronome__tempo">
              <span>
                Tempo <strong>{bpm}</strong> beats/min
              </span>
              <input type="range" min={30} max={120} step={1} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} />
            </label>
          </div>

          <div className="metronome__speeds" role="group" aria-label="Speed">
            {SPEEDS.map((s) => (
              <button key={s.value} type="button" aria-pressed={speed === s.value} onClick={() => setSpeed(s.value)}>
                <strong>{s.label}</strong>
                <span>{s.hint}</span>
              </button>
            ))}
          </div>

          <div className="metronome__cycle" aria-hidden="true">
            {sections.map((sec, g) => (
              <div key={g} className="metronome__section">
                {sec.mark && <span className="metronome__mark">{sec.mark}</span>}
                <div className="metronome__beats">
                  {sec.beats.map((b) => (
                    <div key={b} className="metronome__beat" data-active={b === beat || undefined} data-sam={b === 0 || undefined}>
                      <span className="metronome__num">{b + 1}</span>
                      <span className="metronome__label">{tala.hands[b]}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <p className="metronome__status" aria-live="polite">
            {playing ? `Cycle ${cycle} · ${Math.round(bpm * speed)} clicks a minute` : `${Math.round(bpm * speed)} clicks a minute at ${SPEEDS.find((s) => s.value === speed)?.label}. Press Play to start.`}
          </p>
        </>
      )}
    </div>
  );
}
