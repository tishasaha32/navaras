/**
 * The theka recited aloud (Navaras's own recordings), played under Tatkar along with the tabla; and
 * the Carnatic sollukattu, recited under the mridangam.
 * Each file holds one cycle. The voice is never simply played faster, which would raise its pitch.
 * Every syllable is placed by its hit, the moment it is heard to land (the "a" of dha, after the soft
 * hum it opens with), and so are the syllables inside a long bol: ti ra ki ta lands on the tabla's own
 * four strokes, evenly through the beat, however unevenly it was spoken. A syllable longer than its
 * room is shortened in time with its pitch kept (WSOLA, below).
 * A tala can have recordings at several tempos; the one nearest the metronome's beat is used, so
 * the least shortening is needed.
 */
type Theka = {
  src: string;
  /** One beat of the recording, in seconds. */
  beat: number;
  /**
   * The syllables of each beat, in seconds into the file (measured from the recording): where one starts,
   * then where it is heard to hit, for each syllable of the bol in turn. A rest has none.
   */
  syllables: number[][];
};

/** At most this much of a syllable is heard before its hit, in seconds, and at most this share of its room. */
const MAX_LEAD = 0.12;
const LEAD_SHARE = 0.35;
/** A syllable starts at least this long before its hit, so none of its attack is lost. */
const PRE = 0.02;
/** And ends this long before the recording's next syllable, so none of that one's attack is heard. */
const CLEAR = 0.04;
/** Each syllable fades in over this long, so it never starts with a click. */
const FADE_IN = 0.006;
/** And fades out over this long where the next syllable begins. */
const FADE = 0.03;
/** A syllable is shortened at most this many times; beyond that it is cut at the next beat. None needs as much at the fastest laya. */
const MAX_SQUEEZE = 6;
/** Shortened more than this, a bol keeps its attack at natural speed (see squeeze), and its faint tail is left out. */
const HARD_SQUEEZE = 2;

