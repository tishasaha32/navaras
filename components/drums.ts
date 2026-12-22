/**
 * Tabla and mridangam strokes, made with Web Audio (no sound files to load).
 *
 * Each drum head is a few decaying sine "modes" (a tuned head rings at its pitch and a few
 * overtones) plus a short filtered noise burst for the hand striking it. The bass heads glide in
 * pitch a little, as they do when played. Everything goes through one soft bus (gentle low-pass
 * and compressor) so no stroke is harsh.
 */

export type Drum = "tabla" | "mridangam" | "mardala";

type Out = { ctx: AudioContext; out: AudioNode };

const buses = new WeakMap<AudioContext, AudioNode>();

function bus(ctx: AudioContext): AudioNode {
  let node = buses.get(ctx);
  if (!node) {
    const gain = ctx.createGain();
    gain.gain.value = 0.5;
    const soften = ctx.createBiquadFilter();
    soften.type = "lowpass";
    soften.frequency.value = 5500;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    gain.connect(soften).connect(comp).connect(ctx.destination);
    buses.set(ctx, gain);
    node = gain;
  }
  return node;
}

/** One ringing mode of a drum head. */
function mode({ ctx, out }: Out, t: number, freq: number, peak: number, decay: number, from?: number) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.frequency.setValueAtTime(from ?? freq, t);
  if (from) osc.frequency.exponentialRampToValueAtTime(freq, t + Math.min(0.12, decay * 0.4));
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + decay + 0.02);
}

const noiseBuffers = new WeakMap<AudioContext, AudioBuffer>();

/** The slap of the hand: a short burst of filtered noise. */
function hit({ ctx, out }: Out, t: number, type: BiquadFilterType, freq: number, peak: number, decay: number, q = 1) {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * 0.5);
  src.stop(t + decay + 0.02);
}

/* ---------- Tabla: dāyāṅ (right, tuned) and bāyāṅ (left, bass) ---------- */

const DAYAN = 294; // tuned to D
const BAYAN = 98;

const TABLA = {
  /** Nā / Tā: the bright ringing rim stroke. */
  na: (o: Out, t: number, v: number) => {
    [1, 2, 3, 4].forEach((h, i) => mode(o, t, DAYAN * h, v * [0.42, 0.3, 0.2, 0.1][i], [0.5, 0.38, 0.26, 0.16][i]));
    hit(o, t, "bandpass", 3200, v * 0.22, 0.015);
  },
  /** Tin / Tī: a softer ring from the middle of the head. */
  tin: (o: Out, t: number, v: number) => {
    [1, 2, 3].forEach((h, i) => mode(o, t, DAYAN * h, v * [0.34, 0.26, 0.1][i], [0.34, 0.24, 0.16][i]));
    hit(o, t, "bandpass", 2400, v * 0.12, 0.012);
  },
  /** Tū / Tun: open and round, mostly the fundamental. */
  tun: (o: Out, t: number, v: number) => {
    mode(o, t, DAYAN, v * 0.5, 0.75);
    mode(o, t, DAYAN * 2, v * 0.12, 0.3);
    hit(o, t, "lowpass", 1200, v * 0.12, 0.02);
  },
  /** Ti, ra, ṭa (as in tirakiṭa): short, damped taps. */
  ti: (o: Out, t: number, v: number) => {
    hit(o, t, "bandpass", 1900, v * 0.32, 0.045, 1.2);
    mode(o, t, DAYAN, v * 0.1, 0.05);
  },
  /** Ge / Ga: the bass, with its pitch rising as the wrist presses. */
  ge: (o: Out, t: number, v: number) => {
    mode(o, t, BAYAN * 1.15, v * 0.62, 0.6, BAYAN * 0.85);
    mode(o, t, BAYAN * 2.3, v * 0.1, 0.25, BAYAN * 1.8);
    hit(o, t, "lowpass", 320, v * 0.2, 0.03);
  },
  /** Ka / Ke / Kat: a flat slap on the bass, no ring. */
  ka: (o: Out, t: number, v: number) => {
    hit(o, t, "lowpass", 520, v * 0.45, 0.055, 0.7);
    mode(o, t, 140, v * 0.22, 0.06);
  },
};
type TablaStroke = keyof typeof TABLA;

