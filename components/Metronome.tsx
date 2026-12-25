"use client";

import { Fragment, useContext, useEffect, useRef, useState, type CSSProperties } from "react";

import { MUSIC_SYSTEMS, type MusicSystem } from "@/lib/content/music-systems";
import { plainText } from "@/lib/content/plain";
import { ABHYAS_PATH } from "@/lib/learner/journal";
import { loadDrum, playBol, stopDrum, type Drum } from "./drums";
import { THEKAS, ThekaPlayer, loadSollu, loadTheka, solluRecital, thekaBpm, thekaRecitals, type Anga, type Recital } from "./theka";
import HandGesture from "./HandGesture";
import FeetStage, { FootChart, beatLabel, stepsOf } from "./FeetStage";
import HandStage from "./HandStage";
import TalaSoon from "./TalaSoon";
import { TabsLock } from "./Tabs";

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

/** Carnatic: each anga has a line to itself, its beats never broken. `most` is the longest anga, so every line's beats are one width. */
const angaLines = (tala: Tala) => {
  const most = Math.max(...tala.groups);
  return {
    // How the lines are drawn (globals.css, [data-lines]): with the anga's name beside them, or, for a Chapu, without.
    "data-lines": tala.marks ? "named" : "plain",
    "data-long": most > 7 ? "9" : most > 5 ? "7" : undefined,
    style: { "--most": most } as CSSProperties,
  };
};

/* ---------- Player ---------- */

type Voice = "drum" | "hands" | "tatkar" | "padhant" | "sollu";
/** Tatkar and Padhant recite the theka over the tabla: Tatkar shows the feet, Padhant the hands. */
const recitesTheka = (voice: Voice) => voice === "tatkar" || voice === "padhant";