export const THEKAS: Record<string, Theka[]> = {
  Dadra: [{ src: "/sounds/theka/dadra.m4a", beat: 1.115, syllables: [[0.05, 0.275], [1.165, 1.345], [2.26, 2.385], [3.395, 3.505], [4.57, 4.585], [5.585, 5.685]] }],
  Rupak: [{ src: "/sounds/theka/rupak.m4a", beat: 0.942, syllables: [[0.05, 0.065], [0.955, 0.96], [1.795, 1.89], [2.82, 2.895], [3.66, 3.78], [4.615, 4.75], [5.51, 5.62]] }],
  Kaharva: [{ src: "/sounds/theka/kaharva.m4a", beat: 1.093, syllables: [[0.05, 0.155], [1.15, 1.3], [2.255, 2.37], [3.41, 3.42], [4.37, 4.5], [5.57, 5.59], [6.69, 6.695], [7.72, 7.85]] }],
  Jhaptaal: [{ src: "/sounds/theka/jhaptaal.m4a", beat: 0.912, syllables: [[0.05, 0.165], [0.935, 1.055], [1.865, 1.96], [2.8, 2.85], [3.65, 3.78], [4.64, 4.65], [5.41, 5.53], [6.32, 6.47], [7.285, 7.325], [8.12, 8.215]] }],
  Ektaal: [{ src: "/sounds/theka/ektaal.m4a", beat: 1.02, syllables: [[0.05, 0.05], [0.97, 1.025], [1.96, 2.035, 2.49, 2.525], [2.985, 2.995, 3.24, 3.245, 3.52, 3.525, 3.76, 3.77], [4.03, 4.04], [4.98, 5.09], [6.075, 6.095], [7.145, 7.145], [8.175, 8.275, 8.71, 8.735], [9.185, 9.195, 9.425, 9.43, 9.68, 9.685, 9.925, 9.935], [10.23, 10.245], [11.21, 11.245]] }],
  Chautaal: [{ src: "/sounds/theka/chautaal.m4a", beat: 1.074, syllables: [[0.05, 0.16], [1.115, 1.215], [2.135, 2.265], [3.31, 3.315], [4.385, 4.405, 4.91, 4.925], [5.5, 5.505], [6.48, 6.48], [7.51, 7.515], [8.56, 8.575, 9.08, 9.09], [9.6, 9.62, 10.14, 10.145], [10.67, 10.695, 11.18, 11.23], [11.755, 11.775, 12.265, 12.305]] }],
  Deepchandi: [{ src: "/sounds/theka/deepchandi.m4a", beat: 1.14, syllables: [[0.05, 0.265], [1.23, 1.33], [], [3.435, 3.615], [4.57, 4.68], [5.775, 5.78], [], [8.09, 8.095], [9.175, 9.185], [], [11.465, 11.475], [12.43, 12.515], [13.525, 13.585], []] }],
  Dhamaar: [{ src: "/sounds/theka/dhamaar.m4a", beat: 1.24, syllables: [[0.05, 0.07], [1.26, 1.305], [2.435, 2.435], [3.61, 3.705], [4.965, 4.97], [6.2, 6.3], [], [8.64, 8.79], [10.025, 10.035], [11.22, 11.225], [12.415, 12.425], [13.64, 13.645], [14.805, 14.815], []] }],
  "Pancham Sawari": [
    { src: "/sounds/theka/pancham-sawari.m4a", beat: 1.142, syllables: [[0.05, 0.05], [1.045, 1.14], [2.195, 2.27, 2.81, 2.845], [3.41, 3.425], [4.535, 4.585, 5.08, 5.16], [5.675, 5.69, 6.22, 6.26], [6.785, 6.815, 7.285, 7.41], [7.99, 8, 8.575, 8.595], [9.18, 9.19, 9.68, 9.775], [10.345, 10.355, 10.62, 10.63, 10.93, 10.935, 11.21, 11.22], [11.485, 11.495, 11.985, 12.07], [12.64, 12.66, 13.205, 13.215], [13.755, 13.835, 14.385, 14.44], [14.93, 14.995, 15.5, 15.525], [16.115, 16.195, 16.615, 16.715]] },
  ],
  Tilwada: [
    { src: "/sounds/theka/tilwada.m4a", beat: 1.184, syllables: [[0.05, 0.27], [1.375, 1.39, 1.65, 1.665, 1.95, 1.96, 2.235, 2.24], [2.535, 2.585], [3.71, 3.79], [4.88, 4.975], [6.1, 6.105], [7.2, 7.21], [8.345, 8.35], [9.565, 9.565], [10.69, 10.745, 10.95, 10.965, 11.26, 11.27, 11.535, 11.54], [11.805, 11.885], [12.975, 12.985], [14.14, 14.235], [15.2, 15.355], [16.395, 16.45], [17.53, 17.58]] },
  ],
  Teentaal: [
    { src: "/sounds/theka/teentaal-vilambit.m4a", beat: 0.92, syllables: [[0.05, 0.17], [1, 1.005], [1.84, 1.85], [2.765, 2.85], [3.695, 3.765], [4.66, 4.72], [5.61, 5.62], [6.445, 6.6], [7.335, 7.51], [8.37, 8.385], [9.3, 9.31], [10.19, 10.195], [11.08, 11.085], [12.03, 12.035], [12.985, 13.035], [13.82, 13.895]] },
    // Its sam has a soft grace stroke just before it, so the sam itself is at 0.09.
    { src: "/sounds/theka/teentaal-madhya.m4a", beat: 0.5, syllables: [[0.09, 0.15], [0.61, 0.615], [1.065, 1.065], [1.535, 1.59], [2.01, 2.13], [2.54, 2.615], [3.075, 3.075], [3.55, 3.585], [4.065, 4.13], [4.595, 4.61], [5.085, 5.09], [5.555, 5.555], [6.06, 6.065], [6.565, 6.57], [7.08, 7.095], [7.565, 7.625]] },
    { src: "/sounds/theka/teentaal-drut.m4a", beat: 0.293, syllables: [[0.05, 0.1], [0.365, 0.37], [0.645, 0.645], [0.925, 0.96], [1.225, 1.24], [1.545, 1.56], [1.825, 1.825], [2.115, 2.12], [2.39, 2.39], [2.715, 2.73], [2.995, 3], [3.29, 3.295], [3.58, 3.58], [3.9, 3.915], [4.19, 4.2], [4.48, 4.51]] },
  ],
};