/* ---------- Mridangam: valantalai (right, tuned) and thoppi (left, bass) ---------- */

const RIGHT = 262; // tuned to C
const MRIDANGAM = {
  /** Nam: the bright ringing stroke on the right. */
  nam: (o: Out, t: number, v: number) => {
    [1, 2, 3].forEach((h, i) => mode(o, t, RIGHT * h, v * [0.38, 0.34, 0.18][i], [0.55, 0.42, 0.26][i]));
    hit(o, t, "bandpass", 2800, v * 0.2, 0.014);
  },
  /** Dhin / Dheem: open, round, long. */
  dhin: (o: Out, t: number, v: number) => {
    mode(o, t, RIGHT, v * 0.52, 0.85);
    mode(o, t, RIGHT * 2, v * 0.1, 0.3);
    hit(o, t, "lowpass", 1400, v * 0.12, 0.02);
  },
  /** Ki: a crisp, damped finger tap. */
  ki: (o: Out, t: number, v: number) => {
    hit(o, t, "bandpass", 2300, v * 0.32, 0.035, 1.1);
    mode(o, t, RIGHT * 2, v * 0.08, 0.035);
  },
  /** Ṭa: a short, half-damped stroke. */
  ta: (o: Out, t: number, v: number) => {
    hit(o, t, "bandpass", 1500, v * 0.28, 0.045);
    mode(o, t, RIGHT, v * 0.16, 0.08);
  },
  /** Tha: a slap on the left head. */
  tha: (o: Out, t: number, v: number) => {
    hit(o, t, "lowpass", 600, v * 0.42, 0.05, 0.7);
    mode(o, t, 120, v * 0.2, 0.05);
  },
  /** Thom: the open bass boom of the left head. */
  thom: (o: Out, t: number, v: number) => {
    mode(o, t, 82, v * 0.65, 0.45, 96);
    hit(o, t, "lowpass", 260, v * 0.18, 0.03);
  },
};
type MridangamStroke = keyof typeof MRIDANGAM;

/* ---------- From written bols and sollu to strokes ---------- */

/** "dhīdhī" → "dhidhi", keeping retroflex ṭ and ṛ apart as T and R. */
function plain(bol: string): string {
  return bol
    .toLowerCase()
    .normalize("NFD")
    .replace(/t\u0323/g, "T")
    .replace(/r\u0323/g, "R")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zTR]/g, "");
}

/**
 * One stroke slot: the recording to play (public/sounds/{drum}/{sample}.mp3) and, until that file
 * exists, the made-up strokes to play instead.
 */
type Slot<S> = { sample: string; synth: S[] };
const slot = <S>(sample: string, ...synth: S[]): Slot<S> => ({ sample, synth });

/** Tabla syllables and the strokes each is played with. */
const TABLA_SYLLABLES: [string, Slot<TablaStroke>[]][] = [
  ["tirakiTa", [slot("ti", "ti"), slot("ra", "ti"), slot("ke", "ka"), slot("te", "ti")]],
  ["tirakita", [slot("ti", "ti"), slot("ra", "ti"), slot("ke", "ka"), slot("te", "ti")]],
  ["tiTa", [slot("ti", "ti"), slot("te", "ti")]],
  ["dhin", [slot("dhin", "tin", "ge")]],
  ["dhi", [slot("dhin", "tin", "ge")]],
  // Chautaal's din (दिं), from the pakhawaj, is played as dhin on the tabla.
  ["din", [slot("dhin", "tin", "ge")]],
  ["di", [slot("dhin", "tin", "ge")]],
  ["dha", [slot("dha", "na", "ge")]],
  ["ghe", [slot("ge", "ge")]],
  ["kaR", [slot("kat", "ka")]],
  ["kat", [slot("kat", "ka")]],
  ["tin", [slot("tin", "tin")]],
  ["tun", [slot("tun", "tun")]],
  ["ge", [slot("ge", "ge")]],
  ["ga", [slot("ge", "ge")]],
  ["ka", [slot("ke", "ka")]],
  ["ke", [slot("ke", "ka")]],
  ["ki", [slot("ke", "ka")]],
  ["na", [slot("na", "na")]],
  ["ta", [slot("na", "na")]],
  ["Ta", [slot("te", "ti")]],
  ["ti", [slot("tin", "tin")]],
  ["tu", [slot("tun", "tun")]],
  ["ra", [slot("ra", "ti")]],
];