/** The sound choices for each system, in order. */
const VOICES: Record<Drum, { value: Voice; label: string; hint: string }[]> = {
  tabla: [
    { value: "drum", label: "Tabla", hint: "The theka on the tabla" },
    { value: "tatkar", label: "Tatkar", hint: "Kathak footwork, with the tabla and the theka recited" },
    { value: "padhant", label: "Padhant", hint: "The theka recited while the hands keep the tala, with the tabla" },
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
 * bols to a beat and four times through, and so on up to 8×. At 0.5× each bol lasts two beats, and at
 * 1.5× three bols fall across every two beats, so both take two cycles to come back to Sam.
 */
const SPEEDS = [
  { value: 0.5, label: "Adhigun", hint: "One bol every two beats" },
  { value: 1, label: "Ekgun", hint: "One bol a beat" },
  { value: 1.5, label: "Dedhgun", hint: "Three bols every two beats" },
  { value: 2, label: "Dugun", hint: "Two bols a beat" },
  { value: 3, label: "Tigun", hint: "Three bols a beat" },
  { value: 4, label: "Chaugun", hint: "Four bols a beat" },
  { value: 5, label: "Panchgun", hint: "Five bols a beat" },
  { value: 6, label: "Chhegun", hint: "Six bols a beat" },
  { value: 7, label: "Satgun", hint: "Seven bols a beat" },
  { value: 8, label: "Athgun", hint: "Eight bols a beat" },
];
/** Carnatic's three: one, two or four sollus to a beat. */
const KALAS = [
  { value: 1, label: "Ekakala", hint: "One sollu a beat" },
  { value: 2, label: "Dvikala", hint: "Two sollus a beat" },
  { value: 4, label: "Chaturkala", hint: "Four sollus a beat" },
];
/**
 * A Chapu's claps go twice as fast against its sollu: at Dvikala the sollu is recited once in an
 * avartanam, a syllable to each clap or pause; at Ekakala it takes two avartanams, and at Chaturkala
 * it is recited twice in one. So the bols run at half the kala.
 */
const CHAPU_KALAS = [
  { value: 1, label: "Ekakala", hint: "The sollu once in two avartanams" },
  { value: 2, label: "Dvikala", hint: "The sollu once in an avartanam" },
  { value: 4, label: "Chaturkala", hint: "The sollu twice in an avartanam" },
];
/** Every kala in turn at one tempo, an avartanam of each (a Chapu's Ekakala takes two), then round again. */
const ALL_KALAS = { value: 0, label: "All three", hint: "Ekakala, then Dvikala, then Chaturkala" };
/** The fastest tempo for all three, in beats a minute: at Chaturkala it is four times as many sollus. */
const ALL_KALAS_MAX_BPM = 120;
/** The same in Hindustani: Ekgun, Dugun and Chaugun, a cycle of each at one tempo. The other laykaris are left out. */
const GUNS = SPEEDS.filter((s) => [1, 2, 4].includes(s.value));
const ALL_GUNS = { value: 0, label: "All three", hint: "Ekgun, then Dugun, then Chaugun" };
/** Its slowest tempo: slower than Ekgun's own, as the talas recited slowest stop at 30. */
const ALL_GUNS_MIN_BPM = 15;

/** Whether a tala has bols (or a sollu) at all. */
const hasBolsIn = (tala: Tala) => tala.bols.some(Boolean);

/** How many cycles the theka is written over at a speed: two when its bols don't fill each beat evenly. */
const cyclesWritten = (speed: number) => (Number.isInteger(speed) ? 1 : 2);

/**
 * The parts of beat `b` as written at a speed, each the place of a bol in the written theka, or null
 * where the bol before it is held. At 1.5× every beat has three parts and every bol lasts two of them:
 * dha ऽ dhin | ऽ dhin ऽ.
 */
function partsOf(b: number, speed: number): (number | null)[] {
  if (speed === 0.5) return [b % 2 ? null : b / 2];
  if (speed === 1.5) {
    const first = Math.floor(b / 2) * 3;
    return b % 2 ? [null, first + 2, null] : [first, null, first + 1];
  }
  return Array.from({ length: speed }, (_, k) => b * speed + k);
}

/** The slowest and fastest layas, in bols a minute: the tempo at Ekgun. */
const MIN_LAYA = 30;
const MAX_LAYA = 240;
/** Talas whose recited theka stops being clear sooner, and the fastest laya each is recited at; the tabla alone plays them all to MAX_LAYA. */
const TALA_MAX_LAYA: Record<string, number> = { "Pancham Sawari": 120, Tilwada: 120, Ektaal: 180 };
const maxLaya = (tala: Tala | null, voice: Voice) => (recitesTheka(voice) && TALA_MAX_LAYA[tala?.name ?? ""]) || MAX_LAYA;
/** What the tempo is divided by at a laykari, so the bols keep their pace: 240 at Ekgun is 120 at Dugun. Adhigun keeps Ekgun's tempo. */
const divisor = (speed: number) => Math.max(1, speed);
/** The slowest and fastest tempo at a laykari, in beats a minute. */
const minBpm = (speed: number) => Math.ceil(MIN_LAYA / divisor(speed));
const maxBpm = (speed: number, tala: Tala | null, voice: Voice) => Math.floor(maxLaya(tala, voice) / divisor(speed));

/** The tempo Gati is held at. */
const GATI_BPM = 40;

/**
 * How loud a round's first bol is, and the rest, on the drum and in the voice. At a laykari the theka
 * comes round several times in a cycle, so its first bol stands out more there, to hear each round begin;
 * all are a little softer, to leave room for the clap, and softer again when drum and voice sound together.
 */
const WEIGHT = {
  plain: { drum: [1.15, 0.95], voice: [1, 1] },
  laykari: { drum: [1.15, 0.58], voice: [0, 0] },
  recited: { drum: [0.84, 0.42], voice: [0.58, 0.38] },
};
/** Dhamaar begins on a soft, dry ka, so its first bol is lifted further to stand out as the others' do. */
const FIRST_LIFT: Record<string, number> = { Dhamaar: 1.6 };

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_S = 0.2;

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
    <div className="metronome__hands" role="img" aria-label={`How to keep ${tala.name} by hand: ${tala.hands.join(", ")}`} {...(carnatic && angaLines(tala))}>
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
                disabled={selected === null}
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
 * Above the player bar, beside the chart button: a link to note the practice in Abhyas, and from a minute on, how long it has
 * been. It never interrupts; while the metronome plays it is out of sight but keeps its place, so
 * nothing moves at Play or Stop.
 */
function PracticeNote({ minutes, tala, bpm, playing }: { minutes: number; tala: string; bpm: number; playing: boolean }) {
  const params = new URLSearchParams({ new: "1", tala, bpm: String(bpm), ...(minutes > 0 && { minutes: String(minutes) }) });
  return (
    <p className="metronome__practised" data-playing={playing || undefined}>
      {minutes > 0 && `${plural(minutes, "minute", "minutes")} practised · `}
      <a href={`${ABHYAS_PATH}?${params}`}>{minutes > 0 ? "Add to Abhyas" : "Note your practice in Abhyas"}</a>
    </p>
  );
}

/**
 * The drum's own view (Tabla, Mridangam): the bol or sollu sounding now, large, over the whole cycle
 * laid out beat by beat, each beat holding its bols at the chosen laykari. For Gati, `bols` is the one
 * sollu every beat holds and `speed` its number of syllables.
 */
function ThekaStage({
  tala,
  bols = tala.bols,
  carnatic,
  speed,
  kalas,
  kalaNow = 0,
  beat,
  cycle,
  bolPos,
}: {
  tala: Tala;
  bols?: string[];
  carnatic: boolean;
  speed: number;
  /** All three kalas, written one under another, and the one being played. */
  kalas?: { label: string; speed: number }[] | null;
  kalaNow?: number;
  beat: number;
  cycle: number;
  bolPos: number;
}) {
  const total = tala.hands.length;
  /** Everything written: each kala, or the one chosen speed. */
  const written = kalas ?? [{ label: "", speed }];
  const starts = tala.groups.map((_, g) => tala.groups.slice(0, g).reduce((a, b) => a + b, 0));
  const sections = tala.groups.map((size, g) => ({ beats: Array.from({ length: size }, (_, i) => starts[g] + i), mark: tala.marks?.[g] }));
  const shown = Math.max(beat, 0);
  const g = starts.findLastIndex((at) => at <= shown);
  const mark = tala.marks?.[g];
  const bolAt = (pos: number) => plainText(bols[pos % bols.length]);
  return (
    <div className="theka-stage" {...(carnatic && angaLines(tala))}>
      <div className="theka-stage__now" aria-hidden="true">
        <span className="hand-stage__beat">
          Beat {shown + 1} of {total}
          {carnatic ? mark && ` · ${mark}` : ` · Vibhag ${g + 1}`}
          {!carnatic && mark && ` (${mark === "X" ? "sam" : mark === "0" ? "khali" : `tali ${mark}`})`}
        </span>
        <span className="theka-stage__bol">{bolAt(Math.max(bolPos, 0))}</span>
      </div>
      {written.flatMap(({ label, speed }, w) => {
        const cycles = cyclesWritten(speed);
        /** Many bols to a beat: on a phone each beat gets half the width. */
        const dense = speed >= 4;
        /** The beat being played, counted across the cycles written. */
        const here = beat < 0 || w !== kalaNow ? -1 : ((cycle - 1) % cycles) * total + beat;
        return Array.from({ length: cycles }, (_, c) => (
          <div key={`${w}-${c}`} className="theka-stage__cycle" data-dense={dense || undefined}>
            {(label || cycles > 1) && (
              <span className="metronome__step-label">
                {[label, cycles > 1 && `${carnatic ? "Avartanam" : "Cycle"} ${c + 1}`].filter(Boolean).join(" · ")}
              </span>
            )}
            {(carnatic ? sections.map((sec) => [sec]) : cycleRows(sections)).map((row, r) => (
              <div key={r} className="theka-stage__row">
                {row.map((sec) => {
                  const n = sec.beats.length;
                  // On a phone at most four beats sit side by side, or two when each holds many bols.
                  const cols = dense ? Math.min(n, 2) : n <= 4 ? n : Math.ceil(n / 2);
                  return (
                    <div key={sec.beats[0]} className="theka-stage__section" style={{ "--n": n, "--cols": cols } as CSSProperties}>
                      <div className="theka-stage__beats">
                        {sec.beats.map((b) => {
                          const at = c * total + b;
                          const parts = partsOf(at, speed);
                          return (
                            <div key={b} className="theka-stage__beat" data-active={at === here || undefined} data-sam={b === 0 || undefined}>
                              <span className="theka-stage__num">{b + 1}</span>
                              <span className="theka-stage__bols" data-many={parts.length > 1 || undefined}>
                                {parts.map((pos, k) => (
                                  <span key={k} data-held={pos === null || undefined} data-active={(w === kalaNow && pos !== null && pos === bolPos) || undefined}>
                                    {pos === null ? (carnatic ? "," : "ऽ") : bolAt(pos)}
                                  </span>
                                ))}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      <span className="metronome__mark">{sec.mark}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ));
      })}
    </div>
  );
}

function Choice<T extends string | number>({ label, options, value, onChange, disabled }: { label: string; options: { value: T; label: string; sub?: string }[]; value: T | null; onChange: (v: T) => void; disabled: boolean }) {
  return (
    <div className="metronome__step">
      <span className="metronome__step-label">{label}</span>
      <div className="metronome__options" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={value === o.value} disabled={disabled} onClick={() => onChange(o.value)}>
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
  // Carnatic starts on Suladi Sapta tala, Chaturasra jati, Triputa: Adi tala. Its Chapu talas start on Misra Chapu.
  // Odissi starts on its traditional talas.
  const [family, setFamily] = useState<Family | null>(fixedSystem === "odissi" ? "traditional" : "suladi");
  const [odissiIndex, setOdissiIndex] = useState<number | null>(() => ODISSI.findIndex((t) => t.name === "Ekatali"));
  const [chapuIndex, setChapuIndex] = useState<number | null>(() => CHAPU.findIndex((t) => t.name.startsWith("Misra")));
  const [jatiIndex, setJatiIndex] = useState<number | null>(() => JATIS.findIndex((j) => j.name === "Chaturasra"));
  const [suladiIndex, setSuladiIndex] = useState<number | null>(() => SULADI.findIndex((t) => t.name === "Triputa"));
  const [gatiIndex, setGatiIndex] = useState<number | null>(() => JATIS.findIndex((j) => j.name === "Tisra"));
  const [simpleBeats, setSimpleBeats] = useState(() => clampBeats(beats ?? DEFAULT_BEATS));

  /** The chosen laya, as the tempo it would be at Ekgun. Changing the laykari keeps it, so the tempo changes by itself. */
  const [laya, setLaya] = useState(60);
  const [chosenSpeed, setSpeed] = useState(1);
  /** Gati is practised at a steady 40 beats a minute, so each beat has room for its whole sollu. */
  const fixedTempo = system === "carnatic" && family === "gati";
  const isChapu = system === "carnatic" && family === "chapu";
  /** What to hear: the theka or sollu on its drum, or the hand actions (clap, finger, wave). */
  const [voice, setVoice] = useState<Voice>("drum");
  /** At a laykari, a clap on every beat under the bols, so the two can be told apart. */
  const [clapOn, setClapOn] = useState(true);
  const [playing, setPlaying] = useState(false);
  /** Between Play being pressed and the first beat, while the recordings load. */
  const [starting, setStarting] = useState(false);
  /** While playing nothing can be changed (tala, tempo, laykari, sound, tabs) until Stop is pressed. */
  const locked = playing || starting;
  const lockTabs = useContext(TabsLock);
  useEffect(() => {
    if (!locked || !lockTabs) return;
    lockTabs(true);
    return () => lockTabs(false);
  }, [locked, lockTabs]);
  const [beat, setBeat] = useState(-1);
  /** The bol sounding now, which at 2× or 4× runs ahead of the beat, and its place in the written theka. */
  const [bolNow, setBolNow] = useState(-1);
  const [bolPos, setBolPos] = useState(-1);
  /** In Gati, the syllable sounding now, counted through the cycle: every beat holds a whole sollu. */
  const [gatiPos, setGatiPos] = useState(-1);
  const [cycle, setCycle] = useState(0);

  /** The speeds this tala is practised at. The chosen kala is kept from one Carnatic family to the next. */
  const speeds = isChapu ? [...CHAPU_KALAS, ALL_KALAS] : system === "carnatic" ? [...KALAS, ALL_KALAS] : system === "hindustani" ? [...SPEEDS, ALL_GUNS] : SPEEDS;
  const chosen = speeds.find((s) => s.value === (fixedTempo ? 1 : chosenSpeed)) ?? speeds.find((s) => s.value === 1)!;
  /** All three kalas (or guns) in turn: each with its bols to a beat, and which of them each cycle is in. */
  const kalas =
    chosen.value === 0 ? (isChapu ? CHAPU_KALAS : system === "carnatic" ? KALAS : GUNS).map((k) => ({ ...k, speed: isChapu ? k.value / 2 : k.value })) : null;
  const plan = kalas?.flatMap((k, i) => Array.from({ length: cyclesWritten(k.speed) }, () => i)) ?? [];
  const kalaNow = kalas && beat >= 0 && cycle > 0 ? plan[(cycle - 1) % plan.length] : 0;
  /** The speed being played, and its bols to a beat. */
  const speedNow = kalas ? kalas[kalaNow] : chosen;
  const speed = isChapu ? speedNow.value / 2 : speedNow.value;

  /** Whether the bols run at another pace than the beat (or will, in all three). */
  const offBeat = kalas !== null || speed !== 1;

  /** Whether Tatkar or Padhant is chosen and this tala has a recorded theka to recite. */
  const thekaOn = (tala: Tala | null) => system === "hindustani" && recitesTheka(voice) && Boolean(tala && THEKAS[tala.name]);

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
  /**
   * The tempo's range, and what the laya is divided by. All three keep one tempo, so it follows none of
   * them; in Hindustani it goes as fast as Chaugun does, so that the theka stays as clear as it is there.
   */
  const lowest = !kalas ? minBpm(speed) : system === "hindustani" ? ALL_GUNS_MIN_BPM : MIN_LAYA;
  const highest = !kalas ? maxBpm(speed, tala, voice) : system === "hindustani" ? maxBpm(4, tala, voice) : ALL_KALAS_MAX_BPM;
  const layaPerBeat = kalas ? 1 : divisor(speed);
  const bpm = fixedTempo ? GATI_BPM : Math.min(highest, Math.max(lowest, Math.round(laya / layaPerBeat)));
  const setBpm = (n: number) => setLaya(n * layaPerBeat);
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
  // Tatkar and Padhant are Hindustani only.
  if (system !== "hindustani" && recitesTheka(voice)) setVoice("drum");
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
  const live = useRef({ tala, bpm, speed, voice, drum, plainClick, system, sollu, gatiParts, kalas, plan, offBeat, clapOn });
  live.current = { tala, bpm, speed, voice, drum, plainClick, system, sollu, gatiParts, kalas, plan, offBeat, clapOn };

  const root = useRef<HTMLDivElement>(null);
  const audio = useRef<AudioContext | null>(null);
  /** The recorded theka under Tatkar. */
  const theka = useRef<ThekaPlayer | null>(null);
  /** Where the steady claps go, so that Stop cuts any still to come. */
  const claps = useRef<GainNode | null>(null);
  const timer = useRef<number>(0);
  const frame = useRef<number>(0);
  // `n` counts beats from Sam, across cycles, so the bols can run at their own laya over the beats.
  const next = useRef({ time: 0, beat: 0, cycle: 1, n: 0 });
  const queue = useRef<({ time: number; beat: number; cycle: number } | { time: number; bol: number; pos: number } | { time: number; gatiPos: number })[]>([]);

  /** How long the metronome has played, so the time can be logged in Abhyas. */
  const playedFrom = useRef(0);
  const [practisedMs, setPractisedMs] = useState(0);

  const stop = () => {
    theka.current?.stop();
    if (audio.current) stopDrum(audio.current);
    claps.current?.disconnect();
    claps.current = null;
    const played = playedFrom.current ? Date.now() - playedFrom.current : 0;
    playedFrom.current = 0;
    if (played > 0) {
      setPractisedMs((ms) => Math.min(ms + played, 600 * 60_000));
    }
    window.clearInterval(timer.current);
    cancelAnimationFrame(frame.current);
    queue.current = [];
    setPlaying(false);
    setBeat(-1);
    setBolNow(-1);
    setBolPos(-1);
    setGatiPos(-1);
  };

  /** A short burst of white noise, shaped by a filter: the body of the clap and wave sounds. */
  const noise = (ctx: AudioContext, time: number, out: AudioNode, { type, freq, q, peak, attack, decay }: { type: BiquadFilterType; freq: number; q: number; peak: number; attack: number; decay: number }) => {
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
    src.connect(filter).connect(gain).connect(out);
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
      noise(ctx, time, ctx.destination, { type: "lowpass", freq: 380, q: 0.7, peak: 0.12, attack: 0.002, decay: 0.06 });
    } else if (hand === "Wave") {
      tone(ctx, time, 1100, sam ? 0.16 : 0.12, 0.04, "triangle");
    } else if (hand !== "Pause") {
      tone(ctx, time, 2200, 0.16, 0.035, "triangle");
    }
  };

  /**
   * The steady clap under a laykari: two palms, dry and short, pitched above most of
   * the drum and the voice so that it is heard through them. Fuller on Sam.
   */
  const steadyClap = (ctx: AudioContext, time: number, out: AudioNode, sam: boolean) => {
    const peak = sam ? 0.75 : 0.62;
    noise(ctx, time, out, { type: "bandpass", freq: 2600, q: 0.9, peak: peak * 0.7, attack: 0.001, decay: 0.012 });
    noise(ctx, time + 0.011, out, { type: "bandpass", freq: 2300, q: 0.9, peak, attack: 0.001, decay: sam ? 0.13 : 0.08 });
  };

  /** A normal metronome click: a short, bright tick, higher on the accented first beat. */
  const click = (ctx: AudioContext, time: number, accent: boolean) => {
    tone(ctx, time, accent ? 1760 : 1320, accent ? 0.5 : 0.35, 0.05, "sine");
    noise(ctx, time, ctx.destination, { type: "highpass", freq: 3000, q: 0.7, peak: accent ? 0.12 : 0.08, attack: 0.001, decay: 0.015 });
  };

  const start = async () => {
    const ctx = (audio.current ??= new AudioContext());
    await ctx.resume();
    // Recorded strokes load once; any that are missing keep the made-up sound.
    if (live.current.drum) await loadDrum(ctx, live.current.drum);
    // Tatkar and Padhant add the recited theka over the tabla. This tala's is awaited; the rest load behind it,
    // and until a tala's has arrived only the tabla plays.
    const hindustani = live.current.system === "hindustani";
    if (hindustani && recitesTheka(live.current.voice) && live.current.tala) await loadTheka(ctx, live.current.tala.name);
    if (hindustani) for (const name of Object.keys(THEKAS)) void loadTheka(ctx, name);
    // Sollukattu: the five recited jatis, which every Chapu and Suladi sollu is made from.
    if (live.current.system === "carnatic") {
      if (live.current.voice === "sollu") await loadSollu(ctx);
      else void loadSollu(ctx);
    }
    theka.current?.stop();
    theka.current = new ThekaPlayer(ctx);
    claps.current?.disconnect();
    claps.current = ctx.createGain();
    claps.current.connect(ctx.destination);
    next.current = { time: ctx.currentTime + 0.15, beat: 0, cycle: 1, n: 0 };
    queue.current = [];

    const schedule = () => {
      const { tala, bpm, voice, drum, plainClick, system, sollu, gatiParts, kalas, plan, offBeat, clapOn } = live.current;
      if (!tala) return;
      const total = tala.hands.length;
      while (next.current.time < ctx.currentTime + SCHEDULE_AHEAD_S) {
        const b = next.current.beat % total;
        const beatS = 60 / bpm;
        const start = next.current.time;
        // All three kalas: this cycle's own kala, its bols counted from where that kala began.
        const step = kalas ? (next.current.cycle - 1) % plan.length : 0;
        const speed = kalas ? kalas[plan[step]].speed : live.current.speed;
        const n = kalas ? (step - plan.indexOf(plan[step])) * total + b : next.current.n;
        // Tatkar and Padhant: the recited theka (the voice recording) plays alongside the tabla, not instead of it;
        // Sollukattu likewise recites the sollu over the mridangam.
        const recital = plainClick
          ? null
          : system === "hindustani" && recitesTheka(voice)
            ? thekaRecitals(tala.name)
            : system === "carnatic" && voice === "sollu"
              ? sollu
              : null;
        const bolVoice = !plainClick && (voice === "drum" || recitesTheka(voice) || voice === "sollu") && drum;
        if (!recital) theka.current?.stop();
        // Gati: every beat holds the whole sollu, each syllable on its own part of the beat, quickened to fit.
        if (recital && gatiParts) for (let k = 0; k < gatiParts; k++) theka.current?.beat(recital, k, start + (k * beatS) / gatiParts, beatS / gatiParts);
        // The bols at their laya: bol p falls p / speed beats after Sam, each lasting 1 / speed of a beat.
        const slotS = beatS / speed;
        const weight = !offBeat ? WEIGHT.plain : recital ? WEIGHT.recited : WEIGHT.laykari;
        const lift = (offBeat && FIRST_LIFT[tala.name]) || 1;
        for (let p = Math.ceil(n * speed - 1e-9); p < (n + 1) * speed - 1e-9; p++) {
          const at = start + (p / speed - n) * beatS;
          const i = p % total;
          if (plainClick) click(ctx, at, i === 0 && total > 1);
          else if (bolVoice && tala.bols[i] !== REST && tala.bols[i]) playBol(ctx, drum, tala.bols[i], at, slotS, i === 0 ? weight.drum[0] * lift : weight.drum[1]);
          // The voice after the drum, so that shortening a syllable never holds a stroke up.
          if (recital && !gatiParts) theka.current?.beat(recital, i, at, slotS, i === 0 ? weight.voice[0] * lift : weight.voice[1]);
          queue.current.push({ time: at, bol: i, pos: p % (total * speed * cyclesWritten(speed)) });
        }
        // At a laykari the bols leave the beat, so a clap keeps it under them.
        if (offBeat && clapOn && bolVoice && claps.current) steadyClap(ctx, start, claps.current, b === 0);
        // Hand claps keep the beat itself.
        if (!plainClick && !bolVoice && tala.bols[b] !== REST) sound(ctx, start, tala.hands[b], b === 0);
        for (let k = 0; k < gatiParts; k++) queue.current.push({ time: start + (k * beatS) / gatiParts, gatiPos: b * gatiParts + k });
        queue.current.push({ time: start, beat: b, cycle: next.current.cycle });
        queue.current.sort((x, y) => x.time - y.time);
        next.current.time += beatS;
        next.current.n += 1;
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
        } else if ("gatiPos" in q) setGatiPos(q.gatiPos);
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

  /** Locks the choices from the press itself, so what loads is what plays. */
  const play = async () => {
    if (starting) return;
    setStarting(true);
    try {
      await start();
    } finally {
      setStarting(false);
    }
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
    setGatiPos(-1);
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
  const footwork = system === "hindustani" && tala && voice === "tatkar" && thekaOn(tala) && TATKAR[tala.name] ? stepsOf(TATKAR[tala.name]) : null;
  /**
   * The drum shows what it plays, beat by beat, in place of the hands: the Tabla its theka (the hands
   * are Padhant's), the Mridangam its sollu (the hands are Hand claps' and Sollukattu's).
   */
  const thekaView = system === "hindustani" ? !thekaOn(tala) : system === "carnatic" && voice === "drum";

  /** The beat picked while stopped, and the first bol on it at the chosen laykari (ऽ where one is held through it). */
  const picked = tala ? Math.min(handBeat, tala.hands.length - 1) : 0;
  const pickedPos = partsOf(picked, speed).find((pos) => pos !== null);
  const pickedBol = !tala || !hasBolsIn(tala) ? "" : pickedPos == null ? (system === "carnatic" ? "," : "ऽ") : plainText(tala.bols[pickedPos % tala.bols.length]);

  let offset = 0;
  const sections = (tala?.groups ?? []).map((size, g) => {
    const beats = Array.from({ length: size }, (_, i) => offset + i);
    offset += size;
    return { beats, mark: tala?.marks?.[g] };
  });
  const hasBols = Boolean(tala && hasBolsIn(tala));

  const practiceNote = tala && (
    <PracticeNote minutes={practisedMs >= 60_000 ? Math.round(practisedMs / 60_000) : 0} tala={tala.name} bpm={bpm} playing={playing} />
  );

  if (system && !READY.includes(system)) return <TalaSoon system={system} />;

  return (
    <div ref={root} className="metronome" role="group" aria-label="Tala metronome">
      <div className="metronome__steps">
        {!fixedSystem && (
          <Choice<MusicSystem> disabled={locked} label="Tala system" value={system} onChange={setSystem} options={MUSIC_SYSTEMS.filter((m) => READY.includes(m.value)).map((m) => ({ ...m }))} />
        )}

        {system === "simple" && (
          <div className="metronome__step">
            <span className="metronome__step-label">Number of beats</span>
            <div className="metronome__beats-pick">
              <div className="metronome__stepper" role="group" aria-label="Number of beats">
                <button type="button" aria-label="One beat fewer" disabled={locked || simpleBeats <= 1} onClick={() => setSimpleBeats((n) => clampBeats(n - 1))}>
                  −
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_BEATS}
                  value={simpleBeats}
                  disabled={locked}
                  aria-label="Number of beats"
                  onChange={(e) => e.target.value !== "" && setSimpleBeats(clampBeats(Number(e.target.value)))}
                />
                <button type="button" aria-label="One beat more" disabled={locked || simpleBeats >= MAX_BEATS} onClick={() => setSimpleBeats((n) => clampBeats(n + 1))}>
                  +
                </button>
              </div>
              <div className="metronome__options" role="group" aria-label="Usual beats">
                {COMMON_BEATS.map((n) => (
                  <button key={n} type="button" aria-pressed={simpleBeats === n} disabled={locked} onClick={() => setSimpleBeats(n)}>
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
            <select value={hIndex ?? ""} disabled={locked} onChange={(e) => setHIndex(Number(e.target.value))}>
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
            disabled={locked}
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
          <Choice disabled={locked} label="Chapu" value={chapuIndex} onChange={setChapuIndex} options={CHAPU.map((t, i) => ({ value: i, label: t.name }))} />
        )}

        {system === "carnatic" && family === "suladi" && (
          <>
            <Choice disabled={locked} label="Jati" value={jatiIndex} onChange={setJatiIndex} options={JATIS.map((j, i) => ({ value: i, label: j.name, sub: `Laghu of ${j.count}` }))} />
            {/* Each tala also shows its own name in the chosen jati, e.g. Triputa in Chaturasra is Adi. */}
            <Choice
              disabled={locked}
              label="Tala"
              value={suladiIndex}
              onChange={setSuladiIndex}
              options={SULADI.map((t, i) => ({ value: i, label: t.name, sub: jatiIndex === null ? symbolsOf(t.angas) : `${symbolsOf(t.angas)} · ${t.names[jatiIndex]}` }))}
            />
          </>
        )}

        {system === "carnatic" && family === "gati" && (
          <>
            <Choice disabled={locked} label="Jati" value={jatiIndex} onChange={setJatiIndex} options={JATIS.map((j, i) => ({ value: i, label: j.name, sub: `${j.count} beats` }))} />
            <Choice disabled={locked} label="Gati" value={gatiIndex} onChange={setGatiIndex} options={JATIS.map((j, i) => ({ value: i, label: j.name, sub: `${j.count} in each beat` }))} />
          </>
        )}

        {odissiShown && (
          <Choice<Family>
            disabled={locked}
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
            <select value={odissiIndex ?? ""} disabled={locked} onChange={(e) => setOdissiIndex(Number(e.target.value))}>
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
            <Choice disabled={locked} label="Jati" value={jatiIndex} onChange={setJatiIndex} options={ODISSI_JATIS.map((j, i) => ({ value: i, label: j, sub: `Laghu of ${JATIS[i].count}` }))} />
            <Choice disabled={locked} label="Tala" value={suladiIndex} onChange={setSuladiIndex} options={SULADI.map((t, i) => ({ value: i, label: ODISSI_SAPTA[i], sub: odissiSymbols(t.angas) }))} />
          </>
        )}
      </div>

      {!tala ? (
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

          {thekaView && (
            <ThekaStage
              tala={tala}
              bols={gatiParts && gatiIndex !== null ? JATIS[gatiIndex].sollu.split(" ") : undefined}
              carnatic={system === "carnatic"}
              speed={gatiParts || speed}
              kalas={kalas}
              kalaNow={kalaNow}
              beat={beat}
              cycle={cycle}
              bolPos={gatiParts ? gatiPos : bolPos}
            />
          )}

          {/* Tatkar on a tala with its footwork added: the feet, and the footwork chart. */}
          {footwork && (
            <>
              <FeetStage
                steps={footwork}
                groups={tala.groups}
                // The feet dance the bols, so at 2× or 4× they step two or four times in each beat.
                beat={bolNow}
                count={beat}
                bol={plainText(tala.bols[bolNow >= 0 ? bolNow : picked])}
                playing={playing}
                beatSeconds={60 / (bpm * speed)}
                selected={picked}
                onSelect={setHandBeat}
              />
              {practiceNote}
              <details className="metronome__chart">
                <summary>
                  <span className="metronome__chart-show">
                    Show footwork chart <span className="metronome__chart-count">({tala.hands.length} beats)</span>
                  </span>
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

          {(system === "hindustani" || system === "carnatic" || system === "odissi") && !footwork && !thekaView && (
            <>
              <HandStage
                system={handSystem}
                sectionName={system === "odissi" ? "Bhaga" : "Vibhag"}
                hands={tala.hands}
                groups={tala.groups}
                marks={tala.marks ?? []}
                beat={beat}
                bol={bolNow >= 0 ? plainText(tala.bols[bolNow]) : pickedBol}
                playing={playing}
                beatSeconds={60 / bpm}
                selected={picked}
                onSelect={setHandBeat}
              />
              {/* The beat-by-beat chart stays folded away until someone asks for it. */}
              {practiceNote}
              <details className="metronome__chart">
                <summary>
                  <span className="metronome__chart-show">
                    Show hand chart <span className="metronome__chart-count">({tala.hands.length} beats)</span>
                  </span>
                  <span className="metronome__chart-hide">Hide hand chart</span>
                </summary>
                <HandChart tala={tala} carnatic={handSystem === "carnatic"} beat={beat} selected={playing ? null : handBeat} onSelect={setHandBeat} />
              </details>
            </>
          )}

          {/* No chart button here (the drum's own view): the Abhyas link has the row to itself. */}
          {(thekaView || system === "simple") && <div className="metronome__note-row">{practiceNote}</div>}

          {/* One bar, like a music player's: where the cycle has got to, Play, the tempo, the laykari and the sound. */}
          <div className="tala-player-room">
            <div className="tala-player">
              {/* The cycle, split at its vibhags (or angas) as a video is at its chapters; it fills beat by beat. */}
              <div className="tala-player__progress" aria-hidden="true">
                {sections.map((sec) => (
                  <i
                    key={sec.beats[0]}
                    style={{ flexGrow: sec.beats.length, "--done": `${(Math.min(Math.max(beat + 1 - sec.beats[0], 0), sec.beats.length) / sec.beats.length) * 100}%` } as CSSProperties}
                  />
                ))}
              </div>
              <button type="button" className="metronome__play" onClick={() => (playing ? stop() : void play())} aria-pressed={playing} aria-label={playing ? "Stop" : "Play"} title={playing ? "Stop" : "Play"}>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
                  {playing ? <rect x="6" y="6" width="12" height="12" rx="2" /> : <path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z" />}
                </svg>
              </button>
              <div className="tala-player__tempo">
                <div className="tala-player__line">
                  <span>
                    Tempo · <span lang="hi">लय</span> (Laya)
                  </span>
                  <span>
                    <strong>{bpm}</strong> beats/min
                  </span>
                </div>
                <div className="tala-player__slide">
                  <button type="button" aria-label="One beat a minute slower" disabled={locked || fixedTempo || bpm <= lowest} onClick={() => setBpm(bpm - 1)}>
                    −
                  </button>
                  <input
                    type="range"
                    min={lowest}
                    max={highest}
                    step={1}
                    value={bpm}
                    disabled={locked || fixedTempo}
                    aria-label="Tempo, in beats a minute"
                    style={{ "--fill": `${((bpm - lowest) / (highest - lowest)) * 100}%` } as CSSProperties}
                    onChange={(e) => setBpm(Number(e.target.value))}
                  />
                  <button type="button" aria-label="One beat a minute faster" disabled={locked || fixedTempo || bpm >= highest} onClick={() => setBpm(bpm + 1)}>
                    +
                  </button>
                </div>
              </div>
              {/* The name alone shows in the bar; the list, opened from anywhere on it, says what each one is. */}
              <label className="tala-player__pick" data-disabled={locked || fixedTempo || undefined}>
                <span className="tala-player__caption">{kalas && playing ? "All three" : system === "carnatic" ? "Kala" : "Laykari"}</span>
                <span className="tala-player__value" aria-hidden="true">
                  {kalas && !playing ? (
                    chosen.label
                  ) : (
                    <>
                      {speedNow.label} <small>{speedNow.value}×</small>
                    </>
                  )}
                </span>
                <select
                  value={chosen.value}
                  disabled={locked || fixedTempo}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                >
                  {speeds.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label} · {s.hint}
                    </option>
                  ))}
                </select>
              </label>
              {drum && (
                <div className="tala-player__sound" role="group" aria-label="Sound">
                  {(system === "odissi" ? (saptaOdissi ? ODISSI_VOICES.filter((v) => v.value === "hands") : ODISSI_VOICES) : VOICES[drum]).map((v) => {
                    const soon = (recitesTheka(v.value) && !THEKAS[tala.name]) || (v.value === "sollu" && !sollu);
                    return (
                      <button
                        key={v.value}
                        type="button"
                        aria-pressed={(saptaOdissi ? "hands" : (recitesTheka(voice) && !thekaOn(tala)) || (voice === "sollu" && !solluOn) ? "drum" : voice) === v.value}
                        disabled={locked || soon}
                        onClick={() => {
                          // The recited theka starts at the tempo it was recorded at, where it sounds most natural.
                          const natural = recitesTheka(v.value) && !recitesTheka(voice) ? thekaBpm(tala.name) : null;
                          if (natural) setLaya(natural);
                          setVoice(v.value);
                        }}
                        title={soon ? `${v.label} for ${v.value === "sollu" ? "Gati" : tala.name} is coming soon` : v.hint}
                      >
                        {v.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {offBeat && drum && voice !== "hands" && !saptaOdissi && (
            <label className="metronome__clap">
              <input type="checkbox" checked={clapOn} disabled={locked} onChange={(e) => setClapOn(e.target.checked)} />
              Clap on every beat
            </label>
          )}

          {fixedTempo && <p className="metronome__status">Gati is practised at a steady {GATI_BPM} beats a minute, so every beat has room for its whole sollu.</p>}

          {/* The theka (or sollu, or dharana) sits below the controls, just above its beats. The drum's own view has them already. */}
          {hasBols && !thekaView && (
            <div className="metronome__bols">
              <span className="metronome__step-label">{system === "hindustani" ? "Theka" : system === "odissi" ? "Dharana" : "Sollu"}</span>
              {(kalas ?? [{ label: "", speed }]).map(({ label, speed }, w) => (
                <p key={w}>
                  {label && <span className="metronome__kala">{label}</span>}
                  {/* Written at the chosen speed: at 2× or 4× each beat holds two or four bols, so the cycle holds the
                      theka two or four times; at 0.5× and 1.5× a held bol is marked ऽ, and it is written over two cycles. */}
                  {(cyclesWritten(speed) === 2 ? [...sections, ...sections.map((sec) => ({ ...sec, beats: sec.beats.map((b) => b + tala.hands.length) }))] : sections).map(
                    (sec, g, all) => (
                      <Fragment key={g}>
                        {/* A vibhag never breaks across lines, unless it is long; its bar stays at its end. */}
                        <span className="metronome__vibhag" data-wrap={(system === "carnatic" && family === "gati") || speed > 1 || undefined}>
                          {sec.beats.map((b, i) => {
                            const parts = partsOf(b, speed);
                            return (
                              <Fragment key={b}>
                                {i > 0 && " "}
                                <span className="metronome__group" data-many={parts.length > 1 || undefined}>
                                  {/* The bols of one beat are written together as one word, dhadhin; a long one may break between bols. */}
                                  {parts.map((pos, k) => (
                                    <Fragment key={k}>
                                      {k > 0 && <wbr />}
                                      {pos === null ? (
                                        <span className="metronome__bol metronome__held">{system === "carnatic" ? "," : "ऽ"}</span>
                                      ) : (
                                        <span className="metronome__bol" data-active={(w === kalaNow && pos === bolPos) || undefined}>
                                          {plainText(tala.bols[pos % tala.bols.length])}
                                        </span>
                                      )}
                                    </Fragment>
                                  ))}
                                </span>
                              </Fragment>
                            );
                          })}
                          {g < all.length - 1 && (system === "hindustani" || system === "odissi" || isChapu) && <span className="metronome__bar"> |</span>}
                        </span>{" "}
                      </Fragment>
                    ),
                  )}
                </p>
              ))}
            </div>
          )}

          {!thekaView && (
            <div className="metronome__cycle" aria-hidden="true" {...(system === "carnatic" && angaLines(tala))}>
              {(system === "carnatic" ? sections.map((sec) => [sec]) : cycleRows(sections)).map((row, r) => (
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
          )}

          <p className="metronome__status" aria-live="polite">
            {`${playing ? `Cycle ${cycle} · ` : ""}${bpm} beats a minute${kalas ? `, kept the same through all three ${system === "carnatic" ? "kalas" : "laykaris"}` : ` at ${speedNow.label}: ${speedNow.hint.toLowerCase()}`}.${playing ? " Press Stop to change anything." : " Press Play to start."}`}
          </p>
        </>
      )}
    </div>
  );
}