/**
 * The Carnatic jatis recited (Navaras's own recordings), one syllable a beat: ta ki ṭa,
 * ta ka dhi mi, ta ka ta ki ṭa, ta ki ṭa ta ka dhi mi, ta ka dhi mi ta ka ta ki ṭa.
 */
const JATI_SOLLU: Record<string, { src: string; beat: number; onsets: number[] }> = {
  Tisra: { src: "/sounds/sollu/tisra.m4a", beat: 0.953, onsets: [1.254, 2.215, 3.16] },
  Chaturasra: { src: "/sounds/sollu/chaturasra.m4a", beat: 0.823, onsets: [0.966, 1.815, 2.584, 3.434] },
  Khanda: { src: "/sounds/sollu/khanda.m4a", beat: 0.883, onsets: [0.51, 1.37, 2.276, 3.155, 4.044] },
  Misra: { src: "/sounds/sollu/misra.m4a", beat: 0.86, onsets: [0.288, 1.17, 2.07, 2.96, 3.77, 4.605, 5.44] },
  Sankirna: { src: "/sounds/sollu/sankirna.m4a", beat: 0.856, onsets: [0.834, 1.67, 2.43, 3.258, 4.2, 5.035, 5.912, 6.86, 7.684] },
};

/** One syllable: its recording, where it starts and hits, and where the recording's next syllable starts (null: the file's end). */
type Cut = { src: string; at: number; hit: number; next: number | null };
/** A cycle recited, the syllables of each beat in turn, with the beat length it was recited at. */
export type Recital = { beat: number; cuts: Cut[][] };

const thekaCuts = (t: Theka): Cut[][] => {
  const starts = t.syllables.flatMap((beat) => beat.filter((_, i) => i % 2 === 0));
  return t.syllables.map((beat) =>
    beat.flatMap((at, i) => (i % 2 ? [] : [{ src: t.src, at, hit: beat[i + 1], next: starts.find((x) => x > at) ?? null }])),
  );
};
const solluCuts = (t: { src: string; onsets: number[] }, count = t.onsets.length): Cut[][] =>
  t.onsets.slice(0, count).map((at, i) => [{ src: t.src, at, hit: at, next: t.onsets[i + 1] ?? null }]);
const RECITALS: Record<string, Recital[]> = Object.fromEntries(Object.entries(THEKAS).map(([tala, list]) => [tala, list.map((t) => ({ beat: t.beat, cuts: thekaCuts(t) }))]));

/** A Hindustani tala's recited thekas, if it has any. */
export const thekaRecitals = (tala: string): Recital[] | null => RECITALS[tala] ?? null;

export type Anga = "Laghu" | "Druta" | "Anudruta";
const solluMade = new Map<string, Recital[]>();
/**
 * A Carnatic tala's sollukattu, recited: each Laghu is its jati's recording, a Druta is the first two
 * syllables of Chaturasra (ta ka) and an Anudruta its first (ta). A Chapu tala is its jati recited once.
 * The same tala always gets the same object, so the player knows it is still the same recital.
 */
export function solluRecital(angas: Anga[], jati: string): Recital[] | null {
  const key = `${angas.join(" ")}|${jati}`;
  const own = JATI_SOLLU[jati];
  const four = JATI_SOLLU.Chaturasra;
  if (!own) return null;
  let made = solluMade.get(key);
  if (!made) {
    const cuts = angas.flatMap((a) => (a === "Laghu" ? solluCuts(own) : solluCuts(four, a === "Druta" ? 2 : 1)));
    const beats = angas.map((a) => (a === "Laghu" ? own.beat : four.beat));
    solluMade.set(key, (made = [{ beat: beats.reduce((x, y) => x + y, 0) / beats.length, cuts }]));
  }
  return made;
}

/** The recital nearest in tempo to a beat of `beatS` seconds. */
const nearest = (list: Recital[], beatS: number) => list.reduce((a, b) => (Math.abs(Math.log(b.beat / beatS)) < Math.abs(Math.log(a.beat / beatS)) ? b : a));

/** The tempo a tala's slowest recording was played at, rounded to whole beats a minute. */
export const thekaBpm = (tala: string) => {
  const list = THEKAS[tala];
  return list ? Math.round(60 / list[0].beat) : null;
};