/**
 * Sollu as played on the mridangam, as in the Teentaal & Ādi tālam video:
 * ta ka dhi mi ta ka jo nu → tham ka dhi nam tham ka dheem chapu.
 */
const MRIDANGAM_SYLLABLES: [string, Slot<MridangamStroke>[]][] = [
  ["dhi", [slot("dhi", "dhin")]],
  ["tha", [slot("tham", "tha")]],
  ["ta", [slot("tham", "tha")]],
  ["Ta", [slot("nam", "nam")]],
  ["ka", [slot("ka", "ki")]],
  ["ki", [slot("ka", "ki")]],
  ["mi", [slot("nam", "nam")]],
  ["jo", [slot("dheem", "thom")]],
  ["nu", [slot("chapu", "nam")]],
];

/**
 * Odissi dharana bols on the Mardala. It has no made-up sound: a stroke plays only once its
 * recording is in public/sounds/mardala/. dha: bass and open treble together; dhi: bass with a
 * closed treble; ta: the open, ringing treble; ti: a closed, short treble; ka: a dry slap.
 */
const MARDALA_SYLLABLES: [string, Slot<never>[]][] = [
  ["dhai", [slot("dha")]],
  ["dhei", [slot("dha")]],
  ["dha", [slot("dha")]],
  ["dhe", [slot("dha")]],
  ["dhin", [slot("dhi")]],
  ["dhi", [slot("dhi")]],
  ["ghe", [slot("dhi")]],
  ["ge", [slot("dhi")]],
  ["naam", [slot("ta")]],
  ["nam", [slot("ta")]],
  ["nda", [slot("ta")]],
  ["na", [slot("ta")]],
  ["tei", [slot("ta")]],
  ["tha", [slot("ta")]],
  ["ta", [slot("ta")]],
  ["da", [slot("ta")]],
  ["thin", [slot("ti")]],
  ["thi", [slot("ti")]],
  ["tin", [slot("ti")]],
  ["ti", [slot("ti")]],
  ["ni", [slot("ti")]],
  ["ka", [slot("ka")]],
  ["ki", [slot("ka")]],
  ["ke", [slot("ka")]],
];

/** Every recording each drum can use: these are the file names to put in public/sounds/{drum}/. */
export const SAMPLES: Record<Drum, string[]> = {
  tabla: [...new Set(TABLA_SYLLABLES.flatMap(([, slots]) => slots.map((x) => x.sample)))],
  mridangam: [...new Set(MRIDANGAM_SYLLABLES.flatMap(([, slots]) => slots.map((x) => x.sample)))],
  mardala: [...new Set(MARDALA_SYLLABLES.flatMap(([, slots]) => slots.map((x) => x.sample)))],
};

/**
 * Split a written bol into its strokes: "dhāge" → [dhā, ge]. It picks the split that uses the
 * most letters, so "tīnā" is tī + nā, not tin + a. Letters that fit no syllable are skipped.
 */
