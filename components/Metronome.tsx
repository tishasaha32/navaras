"use client";

import { Fragment, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

import { MUSIC_SYSTEMS, type MusicSystem } from "@/lib/content/music-systems";
import { plainText } from "@/lib/content/plain";
import { ABHYAS_PATH } from "@/lib/learner/journal";
import { loadDrum, playBol, type Drum } from "./drums";
import { THEKAS, ThekaPlayer, loadSollu, loadTheka, solluRecital, thekaBpm, thekaRecitals, thekaVoiceAt, voiceAt, type Anga, type Recital } from "./theka";
import HandGesture from "./HandGesture";
import FeetStage, { FootChart, beatLabel, stepsOf } from "./FeetStage";
import HandStage from "./HandStage";

/** Systems whose talas are shown; the rest show "coming soon" until theirs are added. Odissi's talas are
 * written below but hidden for now: add "odissi" here to show them again. */
const READY: MusicSystem[] = ["hindustani", "carnatic", "simple"];

type Tala = {
  name: string;
  /** Beats in each section (Vibhag or Anga); the first beat of each is accented. */
  groups: number[];
  /** The theka, bols or sollu, one per beat ("" when there is none). */
  bols: string[];
  /** What the hand does on each beat: Clap, a finger count or Wave. */
  hands: string[];
  /** Optional mark above each section: X 2 0 3 in Hindustani, the Anga name in Carnatic. */
  marks?: string[];
  /** Anga symbols, e.g. "1 0 0", for Suladi talas. */
  symbols?: string;
};

/** Carnatic Laghu counts start from the little finger. */
const FINGERS = ["Little", "Ring", "Middle", "Index", "Thumb"];
/** Hindustani counts after a Tali or Khali start from the index finger. */
const H_FINGERS = ["Index", "Middle", "Ring", "Little", "Thumb"];
/** Clap (or Wave) on the first beat, then count the rest on the fingers. */
const count = (size: number, first = "Clap", fingers = FINGERS) => [first, ...Array.from({ length: size - 1 }, (_, i) => fingers[i % fingers.length])];

/** A held or empty beat in a theka: shown, counted, but not sounded. */
const REST = "–";

/* ---------- Hindustani ---------- */

/** Each Vibhag starts with a clap (Tali), or a wave on Khali (marked 0). */
const hindustani = (name: string, groups: number[], marks: string[], bols: string): Tala => ({
  name,
  groups,
  marks,
  bols: bols.split(" "),
  hands: groups.flatMap((g, i) => count(g, marks[i] === "0" ? "Wave" : "Clap", H_FINGERS)),
});

/** In order of length. Bols keep their accents, which pick the drum stroke (ṭa ≠ ta); they are shown plain. */
const HINDUSTANI: Tala[] = [
  hindustani("Dadra", [3, 3], ["X", "0"], "dhā dhī nā nā tī nā"),
  hindustani("Rupak", [3, 2, 2], ["0", "1", "2"], "tin tin na dhin na dhin na"),
  hindustani("Kaharva", [4, 4], ["X", "0"], "dhā ge na ti na ka dhi na"),
  hindustani("Jhaptaal", [2, 3, 2, 3], ["X", "2", "0", "3"], "dhī nā dhī dhī nā tī nā dhī dhī nā"),
  hindustani("Ektaal", [2, 2, 2, 2, 2, 2], ["X", "0", "2", "0", "3", "4"], "dhin dhin dhāge tirakiṭa tū nā kat tā dhāge tirakiṭa dhī nā"),
  hindustani("Chautaal", [2, 2, 2, 2, 2, 2], ["X", "0", "2", "0", "3", "4"], "dhā dhā dīṃ tā kiṭa dhā dīṃ tā tiṭa kata gadi gana"),
  // Deepchandi's ऽ beats are held, so they stay silent.
  hindustani("Deepchandi", [3, 4, 3, 4], ["X", "2", "0", "3"], `dhā dhin ${REST} dhā dhā tin ${REST} tā tin ${REST} dhā dhā dhin ${REST}`),
  hindustani("Dhamaar", [5, 2, 3, 4], ["X", "2", "0", "3"], `ka dhi ṭa dhi ṭa dhā ${REST} ga ti ṭa ti ṭa tā ${REST}`),
  hindustani("Pancham Sawari", [3, 4, 4, 4], ["X", "2", "0", "3"], "dhī nā dhīdhī kat dhīdhī nādhī dhīnā tīkaṛ tīnā tirakiṭa tūnā kattā dhīdhī nādhī dhīnā"),
  hindustani("Teentaal", [4, 4, 4, 4], ["X", "2", "0", "3"], "dhā dhin dhin dhā dhā dhin dhin dhā dhā tin tin tā tā dhin dhin dhā"),
  hindustani("Tilwada", [4, 4, 4, 4], ["X", "2", "0", "3"], "dhā tirakiṭa dhin dhin dhā dhā tin tin tā tirakiṭa dhin dhin dhā dhā dhin dhin"),
];

/**
 * Kathak tatkar: which foot strikes on each beat, for the Hindustani talas whose footwork has been
 * added so far. R and L are the right and left foot striking flat; r and l are a tap of that foot's
 * heel only; - is a pause, both feet still. Written with spaces between beats, a beat can hold
 * several strikes, spread evenly through it (Ektaal's dhage is RL, tirakita RLRL). Tatkar plays the
 * recorded theka for every tala that has one; talas without footwork yet keep showing the hands.
 */
export const TATKAR: Record<string, string> = {
  Dadra: "RLRRLR",
  Rupak: "RLRRLLR",
  Kaharva: "RLRLLRLR",
  // Beats 2 and 7 are pauses.
  Jhaptaal: "R-RLRL-LRL",
  // dhin dhin | dhage tirakita | tu na | kat ta | dhage tirakita | dhi na
  Ektaal: "R L RL RLRL R L R L RL RLRL R L",
  // dha dha | dhin ta | kita dha | dhin ta | tita kata | gadi gana
  Chautaal: "R L R L L R L R RL RL LR LR",
  "Pancham Sawari": "RLRRLRLRLRLLRLR",
  // Beats 3, 5, 7, 10, 12 and 14 are pauses.
  Dhamaar: "RL-R-L-LR-L-R-",
  Tilwada: "RLRLLRLRRLRLLRLR",
  Deepchandi: "RLRRLRLLRLLRLR",
  // Every fourth beat (4, 8, 12, 16) is a heel tap.
  Teentaal: "RLRlLRLrRLRlLRLr",
};

/* ---------- Carnatic ---------- */

/** Chapu talas are shown as one row: each beat is a clap (C) or a silent pause (P). */
const chapu = (name: string, sollu: string, pattern: string): Tala => ({
  name,
  groups: [pattern.length],
  bols: sollu.split(" "),
  hands: [...pattern].map((c) => (c === "C" ? "Clap" : "Pause")),
});

const CHAPU: Tala[] = [
  chapu("Tisra Chapu", "ta ki ṭa", "CCP"),
  chapu("Chaturasra Chapu", "ta ka dhi mi", "CPCP"),
  chapu("Khanda Chapu", "ta ka ta ki ṭa", "CPCCP"),
  chapu("Misra Chapu", "ta ki ṭa ta ka dhi mi", "CCPCPCP"),
  chapu("Sankirna Chapu", "ta ka dhi mi ta ka ta ki ṭa", "CPCPCPCCP"),
];

const JATIS = [
  { name: "Tisra", count: 3, sollu: "ta ki ṭa" },
  { name: "Chaturasra", count: 4, sollu: "ta ka dhi mi" },
  { name: "Khanda", count: 5, sollu: "ta ka ta ki ṭa" },
  { name: "Misra", count: 7, sollu: "ta ki ṭa ta ka dhi mi" },
  { name: "Sankirna", count: 9, sollu: "ta ka dhi mi ta ka ta ki ṭa" },
];

/**
 * I = Laghu, O = Druta, U = Anudruta. `names` are the 35 talas' own names, one for each jati in
 * JATIS order (Tisra, Chaturasra, Khanda, Misra, Sankirna): Chaturasra jati Triputa is Adi tala.
 */
const SULADI = [
  { name: "Dhruva", angas: "IOII", names: ["Mani", "Shrikara", "Pramana", "Purna", "Bhuvana"] },
  { name: "Mathya", angas: "IOI", names: ["Sara", "Sama", "Udaya", "Udirna", "Rava"] },
  { name: "Rupaka", angas: "OI", names: ["Chakra", "Patti", "Raja", "Kula", "Bindu"] },
  { name: "Jhampa", angas: "IUO", names: ["Kadamba", "Madhura", "Chana", "Sura", "Kara"] },
  { name: "Triputa", angas: "IOO", names: ["Shankha", "Adi", "Dushkara", "Lila", "Bhoga"] },
  { name: "Ata", angas: "IIOO", names: ["Gupta", "Lekha", "Vidala", "Loya", "Dhira"] },
  { name: "Eka", angas: "I", names: ["Sudha", "Mana", "Rata", "Raga", "Vasu"] },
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
  return {
    name: `${j.name} jati ${t.name} tala (${t.names[jatiIndex]} tala)`,
    groups: parts.map((p) => p.hands(j.count).length),
    hands: parts.flatMap((p) => p.hands(j.count)),
    bols: parts.flatMap((p) => p.sollu(j)),
    marks: parts.map((p) => p.name),
    symbols: symbolsOf(t.angas),
  };
}

/**
 * Gati: the Laghu of the chosen jati (Eka tala: a clap, then finger counts), with every beat
 * divided by the gati. Chaturasra jati, Tisra gati is four beats of ta ki ṭa.
 */
function gati(jatiIndex: number, gatiIndex: number): Tala {
  const eka = suladi(SULADI.findIndex((t) => t.name === "Eka"), jatiIndex);
  const g = JATIS[gatiIndex];
  return {
    ...eka,
    name: `${JATIS[jatiIndex].name} jati, ${g.name} gati`,
    bols: eka.bols.map(() => g.sollu.replace(/ /g, "")),
  };
}

/* ---------- Odissi ---------- */

/**
 * Odissi's traditional talas, from the Navaras notes: each bhaga starts with a clap, or a wave (0),
 * then finger counts from the little finger. The tabla plays each tala's dharana.
 */
const odissi = (name: string, groups: number[], marks: string[], dharana: string): Tala => ({
  name,
  groups,
  marks,
  bols: dharana.split(" "),
  // As in Carnatic, the counts start from the little finger: clap, little, ring, middle.
  hands: groups.flatMap((g, i) => count(g, marks[i] === "0" ? "Wave" : "Clap", FINGERS)),
});

const ODISSI: Tala[] = [
  odissi("Ekatali", [4], ["X"], "Ta Tathi Naka Thini"),
  odissi("Ardha Jhampa", [2, 3], ["X", "2"], "Dhati Naam Dhage Dhati Naam"),
  odissi("Khemta", [3, 3], ["X", "0"], "Dha Ti NDa Ta Ti NDa"),
  odissi("Rupak", [2, 4], ["X", "2"], "Dha Kadataka Dha Kadataka Dhin Ta"),
  odissi("Tripata", [3, 2, 2], ["X", "2", "3"], "Dhai Tathin Daka Tathin Daka Tathin Daka"),
  odissi("Jhampa", [2, 3, 2, 3], ["X", "2", "0", "3"], "Dhati Naam Dhaka Dhati Naam Tathi Naam Taka Dhati Naam"),
  // The notes give no hand marking for Addatali: each bhaga is taken to open with a clap.
  odissi("Addatali", [4, 3, 4, 3], ["X", "2", "3", "4"], "Dha Dha Dhi Na Dha Dhi Na Dha Kadataka Dhi Na Tā Dhi Na"),
  odissi("Adi", [4, 4, 4, 4], ["X", "2", "0", "3"], "Dhei Tathi Naka Thini Naka Thini Naka Thini Tei Tathi Naka Thini Naka Thini Naka Thini"),
];

/** The Sapta talas as the Odissi notes name them, in SULADI's order. */
const ODISSI_SAPTA = ["Dhruva", "Matya", "Rupaka", "Jhampa", "Triputa", "Ata", "Eka"];
const ODISSI_JATIS = ["Tishra", "Chatushra", "Khanda", "Mishra", "Sankeerna"];
const odissiSymbols = (angas: string) => [...angas].join(" ");

/** A Sapta tala in Odissi: built like the Carnatic Suladi tala, with no sollu. */
function odissiSapta(taIndex: number, jatiIndex: number): Tala {
  const t = suladi(taIndex, jatiIndex);
  return {
    ...t,
    name: `${ODISSI_JATIS[jatiIndex]} jati ${ODISSI_SAPTA[taIndex]} tala`,
    bols: t.bols.map(() => ""),
    symbols: odissiSymbols(SULADI[taIndex].angas),
  };
}

/* ---------- Simple ---------- */

/** Beats in a bar for the simple metronome; beat 1 is accented. Any count from 1 to 32; these are the usual ones. */
const MAX_BEATS = 32;
export const DEFAULT_BEATS = 4;
const COMMON_BEATS = [2, 3, 4, 5, 6, 7, 8, 12];
const clampBeats = (n: number) => Math.min(MAX_BEATS, Math.max(1, Math.round(n) || DEFAULT_BEATS));
const simple = (n: number): Tala => ({
  name: "Simple metronome",
  groups: [n],
  bols: Array.from({ length: n }, () => ""),
  hands: Array.from({ length: n }, (_, i) => (i === 0 && n > 1 ? "Accent" : "Beat")),
});

/** At most this many beats in a row of the cycle. */
const ROW_BEATS = 8;

/**
 * The cycle laid out in rows of at most ROW_BEATS beats, the sections shared evenly between as few
 * rows as that needs (Jhaptaal: 2 + 3 | 2 + 3; Ektaal: 2 + 2 + 2 | 2 + 2 + 2). A section longer than
 * a row is split evenly across rows (9 beats: 5 and 4), its mark shown only at its start.
 */
function cycleRows<S extends { beats: number[]; mark?: string }>(sections: S[]): { beats: number[]; mark: string }[][] {
  const pieces = sections.flatMap((sec) => {
    const size = Math.ceil(sec.beats.length / Math.ceil(sec.beats.length / ROW_BEATS));
    return Array.from({ length: Math.ceil(sec.beats.length / size) }, (_, k) => ({
      beats: sec.beats.slice(k * size, (k + 1) * size),
      mark: k === 0 ? (sec.mark ?? "") : "",
    }));
  });
  const total = pieces.reduce((n, p) => n + p.beats.length, 0);
  const target = total / Math.ceil(total / ROW_BEATS);
  const rows: { beats: number[]; mark: string }[][] = [];
  let row: { beats: number[]; mark: string }[] = [];
  let used = 0;
  for (const piece of pieces) {
    const n = piece.beats.length;
    // A piece joins the row if the row has room and stays nearer the even share with it than without.
    if (row.length && (used + n > ROW_BEATS || used + n / 2 > target)) {
      rows.push(row);
      row = [];
      used = 0;
    }
    row.push(piece);
    used += n;
  }
  if (row.length) rows.push(row);
  return rows;
}

/* ---------- Player ---------- */

type Voice = "drum" | "hands" | "tatkar" | "sollu";

/** The sound choices for each system, in order. */
const VOICES: Record<Drum, { value: Voice; label: string; hint: string }[]> = {
  tabla: [
    { value: "drum", label: "Tabla", hint: "The theka on the tabla" },
    { value: "tatkar", label: "Tatkar", hint: "Kathak footwork, with the tabla and the theka recited" },
  ],
  mridangam: [
    { value: "drum", label: "Mridangam", hint: "The sollu on the mridangam" },
    { value: "hands", label: "Hand claps", hint: "Clap, finger and wave sounds" },
    { value: "sollu", label: "Sollukattu", hint: "The sollu recited, with the mridangam" },
  ],
};
/**
 * Odissi's sound is called Mardala; until there are good Mardala recordings, its dharana is played
 * with the tabla strokes. No Tatkar.
 */
const ODISSI_VOICES: { value: Voice; label: string; hint: string }[] = [
  { value: "drum", label: "Mardala", hint: "The dharana on the Mardala" },
  { value: "hands", label: "Hand claps", hint: "Clap, finger and wave sounds" },
];

/**
 * Laya: how many bols fall in each beat. The hands keep the beat at the chosen tempo; at 2× the theka
 * fits two bols to a beat (dha dhin | dhin dha …) and is played twice through the cycle, at 4× four
 * bols to a beat and four times through, and at 0.5× each bol lasts two beats.
 */
const SPEEDS = [
  { value: 0.5, label: "0.5×", hint: "One bol every two beats" },
  { value: 1, label: "1×", hint: "One bol a beat" },
  { value: 2, label: "2×", hint: "Two bols a beat" },
  { value: 4, label: "4×", hint: "Four bols a beat" },
];

/** The fastest tempo, in beats a minute. */
const MAX_BPM = 240;
/** The fastest tempo 4× can be played at: beyond it, four bols a beat run together. */
const MAX_BPM_4X = 140;

/** The tempo Gati is held at. */
const GATI_BPM = 40;

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_S = 0.1;

/** Carnatic: Chapu, Suladi or Gati. Odissi: its traditional talas, or the Sapta talas (kept as "suladi"). */
type Family = "chapu" | "suladi" | "gati" | "traditional";

/** How a beat looks in the cycle: its hand action, or a rest. */
const kindOf = (tala: Tala, b: number) =>
  tala.bols[b] === REST ? "rest" : tala.hands[b] === "Clap" ? "clap" : tala.hands[b] === "Wave" ? "wave" : tala.hands[b] === "Pause" ? "pause" : "finger";

/** "4 vibhags · 3 talis · 1 khali" for a Hindustani tala. */
function vibhagSummary(tala: Tala) {
  const khali = (tala.marks ?? []).filter((m) => m === "0").length;
  const tali = tala.groups.length - khali;
  return [
    `${plural(tala.groups.length, "vibhag", "vibhags")} (${tala.groups.join(" + ")})`,
    plural(tali, "tali", "talis"),
    ...(khali ? [plural(khali, "khali", "khalis")] : []),
  ];
}

/**
 * The tala by hand: for each vibhag, a drawing of the clap (tali), wave (khali) or finger count on
 * every beat. The beat being played is lit.
 */
function HandChart({
  tala,
  carnatic,
  beat,
  selected,
  onSelect,
}: {
  tala: Tala;
  carnatic: boolean;
  beat: number;
  selected: number | null;
  onSelect: (b: number) => void;
}) {
  let at = 0;
  const symbols = tala.symbols?.split(" ") ?? [];
  const parts = tala.groups.map((size, i) => {
    const mark = tala.marks?.[i] ?? "";
    // Hindustani: each vibhag is a tali or khali (0). Carnatic: each anga by its sign and name; a Chapu is one row.
    const part = carnatic
      ? { start: at, size, mark: symbols[i] ?? "", name: mark || "Claps and pauses", khali: mark === "Druta" }
      : { start: at, size, mark, name: mark === "0" ? "Khali" : "Tali", khali: mark === "0" };
    at += size;
    return part;
  });
  return (
    <div className="metronome__hands" role="img" aria-label={`How to keep ${tala.name} by hand: ${tala.hands.join(", ")}`}>
      {parts.map((p) => (
        <div
          key={p.start}
          className="metronome__hands-part"
          data-kind={p.khali ? "wave" : "clap"}
          // Each vibhag gets room by its beats, so every hand is drawn the same size.
          style={{ "--cols": p.size <= 5 ? p.size : Math.ceil(p.size / 2), "--size": p.size } as CSSProperties}
        >
          <div className="metronome__hands-head">
            <span className="metronome__map-sign">{p.mark}</span>
            <span>{p.name}</span>
          </div>
          <div className="metronome__hands-beats">
            {Array.from({ length: p.size }, (_, i) => p.start + i).map((b) => (
              <button
                key={b}
                type="button"
                className="metronome__hand"
                data-active={b === beat || undefined}
                aria-pressed={selected === b}
                aria-label={`Beat ${b + 1}: ${tala.hands[b]}. Show it in 3D`}
                onClick={() => onSelect(b)}
              >
                <HandGesture action={tala.hands[b]} />
                <span className="metronome__hand-name">{tala.hands[b]}</span>
                <span className="metronome__hand-num">{b + 1}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * After a minute or more of practice, a card rises at the foot of the screen offering to note it in
 * Abhyas. It is drawn on the page body, so it stays in view wherever the metronome sits.
 */
function PracticePopup({ minutes, tala, bpm, onClose }: { minutes: number; tala: string; bpm: number; onClose: () => void }) {
  const titleId = useId();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const href = `${ABHYAS_PATH}?${new URLSearchParams({ new: "1", tala, bpm: String(bpm), minutes: String(minutes) })}`;
  return createPortal(
    <div className="practice-pop" role="dialog" aria-modal="false" aria-labelledby={titleId}>
      <button type="button" className="practice-pop__close" aria-label="Close" onClick={onClose}>
        ×
      </button>
      <span className="practice-pop__kicker">Abhyas · अभ्यास</span>
      <p id={titleId} className="practice-pop__title">
        You practised {minutes} {minutes === 1 ? "minute" : "minutes"}
      </p>
      <p className="practice-pop__text">
        {tala} at {bpm} beats a minute. Note it in your practice journal and keep your streak going.
      </p>
      <div className="practice-pop__actions">
        <a className="btn btn--maroon btn--sm" href={href}>
          Note it in Abhyas
        </a>
        <button type="button" className="btn btn--outline btn--sm" onClick={onClose}>
          Not now
        </button>
      </div>
    </div>,
    document.body,
  );
}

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
 * A tala metronome for lessons: choose a tala, and the beat cells light up in time with the clicks.
 * With `system` set (e.g. inside a Hindustani tab) it offers only that system's talas.
 */
export default function Metronome({ system: fixedSystem, beats }: { system?: MusicSystem; beats?: number }) {
  const [chosenSystem, setSystem] = useState<MusicSystem | null>(null);
  const system = fixedSystem ?? chosenSystem;
  const [hIndex, setHIndex] = useState<number | null>(() => HINDUSTANI.findIndex((t) => t.name === "Teentaal"));
  // Carnatic starts on Suladi Sapta tala, Chaturasra jati, Triputa: Adi tala.
  // Odissi starts on its traditional talas.
  const [family, setFamily] = useState<Family | null>(fixedSystem === "odissi" ? "traditional" : "suladi");
  const [odissiIndex, setOdissiIndex] = useState<number | null>(() => ODISSI.findIndex((t) => t.name === "Ekatali"));
  const [chapuIndex, setChapuIndex] = useState<number | null>(null);
  const [jatiIndex, setJatiIndex] = useState<number | null>(() => JATIS.findIndex((j) => j.name === "Chaturasra"));
  const [suladiIndex, setSuladiIndex] = useState<number | null>(() => SULADI.findIndex((t) => t.name === "Triputa"));
  const [gatiIndex, setGatiIndex] = useState<number | null>(() => JATIS.findIndex((j) => j.name === "Tisra"));
  const [simpleBeats, setSimpleBeats] = useState(() => clampBeats(beats ?? DEFAULT_BEATS));

  const [chosenBpm, setBpm] = useState(60);
  const [chosenSpeed, setSpeed] = useState(1);
  /** Gati is practised at a steady 40 beats a minute, so each beat has room for its whole sollu. */
  const fixedTempo = system === "carnatic" && family === "gati";
  const bpm = fixedTempo ? GATI_BPM : chosenBpm;
  /** Chapu talas are kept at one bol a beat for now, so their speed choice is hidden. */
  const noSpeed = system === "carnatic" && family === "chapu";
  const speed = fixedTempo || noSpeed ? 1 : chosenSpeed;
  /** What to hear: the theka or sollu on its drum, or the hand actions (clap, finger, wave). */
  const [voice, setVoice] = useState<Voice>("drum");
  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState(-1);
  /** The bol sounding now, which at 2× or 4× runs ahead of the beat, and its place in the written theka. */
  const [bolNow, setBolNow] = useState(-1);
  const [bolPos, setBolPos] = useState(-1);
  const [cycle, setCycle] = useState(0);

  /** Whether Tatkar is chosen and this tala has a recorded theka to play under it. */
  const tatkarOn = (tala: Tala | null) => system === "hindustani" && voice === "tatkar" && Boolean(tala && THEKAS[tala.name]);

  const tala: Tala | null =
    system === "simple"
      ? simple(simpleBeats)
      : system === "hindustani" && hIndex !== null
      ? HINDUSTANI[hIndex]
      : system === "carnatic" && family === "chapu" && chapuIndex !== null
        ? CHAPU[chapuIndex]
        : system === "carnatic" && family === "suladi" && jatiIndex !== null && suladiIndex !== null
          ? suladi(suladiIndex, jatiIndex)
          : system === "carnatic" && family === "gati" && jatiIndex !== null && gatiIndex !== null
            ? gati(jatiIndex, gatiIndex)
          : system === "odissi" && family === "traditional" && odissiIndex !== null
            ? ODISSI[odissiIndex]
            : system === "odissi" && family === "suladi" && jatiIndex !== null && suladiIndex !== null
              ? odissiSapta(suladiIndex, jatiIndex)
              : null;
  /** Odissi's Sapta talas have no sollu, so they are kept with hand claps only, for now. */
  const saptaOdissi = system === "odissi" && family === "suladi";
  /** Odissi's choices show only while Odissi is ready. */
  const odissiShown = system === "odissi" && READY.includes("odissi");
  /** Odissi's traditional talas are kept by tali and khali, its Sapta talas by angas, as in Carnatic. */
  const handSystem = system === "carnatic" || saptaOdissi ? "carnatic" : "hindustani";
  const talaKey = tala ? `${tala.name}|${tala.hands.length}` : "";
  /** The beat the 3D hands show while the metronome is stopped. */
  const [handBeat, setHandBeat] = useState(0);
  const [handKey, setHandKey] = useState(talaKey);
  if (handKey !== talaKey) {
    setHandKey(talaKey);
    setHandBeat(0);
  }

  // The scheduler reads these on every tick, so changes apply from the next beat without a restart.
  const drum: Drum | null = system === "hindustani" ? "tabla" : system === "carnatic" ? "mridangam" : system === "odissi" ? "tabla" : null;
  // Hand claps are offered for Carnatic only: coming to Hindustani with them chosen, play the tabla.
  if (system === "hindustani" && voice === "hands") setVoice("drum");
  // Sollukattu is Carnatic only.
  if (system !== "carnatic" && voice === "sollu") setVoice("drum");
  const plainClick = system === "simple";
  /** The Carnatic tala's sollukattu, recited (Chapu, Suladi and Gati). */
  const sollu: Recital[] | null =
    system !== "carnatic"
      ? null
      : family === "chapu" && chapuIndex !== null
        ? solluRecital(["Laghu"], JATIS[chapuIndex].name)
        : family === "suladi" && jatiIndex !== null && suladiIndex !== null
          ? solluRecital([...SULADI[suladiIndex].angas].map((a) => ANGA[a as keyof typeof ANGA].name as Anga), JATIS[jatiIndex].name)
          : family === "gati" && gatiIndex !== null
            ? solluRecital(["Laghu"], JATIS[gatiIndex].name)
            : null;
  /** In Gati the whole sollu is recited inside every beat, one syllable to each part of the beat. */
  const gatiParts = system === "carnatic" && family === "gati" && gatiIndex !== null ? JATIS[gatiIndex].count : 0;
  const solluOn = system === "carnatic" && voice === "sollu" && sollu !== null;
  const live = useRef({ tala, bpm, speed, voice, drum, plainClick, system, sollu, gatiParts });
  live.current = { tala, bpm, speed, voice, drum, plainClick, system, sollu, gatiParts };

  const root = useRef<HTMLDivElement>(null);
  const audio = useRef<AudioContext | null>(null);
  /** The recorded theka under Tatkar. */
  const theka = useRef<ThekaPlayer | null>(null);
  const timer = useRef<number>(0);
  const frame = useRef<number>(0);
  // `n` counts beats from Sam, across cycles, so the bols can run at their own laya over the beats.
  const next = useRef({ time: 0, beat: 0, cycle: 1, n: 0 });
  const queue = useRef<({ time: number; beat: number; cycle: number } | { time: number; bol: number; pos: number })[]>([]);

  /** How long the metronome has played, so the time can be logged in Abhyas. */
  const playedFrom = useRef(0);
  const [practisedMs, setPractisedMs] = useState(0);
  /** The Abhyas popup: offered each time the metronome stops, once a minute has been practised. */
  const [logOpen, setLogOpen] = useState(false);
  const closeLog = () => setLogOpen(false);

  const stop = () => {
    theka.current?.stop();
    const played = playedFrom.current ? Date.now() - playedFrom.current : 0;
    playedFrom.current = 0;
    if (played > 0) {
      setPractisedMs((ms) => Math.min(ms + played, 600 * 60_000));
      setLogOpen(true);
    }
    window.clearInterval(timer.current);
    cancelAnimationFrame(frame.current);
    queue.current = [];
    setPlaying(false);
    setBeat(-1);
    setBolNow(-1);
    setBolPos(-1);
  };

  /** A short burst of white noise, shaped by a filter: the body of the clap and wave sounds. */
  const noise = (ctx: AudioContext, time: number, { type, freq, q, peak, attack, decay }: { type: BiquadFilterType; freq: number; q: number; peak: number; attack: number; decay: number }) => {
    const length = Math.ceil(ctx.sampleRate * (attack + decay + 0.02));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + attack + decay);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(time);
    src.stop(time + attack + decay + 0.02);
  };

  /** A short tone; with `to`, the pitch slides down towards it, which gives a soft, thud-like body. */
  const tone = (ctx: AudioContext, time: number, freq: number, peak: number, decay: number, type: OscillatorType = "sine", to?: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, time + decay * 0.6);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + decay + 0.02);
  };

  /** Gentle sounds, easy on the ear: a soft palm thud for a clap, a quiet low click for a wave, a light tick for a finger. Pauses are silent. */
  const sound = (ctx: AudioContext, time: number, hand: string, sam: boolean) => {
    if (hand === "Clap") {
      // Sam is the same thud, a little fuller and longer.
      tone(ctx, time, sam ? 200 : 180, sam ? 0.8 : 0.6, sam ? 0.2 : 0.16, "sine", 110);
      noise(ctx, time, { type: "lowpass", freq: 380, q: 0.7, peak: 0.12, attack: 0.002, decay: 0.06 });
    } else if (hand === "Wave") {
      tone(ctx, time, 1100, sam ? 0.16 : 0.12, 0.04, "triangle");
    } else if (hand !== "Pause") {
      tone(ctx, time, 2200, 0.16, 0.035, "triangle");
    }
  };

  /** A normal metronome click: a short, bright tick, higher on the accented first beat. */
  const click = (ctx: AudioContext, time: number, accent: boolean) => {
    tone(ctx, time, accent ? 1760 : 1320, accent ? 0.5 : 0.35, 0.05, "sine");
    noise(ctx, time, { type: "highpass", freq: 3000, q: 0.7, peak: accent ? 0.12 : 0.08, attack: 0.001, decay: 0.015 });
  };

  const start = async () => {
    const ctx = (audio.current ??= new AudioContext());
    await ctx.resume();
    // Recorded strokes load once; any that are missing keep the made-up sound.
    if (live.current.drum) await loadDrum(ctx, live.current.drum);
    // Tatkar adds the recited theka over the tabla. This tala's is awaited; the rest load behind it,
    // and until a tala's has arrived only the tabla plays.
    const hindustani = live.current.system === "hindustani";
    if (hindustani && live.current.voice === "tatkar" && live.current.tala) await loadTheka(ctx, live.current.tala.name);
    if (hindustani) for (const name of Object.keys(THEKAS)) void loadTheka(ctx, name);
    // Sollukattu: the five recited jatis, which every Chapu and Suladi sollu is made from.
    if (live.current.system === "carnatic") {
      if (live.current.voice === "sollu") await loadSollu(ctx);
      else void loadSollu(ctx);
    }
    theka.current?.stop();
    theka.current = new ThekaPlayer(ctx);
    next.current = { time: ctx.currentTime + 0.05, beat: 0, cycle: 1, n: 0 };
    queue.current = [];

    const schedule = () => {
      const { tala, bpm, speed, voice, drum, plainClick, system, sollu, gatiParts } = live.current;
      if (!tala) return;
      const total = tala.hands.length;
      while (next.current.time < ctx.currentTime + SCHEDULE_AHEAD_S) {
        const b = next.current.beat % total;
        const beatS = 60 / bpm;
        const start = next.current.time;
        const n = next.current.n;
        // Tatkar: the recited theka (the voice recording) plays alongside the tabla, not instead of it;
        // Sollukattu likewise recites the sollu over the mridangam.
        const recital = plainClick
          ? null
          : system === "hindustani" && voice === "tatkar"
            ? thekaRecitals(tala.name)
            : system === "carnatic" && voice === "sollu"
              ? sollu
              : null;
        const bolVoice = !plainClick && (voice === "drum" || voice === "tatkar" || voice === "sollu") && drum;
        if (!recital) theka.current?.stop();
        // Gati: every beat holds the whole sollu, each syllable on its own part of the beat, quickened to fit.
        if (recital && gatiParts) for (let k = 0; k < gatiParts; k++) theka.current?.beat(recital, k, start + (k * beatS) / gatiParts, beatS / gatiParts, true);
        // The bols at their laya: bol p falls p / speed beats after Sam, each lasting 1 / speed of a beat.
        const slotS = beatS / speed;
        for (let p = Math.ceil(n * speed - 1e-9); p < (n + 1) * speed - 1e-9; p++) {
          const at = start + (p / speed - n) * beatS;
          const i = p % total;
          if (recital && !gatiParts) theka.current?.beat(recital, i, at, slotS);
          if (plainClick) click(ctx, at, i === 0 && total > 1);
          else if (bolVoice && tala.bols[i] !== REST && tala.bols[i]) playBol(ctx, drum, tala.bols[i], at, slotS, i === 0);
          queue.current.push({ time: at, bol: i, pos: p % (speed < 1 ? total : total * speed) });
        }
        // Hand claps keep the beat itself.
        if (!plainClick && !bolVoice && tala.bols[b] !== REST) sound(ctx, start, tala.hands[b], b === 0);
        queue.current.push({ time: start, beat: b, cycle: next.current.cycle });
        queue.current.sort((x, y) => x.time - y.time);
        next.current.time += beatS;
        next.current.n = n + 1;
        next.current.beat = b + 1;
        if (b + 1 === total) next.current.cycle += 1;
      }
    };

    const draw = () => {
      while (queue.current.length && queue.current[0].time <= ctx.currentTime) {
        const q = queue.current.shift()!;
        if ("bol" in q) {
          setBolNow(q.bol);
          setBolPos(q.pos);
        }
        else {
          setBeat(q.beat);
          setCycle(q.cycle);
        }
      }
      frame.current = requestAnimationFrame(draw);
    };

    schedule();
    timer.current = window.setInterval(schedule, LOOKAHEAD_MS);
    frame.current = requestAnimationFrame(draw);
    playedFrom.current = Date.now();
    setPlaying(true);
  };

  // A new tala restarts the count from Sam; with no tala chosen, the player stops.
  useEffect(() => {
    next.current.beat = 0;
    next.current.n = 0;
    next.current.cycle = 1;
    queue.current = [];
    setBeat(-1);
    setBolNow(-1);
    setBolPos(-1);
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

  /** Under Tatkar, on a tala whose footwork has been added: the step for each beat. */
  const footwork = system === "hindustani" && tala && tatkarOn(tala) && TATKAR[tala.name] ? stepsOf(TATKAR[tala.name]) : null;

  let offset = 0;
  const sections = (tala?.groups ?? []).map((size, g) => {
    const beats = Array.from({ length: size }, (_, i) => offset + i);
    offset += size;
    return { beats, mark: tala?.marks?.[g] };
  });
  const hasBols = Boolean(tala?.bols.some(Boolean));

  return (
    <div ref={root} className="metronome" role="group" aria-label="Tala metronome">
      <div className="metronome__steps">
        {!fixedSystem && (
          <Choice<MusicSystem> label="Tala system" value={system} onChange={setSystem} options={MUSIC_SYSTEMS.filter((m) => READY.includes(m.value)).map((m) => ({ ...m }))} />
        )}

        {system === "simple" && (
          <div className="metronome__step">
            <span className="metronome__step-label">Number of beats</span>
            <div className="metronome__beats-pick">
              <div className="metronome__stepper" role="group" aria-label="Number of beats">
                <button type="button" aria-label="One beat fewer" disabled={simpleBeats <= 1} onClick={() => setSimpleBeats((n) => clampBeats(n - 1))}>
                  −
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_BEATS}
                  value={simpleBeats}
                  aria-label="Number of beats"
                  onChange={(e) => e.target.value !== "" && setSimpleBeats(clampBeats(Number(e.target.value)))}
                />
                <button type="button" aria-label="One beat more" disabled={simpleBeats >= MAX_BEATS} onClick={() => setSimpleBeats((n) => clampBeats(n + 1))}>
                  +
                </button>
              </div>
              <div className="metronome__options" role="group" aria-label="Usual beats">
                {COMMON_BEATS.map((n) => (
                  <button key={n} type="button" aria-pressed={simpleBeats === n} onClick={() => setSimpleBeats(n)}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {system === "hindustani" && (
          <label className="metronome__step metronome__pick">
            <span className="metronome__step-label">Tala</span>
            <select value={hIndex ?? ""} onChange={(e) => setHIndex(Number(e.target.value))}>
              {HINDUSTANI.map((t, i) => (
                <option key={t.name} value={i}>
                  {t.name} · {t.hands.length} beats
                </option>
              ))}
            </select>
          </label>
        )}

        {system === "carnatic" && (
          <Choice<Family>
            label="Tala family"
            value={family}
            onChange={setFamily}
            options={[
              { value: "chapu", label: "Chapu tala" },
              { value: "suladi", label: "Suladi Sapta tala" },
              { value: "gati", label: "Gati" },
            ]}
          />
        )}

        {system === "carnatic" && family === "chapu" && (
          <Choice label="Chapu" value={chapuIndex} onChange={setChapuIndex} options={CHAPU.map((t, i) => ({ value: i, label: t.name }))} />
        )}

        {system === "carnatic" && family === "suladi" && (
          <>
            <Choice label="Jati" value={jatiIndex} onChange={setJatiIndex} options={JATIS.map((j, i) => ({ value: i, label: j.name, sub: `Laghu of ${j.count}` }))} />
            {/* Each tala also shows its own name in the chosen jati, e.g. Triputa in Chaturasra is Adi. */}
            <Choice
              label="Tala"
              value={suladiIndex}
              onChange={setSuladiIndex}
              options={SULADI.map((t, i) => ({ value: i, label: t.name, sub: jatiIndex === null ? symbolsOf(t.angas) : `${symbolsOf(t.angas)} · ${t.names[jatiIndex]}` }))}
            />
          </>
        )}

        {system === "carnatic" && family === "gati" && (
          <>
            <Choice label="Jati" value={jatiIndex} onChange={setJatiIndex} options={JATIS.map((j, i) => ({ value: i, label: j.name, sub: `${j.count} beats` }))} />
            <Choice label="Gati" value={gatiIndex} onChange={setGatiIndex} options={JATIS.map((j, i) => ({ value: i, label: j.name, sub: `${j.count} in each beat` }))} />
          </>
        )}

        {odissiShown && (
          <Choice<Family>
            label="Tala family"
            value={family === "chapu" || family === "gati" ? null : family}
            onChange={setFamily}
            options={[
              { value: "traditional", label: "Traditional tala" },
              { value: "suladi", label: "Sapta tala" },
            ]}
          />
        )}

        {odissiShown && family === "traditional" && (
          <label className="metronome__step metronome__pick">
            <span className="metronome__step-label">Tala</span>
            <select value={odissiIndex ?? ""} onChange={(e) => setOdissiIndex(Number(e.target.value))}>
              {ODISSI.map((t, i) => (
                <option key={t.name} value={i}>
                  {t.name} · {t.hands.length} matras
                </option>
              ))}
            </select>
          </label>
        )}

        {odissiShown && family === "suladi" && (
          <>
            <Choice label="Jati" value={jatiIndex} onChange={setJatiIndex} options={ODISSI_JATIS.map((j, i) => ({ value: i, label: j, sub: `Laghu of ${JATIS[i].count}` }))} />
            <Choice label="Tala" value={suladiIndex} onChange={setSuladiIndex} options={SULADI.map((t, i) => ({ value: i, label: ODISSI_SAPTA[i], sub: odissiSymbols(t.angas) }))} />
          </>
        )}
      </div>

      {system && !READY.includes(system) ? (
        <p className="metronome__status" data-soon>
          {MUSIC_SYSTEMS.find((m) => m.value === system)?.label} talas are coming soon.
        </p>
      ) : !tala ? (
        <p className="metronome__status">
          {(system === "carnatic" || system === "odissi") && family === "suladi"
            ? "Choose a Jati and a Tala to start."
            : system === "carnatic" && family === "gati"
              ? "Choose a Jati and a Gati to start."
              : "Choose a tala above to start the metronome."}
        </p>
      ) : (
        <>
          <p className="metronome__title">
            <strong>{tala.name}</strong>
            {tala.symbols && <span> · {tala.symbols}</span>}
            <span> · {tala.hands.length} beats</span>
            {system === "hindustani" && vibhagSummary(tala).map((t) => <span key={t}> · {t}</span>)}
          </p>

          {hasBols && (
            <div className="metronome__bols">
              <span className="metronome__step-label">{system === "hindustani" ? "Theka" : system === "odissi" ? "Dharana" : "Sollu"}</span>
              <p>
                {/* Written at the chosen speed: at 2× or 4× each beat holds two or four bols, so the cycle holds the
                    theka two or four times; at 0.5× each bol is held for a second beat (ऽ), over two cycles. */}
                {(speed < 1 ? [...sections, ...sections.map((sec) => ({ ...sec, beats: sec.beats.map((b) => b + tala.hands.length) }))] : sections).map(
                  (sec, g, all) => (
                    <Fragment key={g}>
                      {/* A vibhag never breaks across lines, unless it is long; its bar stays at its end. */}
                      <span className="metronome__vibhag" data-wrap={(system === "carnatic" && family === "gati") || speed > 1 || undefined}>
                        {sec.beats.map((b, i) => {
                          const slots = speed < 1 ? (b % 2 ? [] : [b / 2]) : Array.from({ length: speed }, (_, k) => b * speed + k);
                          return (
                            <Fragment key={b}>
                              {i > 0 && " "}
                              <span className="metronome__group" data-many={slots.length > 1 || undefined}>
                                {slots.length === 0 && <span className="metronome__bol metronome__held">{system === "carnatic" ? "," : "ऽ"}</span>}
                                {slots.map((pos) => (
                                  // The bols of one beat are written together as one word: dhadhin.
                                  <span key={pos} className="metronome__bol" data-active={pos === bolPos || undefined}>
                                    {plainText(tala.bols[pos % tala.bols.length])}
                                  </span>
                                ))}
                              </span>
                            </Fragment>
                          );
                        })}
                        {g < all.length - 1 && (system === "hindustani" || system === "odissi") && <span className="metronome__bar"> |</span>}
                      </span>{" "}
                    </Fragment>
                  ),
                )}
              </p>
            </div>
          )}

          {/* Tatkar on a tala with its footwork added: the feet, and the footwork chart. */}
          {footwork && (
            <>
              <FeetStage
                steps={footwork}
                groups={tala.groups}
                marks={tala.marks ?? []}
                // The feet dance the bols, so at 2× or 4× they step two or four times in each beat.
                beat={bolNow}
                playing={playing}
                beatSeconds={60 / (bpm * speed)}
                selected={Math.min(handBeat, tala.hands.length - 1)}
                onSelect={setHandBeat}
              />
              <details className="metronome__chart">
                <summary>
                  <span className="metronome__chart-show">Show footwork chart ({tala.hands.length} beats)</span>
                  <span className="metronome__chart-hide">Hide footwork chart</span>
                </summary>
                <FootChart
                  steps={footwork}
                  groups={tala.groups}
                  marks={tala.marks ?? []}
                  bols={tala.bols}
                  beat={bolNow}
                  selected={playing ? null : handBeat}
                  onSelect={setHandBeat}
                />
              </details>
            </>
          )}

          {(system === "hindustani" || system === "carnatic" || system === "odissi") && !footwork && (
            <>
              <HandStage
                system={handSystem}
                sectionName={system === "odissi" ? "Bhaga" : "Vibhag"}
                hands={tala.hands}
                groups={tala.groups}
                marks={tala.marks ?? []}
                beat={beat}
                playing={playing}
                beatSeconds={60 / bpm}
                selected={Math.min(handBeat, tala.hands.length - 1)}
                onSelect={setHandBeat}
              />
              {/* The beat-by-beat chart stays folded away until someone asks for it. */}
              <details className="metronome__chart">
                <summary>
                  <span className="metronome__chart-show">Show hand chart ({tala.hands.length} beats)</span>
                  <span className="metronome__chart-hide">Hide hand chart</span>
                </summary>
                <HandChart tala={tala} carnatic={handSystem === "carnatic"} beat={beat} selected={playing ? null : handBeat} onSelect={setHandBeat} />
              </details>
            </>
          )}

          <div className="metronome__controls">
            <button type="button" className="metronome__play" onClick={() => (playing ? stop() : void start())} aria-pressed={playing}>
              {playing ? "■ Stop" : "▶ Play"}
            </button>
            <label className="metronome__field metronome__tempo">
              <span>
                Tempo <strong>{bpm}</strong> beats/min
              </span>
              <input type="range" min={30} max={speed === 4 ? MAX_BPM_4X : MAX_BPM} step={1} value={bpm} disabled={fixedTempo} onChange={(e) => setBpm(Number(e.target.value))} />
            </label>
            {!noSpeed && (
            <label className="metronome__field metronome__speed">
              <span>Speed</span>
              <select value={speed} disabled={fixedTempo} onChange={(e) => setSpeed(Number(e.target.value))}>
                {SPEEDS.map((s) => (
                  <option key={s.value} value={s.value} disabled={s.value === 4 && bpm > MAX_BPM_4X}>
                    {s.label} · {s.hint}
                    {s.value === 4 && bpm > MAX_BPM_4X ? ` (up to ${MAX_BPM_4X} beats/min)` : ""}
                  </option>
                ))}
              </select>
            </label>
            )}
          </div>

          {fixedTempo && <p className="metronome__status">Gati is practised at a steady {GATI_BPM} beats a minute, so every beat has room for its whole sollu.</p>}

          {drum && (
            <div className="metronome__voice" role="group" aria-label="Sound">
              <span>Sound</span>
              {(system === "odissi" ? (saptaOdissi ? ODISSI_VOICES.filter((v) => v.value === "hands") : ODISSI_VOICES) : VOICES[drum]).map((v) => {
                const soon = (v.value === "tatkar" && !THEKAS[tala.name]) || (v.value === "sollu" && !sollu);
                return (
                  <button
                    key={v.value}
                    type="button"
                    aria-pressed={(saptaOdissi ? "hands" : (voice === "tatkar" && !tatkarOn(tala)) || (voice === "sollu" && !solluOn) ? "drum" : voice) === v.value}
                    disabled={soon}
                    onClick={() => {
                      // Tatkar starts at the tempo the theka was recorded at, where it sounds most natural.
                      const natural = v.value === "tatkar" && voice !== "tatkar" ? thekaBpm(tala.name) : null;
                      if (natural) setBpm(Math.min(speed === 4 ? MAX_BPM_4X : MAX_BPM, Math.max(30, Math.round(natural / speed))));
                      setVoice(v.value);
                    }}
                    title={soon ? `${v.label} for ${v.value === "sollu" ? "Gati" : tala.name} is coming soon` : v.hint}
                  >
                    {v.label}
                  </button>
                );
              })}
              {tatkarOn(tala) && !thekaVoiceAt(tala.name, 60 / (bpm * speed)) && <span className="metronome__voice-note">Too fast to recite: only the tabla plays.</span>}
              {solluOn && !gatiParts && !voiceAt(sollu, 60 / (bpm * speed)) && <span className="metronome__voice-note">Too fast to recite: only the mridangam plays.</span>}
            </div>
          )}

          <div className="metronome__cycle" aria-hidden="true">
            {cycleRows(sections).map((row, r) => (
              <div key={r} className="metronome__row">
                {row.map((sec) => (
                  <div
                    key={sec.beats[0]}
                    className="metronome__section"
                    // On a phone each section's beats fill a grid: up to 6 in a row, longer ones in two rows.
                    style={{ "--cols": sec.beats.length <= 6 ? sec.beats.length : Math.ceil(sec.beats.length / 2) } as CSSProperties}
                  >
                    <div className="metronome__beats">
                      {sec.beats.map((b) => (
                        <div key={b} className="metronome__beat" data-kind={kindOf(tala, b)} data-active={b === beat || undefined} data-sam={b === 0 || undefined}>
                          <span className="metronome__num">{b + 1}</span>
                          <span className="metronome__label">{footwork ? beatLabel(footwork[b]) : tala.hands[b]}</span>
                        </div>
                      ))}
                    </div>
                    {/* The section's mark (X, 2, 0, 3) sits under its first beat. */}
                    <span className="metronome__mark">{sec.mark}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <p className="metronome__status" aria-live="polite">
            {`${playing ? `Cycle ${cycle} · ` : ""}${bpm} beats a minute${noSpeed ? "" : ` at ${SPEEDS.find((s) => s.value === speed)?.label}: ${SPEEDS.find((s) => s.value === speed)?.hint.toLowerCase()}`}.${playing ? "" : " Press Play to start."}`}
          </p>
          {logOpen && !playing && practisedMs >= 60_000 && (
            <PracticePopup minutes={Math.round(practisedMs / 60_000)} tala={tala.name} bpm={bpm} onClose={closeLog} />
          )}
        </>
      )}
    </div>
  );
}