const buffers = new WeakMap<AudioContext, Map<string, Promise<AudioBuffer | null>>>();
/** Recordings already decoded, for the scheduler, which can't wait. */
const ready = new WeakMap<AudioContext, Map<string, AudioBuffer>>();

/** Loads a tala's recordings once per audio context; a file that fails to load is skipped. */
export const loadTheka = (ctx: AudioContext, tala: string) => loadFiles(ctx, (THEKAS[tala] ?? []).map((t) => t.src));

/** Loads the five recited jatis, which every Carnatic sollukattu is made from. */
export const loadSollu = (ctx: AudioContext) => loadFiles(ctx, Object.values(JATI_SOLLU).map((t) => t.src));

async function loadFiles(ctx: AudioContext, srcs: string[]): Promise<void> {
  let cache = buffers.get(ctx);
  if (!cache) buffers.set(ctx, (cache = new Map()));
  await Promise.all(
    srcs.map((src) => {
      let job = cache.get(src);
      if (!job) {
        job = fetch(src)
          .then(async (res) => (res.ok ? ctx.decodeAudioData(await res.arrayBuffer()) : null))
          .catch(() => null)
          .then((buffer) => {
            if (buffer) {
              if (!ready.has(ctx)) ready.set(ctx, new Map());
              ready.get(ctx)!.set(src, buffer);
            }
            return buffer;
          });
        cache.set(src, job);
      }
      return job;
    }),
  );
}

/**
 * Shortens a stretch of recording by `ratio` without changing its pitch (WSOLA: overlapping
 * 30 ms windows are taken from further along the recording than they are laid down, each one
 * nudged to line up with the waveform of the last, so the voice runs on without warbling).
 * The first `head` seconds are kept at natural speed and the rest shortened more to make up for it,
 * so the consonant a bol is known by (dh, t, n) is not lost: only its held vowel gets shorter.
 */
function squeeze(input: Float32Array[], rate: number, ratio: number, head = 0): Float32Array[] {
  const n = input[0].length;
  const size = Math.round(rate * 0.03) & ~1;
  const hop = size / 2;
  const tolerance = Math.round(rate * 0.008);
  const outLength = Math.floor(n / ratio);
  const kept = Math.min(Math.round(head * rate), Math.round(outLength * 0.7));
  const rest = (n - kept) / (outLength - kept);
  const output = input.map(() => new Float32Array(outLength + size));
  const window = new Float32Array(size);
  for (let i = 0; i < size; i++) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size);
  const x = input[0];
  let previous = 0;
  for (let k = 0; k * hop < outLength; k++) {
    const out = k * hop;
    let from = Math.min(Math.round(out <= kept ? out : kept + (out - kept) * rest), Math.max(0, n - size));
    if (k > 0) {
      // Where the last window's waveform would carry on, and the nearby start that best matches it.
      const natural = previous + hop;
      let best = from;
      let bestScore = -Infinity;
      for (let d = -tolerance; d <= tolerance; d += 2) {
        const at = from + d;
        if (at < 0 || at + size > n || natural + size > n) continue;
        let score = 0;
        for (let i = 0; i < size; i += 4) score += x[natural + i] * x[at + i];
        if (score > bestScore) {
          bestScore = score;
          best = at;
        }
      }
      from = best;
    }
    for (let c = 0; c < input.length; c++) {
      const src = input[c];
      const dst = output[c];
      for (let i = 0; i < size && from + i < n; i++) dst[k * hop + i] += src[from + i] * window[i];
    }
    previous = from;
  }
  return output.map((ch) => ch.subarray(0, outLength));
}

/**
 * Where the voice in a stretch of recording falls quiet: the end of the last 10 ms that is louder
 * than one part in `faint` of the stretch's loudest, plus a short tail. Silence after a syllable needs
 * no shortening, only the syllable itself.
 */
function soundEnd(buffer: AudioBuffer, from: number, to: number, faint: number) {
  const x = buffer.getChannelData(0);
  const rate = buffer.sampleRate;
  const step = Math.round(rate * 0.01);
  const a = Math.round(from * rate);
  const b = Math.min(x.length, Math.round(to * rate));
  const levels: number[] = [];
  for (let i = a; i + step <= b; i += step) {
    let sum = 0;
    for (let j = i; j < i + step; j++) sum += Math.abs(x[j]);
    levels.push(sum / step);
  }
  const loudest = Math.max(0, ...levels);
  let last = levels.length - 1;
  while (last > 0 && levels[last] < loudest / faint) last--;
  return Math.min(to, from + (last + 1) * 0.01 + 0.04);
}