function strokesOf<S>(bol: string, table: [string, Slot<S>[]][]): Slot<S>[] {
  const word = plain(bol);
  const memo = new Map<number, { skipped: number; strokes: Slot<S>[] }>();
  const best = (i: number): { skipped: number; strokes: Slot<S>[] } => {
    if (i >= word.length) return { skipped: 0, strokes: [] };
    const known = memo.get(i);
    if (known) return known;
    const skip = best(i + 1);
    let result = { skipped: skip.skipped + 1, strokes: skip.strokes };
    for (const [syl, strokes] of table) {
      if (!word.startsWith(syl, i)) continue;
      const rest = best(i + syl.length);
      if (rest.skipped < result.skipped || (rest.skipped === result.skipped && strokes.length + rest.strokes.length < result.strokes.length)) {
        result = { skipped: rest.skipped, strokes: [...strokes, ...rest.strokes] };
      }
    }
    memo.set(i, result);
    return result;
  };
  return best(0).strokes;
}

/* ---------- Recordings ---------- */

const recordings = new WeakMap<AudioContext, Map<string, AudioBuffer | null>>();
const loading = new WeakMap<AudioContext, Map<Drum, Promise<void>>>();

/**
 * Load a drum's recordings once per audio context. A missing or unreadable file is remembered as
 * missing, and its stroke keeps the made-up sound.
 */
export function loadDrum(ctx: AudioContext, drum: Drum): Promise<void> {
  let byDrum = loading.get(ctx);
  if (!byDrum) loading.set(ctx, (byDrum = new Map()));
  let job = byDrum.get(drum);
  if (!job) {
    let store = recordings.get(ctx);
    if (!store) recordings.set(ctx, (store = new Map()));
    const into = store;
    job = Promise.all(
      SAMPLES[drum].map(async (name) => {
        try {
          const res = await fetch(`/sounds/${drum}/${name}.mp3`);
          into.set(`${drum}/${name}`, res.ok ? await ctx.decodeAudioData(await res.arrayBuffer()) : null);
        } catch {
          into.set(`${drum}/${name}`, null);
        }
      }),
    ).then(() => undefined);
    byDrum.set(drum, job);
  }
  return job;
}

function playRecording(ctx: AudioContext, buffer: AudioBuffer, time: number, v: number) {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const g = ctx.createGain();
  g.gain.value = 0.9 * v;
  src.connect(g).connect(ctx.destination);
  src.start(time);
}

/**
 * Play one beat's bol or sollu, spreading its strokes evenly across the beat: "dhā" is one stroke,
 * "dhīdhī" two, "tirakiṭa" four. A stroke with a recording plays the recording. Sam is played a
 * little stronger.
 */
export function playBol(ctx: AudioContext, drum: Drum, bol: string, time: number, beatS: number, sam: boolean) {
  const o: Out = { ctx, out: bus(ctx) };
  const v = sam ? 1.15 : 0.95;
  const store = recordings.get(ctx);
  const play = (sample: string, at: number, synth: () => void) => {
    const rec = store?.get(`${drum}/${sample}`);
    if (rec) playRecording(ctx, rec, at, v);
    else synth();
  };
  if (drum === "tabla") {
    const strokes = strokesOf(bol, TABLA_SYLLABLES);
    strokes.forEach((x, i) => {
      const at = time + (i * beatS) / strokes.length;
      play(x.sample, at, () => x.synth.forEach((s) => TABLA[s](o, at, v)));
    });
  } else if (drum === "mardala") {
    const strokes = strokesOf(bol, MARDALA_SYLLABLES);
    strokes.forEach((x, i) => play(x.sample, time + (i * beatS) / strokes.length, () => {}));
  } else {
    const strokes = strokesOf(bol, MRIDANGAM_SYLLABLES);
    strokes.forEach((x, i) => {
      const at = time + (i * beatS) / strokes.length;
      play(x.sample, at, () => x.synth.forEach((s) => MRIDANGAM[s](o, at, v)));
    });
  }
}

/** For checks: the recordings a bol is played with, in order. */
export function strokeNames(drum: Drum, bol: string): string[] {
  const table = drum === "tabla" ? TABLA_SYLLABLES : drum === "mardala" ? MARDALA_SYLLABLES : MRIDANGAM_SYLLABLES;
  return (strokesOf(bol, table as [string, Slot<unknown>[]][]) as Slot<unknown>[]).map((x) => x.sample);
}