/**
 * Where a syllable's own stretch of the recording ends. A "dha" or "dhin" opens with a soft hum that
 * begins well before the syllable is marked as starting, so the stretch before it can end with that hum,
 * after a silence. Played there it is a ghost of the next syllable, so the stretch stops in the silence.
 */
function ownEnd(buffer: AudioBuffer, from: number, to: number) {
  const x = buffer.getChannelData(0);
  const step = Math.round(buffer.sampleRate * 0.01);
  const a = Math.round(from * buffer.sampleRate);
  const b = Math.min(x.length, Math.round(to * buffer.sampleRate));
  const levels: number[] = [];
  for (let i = a; i + step <= b; i += step) {
    let sum = 0;
    for (let j = i; j < i + step; j++) sum += Math.abs(x[j]);
    levels.push(sum / step);
  }
  const loudest = Math.max(0, ...levels);
  const late = levels.length - 20;
  // The hum comes in the last fifth of a second, after at least 60 ms of silence. After 300 ms of silence
  // any sound is a hum or a breath. Looked for twice: in a noisier recording only the first finds the silence,
  // and only the second finds the faintest hums.
  const found = [40, 100].map((faint) => {
    let silent = 0;
    for (let k = 0; k < levels.length; k++) {
      if (levels[k] < loudest / faint) silent++;
      else {
        if (silent < k && (silent >= 30 || (k >= late && silent >= 6))) return from + k * 0.01 - 0.03;
        silent = 0;
      }
    }
    return to;
  });
  return Math.min(...found);
}

/** Where each syllable's own stretch ends, where its sound does, and where only its faint tail is left, found once per recording and syllable. */
const ends = new WeakMap<AudioBuffer, Map<number, { own: number; all: number; clear: number }>>();

/** Shortened syllables, made once for each recording, beat and amount. */
const squeezed = new WeakMap<AudioContext, Map<string, AudioBuffer>>();

/** How much of a syllable is heard before its hit, when it has `room` seconds to itself. */
const leadOf = (cut: Cut, room: number) => Math.min(cut.hit - cut.at + PRE, Math.max(PRE, Math.min(MAX_LEAD, room * LEAD_SHARE)));

/** Plays a recited theka or sollukattu in step with the metronome, every syllable's hit on its stroke. */
export class ThekaPlayer {
  /** The recording for the cycle now playing, picked at its sam (null until then). */
  private cycle: Recital | null = null;
  /** Whether that choice has been made yet: it is made at sam, or on the next beat when Tatkar is picked part-way through a cycle. */
  private decided = false;
  private playing = new Set<{ source: AudioBufferSourceNode; gain: GainNode }>();

  constructor(private ctx: AudioContext) {}

  /**
   * Called for every beat as it is scheduled, `time` being when the beat falls. A bol of one syllable
   * hits on the beat; one of several has them spread evenly through it, as the drum plays them. Each is
   * at its natural speed, or shortened as much as its room needs: however fast the laya, it is always
   * recited. Returns false when no recording is ready.
   */
  beat(list: Recital[], beatIndex: number, time: number, beatS: number, volume = 1): boolean {
    // Decided at each sam, so the recording never changes part-way through a cycle; on the first beat
    // after the voice is picked, so it joins from that beat's syllable rather than waiting for sam;
    // and on the next beat when the tala changes.
    if (beatIndex === 0 || !this.decided || (this.cycle && !list.includes(this.cycle))) {
      this.cycle = nearest(list, beatS);
      this.decided = true;
    }
    const recital = this.cycle;
    if (!recital?.cuts[beatIndex] || !list.includes(recital)) return false;
    const played = this.clips(recital, beatIndex, beatS);
    played.forEach((clip, k) => clip && this.play(clip, time + (k * beatS) / played.length, volume));
    // The next beat's syllables are shortened now, in the time to spare, so neither they nor the drum are held up.
    window.setTimeout(() => {
      if (this.cycle === recital) this.clips(recital, (beatIndex + 1) % recital.cuts.length, beatS);
    }, 0);
    return played.every(Boolean);
  }

  /** A beat's syllables, each cut to its room: up to where the next one starts to be heard. */
  private clips(recital: Recital, beatIndex: number, beatS: number) {
    const cuts = recital.cuts[beatIndex];
    const room = beatS / cuts.length;
    const after = recital.cuts[(beatIndex + 1) % recital.cuts.length];
    return cuts.map((cut, k) => {
      const nextLead = cuts[k + 1] ? leadOf(cuts[k + 1], room) : after.length ? leadOf(after[0], beatS / after.length) : 0;
      return this.clip(cut, room, room - nextLead + FADE / 2);
    });
  }

  /** One syllable: from its lead before the hit to `body` seconds after it, shortened if it is longer than that. */
  private clip(cut: Cut, room: number, body: number) {
    const buffer = ready.get(this.ctx)?.get(cut.src);
    if (!buffer) return null;
    const lead = leadOf(cut, room);
    const from = Math.max(0, cut.hit - lead);
    const to = cut.next === null ? buffer.duration : cut.next - CLEAR;
    // The silence after the sound is left out first.
    let known = ends.get(buffer);
    if (!known) ends.set(buffer, (known = new Map()));
    if (!known.has(cut.at)) {
      const start = Math.max(0, cut.at - PRE);
      const own = ownEnd(buffer, start, to);
      known.set(cut.at, { own, all: soundEnd(buffer, start, own, 20), clear: soundEnd(buffer, start, own, 10) });
    }
    const ending = known.get(cut.at)!;
    const hard = ending.all - cut.hit > body * HARD_SQUEEZE;
    const end = hard ? ending.clear : ending.all;
    if (end - cut.hit <= body * 1.02) return { buffer, offset: from, lead: cut.hit - from, length: Math.min(ending.own - from, lead + body) };
    // What comes before the hit, and the hit itself, stay at natural speed; the held sound after it is shortened.
    const ratio = Math.min(MAX_SQUEEZE, (end - from) / (lead + body));
    const head = lead + Math.min(0.06, body * 0.35);
    let cache = squeezed.get(this.ctx);
    if (!cache) squeezed.set(this.ctx, (cache = new Map()));
    const key = `${cut.src}|${cut.at}|${ratio.toFixed(3)}|${head.toFixed(3)}`;
    let made = cache.get(key);
    if (!made) {
      const rate = buffer.sampleRate;
      const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c).subarray(Math.round(from * rate), Math.round(end * rate)));
      const out = squeeze(channels, rate, ratio, head);
      made = this.ctx.createBuffer(out.length, out[0].length, rate);
      out.forEach((ch, c) => made!.getChannelData(c).set(ch));
      // Many tempos tried in one visit: start again rather than keep them all.
      if (cache.size > 400) cache.clear();
      cache.set(key, made);
    }
    return { buffer: made, offset: 0, lead: cut.hit - from, length: Math.min(made.duration, lead + body) };
  }

  /** Plays a syllable so that it hits at `hit`. */
  private play(clip: { buffer: AudioBuffer; offset: number; lead: number; length: number }, hit: number, volume: number) {
    const start = hit - clip.lead;
    const end = start + clip.length;
    const at = Math.max(start, this.ctx.currentTime);
    if (end - at <= 0.01) return;
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    source.buffer = clip.buffer;
    source.connect(gain).connect(this.ctx.destination);
    const fade = Math.min(FADE, clip.length / 4);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + FADE_IN);
    gain.gain.setValueAtTime(volume, Math.max(at + FADE_IN, end - fade));
    gain.gain.linearRampToValueAtTime(0, Math.max(at + FADE_IN + 0.001, end));
    source.start(at, clip.offset + at - start, end - at + 0.005);
    const node = { source, gain };
    this.playing.add(node);
    source.onended = () => this.playing.delete(node);
  }

  /** Stops at once (the player was stopped or the tala changed). */
  stop() {
    this.cycle = null;
    this.decided = false;
    const now = this.ctx.currentTime;
    for (const { source, gain } of this.playing) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.05);
      try {
        source.stop(now + 0.06);
      } catch {
        // Not started yet: stopping before its start is fine, but some browsers throw.
      }
    }
    this.playing.clear();
  }
}
