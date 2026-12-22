/**
 * The theka recited aloud (Navaras's own recordings), played under Tatkar along with the tabla; and
 * the Carnatic sollukattu, recited under the mridangam.
 * Each file holds one cycle. The voice is never simply played faster, which would raise its pitch:
 * each beat's syllable starts on its beat at natural speed, and when the beat is shorter than the
 * syllable, the syllable is shortened in time with its pitch kept (WSOLA, below) to fit the beat.
 * A tala can have recordings at several tempos; the one nearest the metronome's beat is used, so
 * the least shortening is needed.
 */
type Theka = {
  src: string;
  /** One beat of the recording, in seconds. */
  beat: number;
  /** Where each beat's syllable starts in the file, in seconds (found from the recording). */
  onsets: number[];
};

/** Each syllable starts this long before its onset, so none of its attack is lost. */
const PRE = 0.02;
/** Each syllable fades in over this long, so it never starts with a click. */
const FADE_IN = 0.006;
/** And fades out over this long at the end of its beat. */
const FADE = 0.02;
/** A syllable is shortened at most this many times; beyond that it is cut at the next beat. */
const MAX_SQUEEZE = 4;
/**
 * Too fast to recite: a beat shorter than this, or a recording that would have to be squeezed more
 * than MOST_SQUEEZE times to keep up. There the voice is left out and the tabla keeps time alone.
 */
const FASTEST_BEAT = 0.2;
const MOST_SQUEEZE = 2.5;

export const THEKAS: Record<string, Theka[]> = {
  Dadra: [{ src: "/sounds/theka/dadra.m4a", beat: 1.115, onsets: [0.05, 1.165, 2.26, 3.395, 4.57, 5.585] }],
  Rupak: [{ src: "/sounds/theka/rupak.m4a", beat: 0.942, onsets: [0.05, 0.955, 1.795, 2.82, 3.66, 4.615, 5.51] }],
  Kaharva: [{ src: "/sounds/theka/kaharva.m4a", beat: 1.093, onsets: [0.05, 1.15, 2.255, 3.41, 4.37, 5.57, 6.69, 7.72] }],
  Jhaptaal: [{ src: "/sounds/theka/jhaptaal.m4a", beat: 0.912, onsets: [0.05, 0.935, 1.865, 2.8, 3.65, 4.64, 5.41, 6.32, 7.285, 8.12] }],
  Ektaal: [{ src: "/sounds/theka/ektaal.m4a", beat: 1.02, onsets: [0.05, 0.97, 1.96, 2.985, 4.03, 4.98, 6.075, 7.145, 8.175, 9.185, 10.23, 11.21] }],
  Chautaal: [{ src: "/sounds/theka/chautaal.m4a", beat: 1.074, onsets: [0.05, 1.115, 2.135, 3.31, 4.385, 5.5, 6.48, 7.51, 8.56, 9.6, 10.67, 11.755] }],
  Deepchandi: [{ src: "/sounds/theka/deepchandi.m4a", beat: 1.14, onsets: [0.05, 1.23, 2.37, 3.435, 4.57, 5.775, 6.915, 8.09, 9.175, 10.315, 11.465, 12.43, 13.525, 14.665] }],
  Dhamaar: [{ src: "/sounds/theka/dhamaar.m4a", beat: 1.24, onsets: [0.05, 1.26, 2.435, 3.61, 4.965, 6.2, 7.44, 8.64, 10.025, 11.22, 12.415, 13.64, 14.805, 16.04] }],
  "Pancham Sawari": [
    { src: "/sounds/theka/pancham-sawari.m4a", beat: 1.142, onsets: [0.05, 1.045, 2.195, 3.41, 4.535, 5.675, 6.785, 7.99, 9.18, 10.345, 11.485, 12.64, 13.755, 14.93, 16.115] },
  ],
  Tilwada: [
    { src: "/sounds/theka/tilwada.m4a", beat: 1.184, onsets: [0.05, 1.375, 2.535, 3.71, 4.88, 6.1, 7.2, 8.345, 9.565, 10.69, 11.805, 12.975, 14.14, 15.2, 16.395, 17.53] },
  ],
  Teentaal: [
    { src: "/sounds/theka/teentaal-vilambit.m4a", beat: 0.92, onsets: [0.05, 1.0, 1.84, 2.765, 3.695, 4.66, 5.61, 6.445, 7.335, 8.37, 9.3, 10.19, 11.08, 12.03, 12.985, 13.82] },
    // Its sam has a soft grace stroke just before it, so the sam itself is at 0.09.
    { src: "/sounds/theka/teentaal-madhya.m4a", beat: 0.5, onsets: [0.09, 0.61, 1.065, 1.535, 2.01, 2.54, 3.075, 3.55, 4.065, 4.595, 5.085, 5.555, 6.06, 6.565, 7.08, 7.565] },
    { src: "/sounds/theka/teentaal-drut.m4a", beat: 0.293, onsets: [0.05, 0.365, 0.645, 0.925, 1.225, 1.545, 1.825, 2.115, 2.39, 2.715, 2.995, 3.29, 3.58, 3.9, 4.19, 4.48] },
  ],
};

/**
 * The Carnatic jatis recited (Navaras's own recordings), one syllable a beat: ta ki ṭa,
 * ta ka dhi mi, ta ka ta ki ṭa, ta ki ṭa ta ka dhi mi, ta ka dhi mi ta ka ta ki ṭa.
 */
const JATI_SOLLU: Record<string, Theka> = {
  Tisra: { src: "/sounds/sollu/tisra.m4a", beat: 0.953, onsets: [1.254, 2.215, 3.16] },
  Chaturasra: { src: "/sounds/sollu/chaturasra.m4a", beat: 0.823, onsets: [0.966, 1.815, 2.584, 3.434] },
  Khanda: { src: "/sounds/sollu/khanda.m4a", beat: 0.883, onsets: [0.51, 1.37, 2.276, 3.155, 4.044] },
  Misra: { src: "/sounds/sollu/misra.m4a", beat: 0.86, onsets: [0.288, 1.17, 2.07, 2.96, 3.77, 4.605, 5.44] },
  Sankirna: { src: "/sounds/sollu/sankirna.m4a", beat: 0.856, onsets: [0.834, 1.67, 2.43, 3.258, 4.2, 5.035, 5.912, 6.86, 7.684] },
};

/** One beat's syllable: its recording, where it starts, and where the recording's next syllable starts (null: the file's end). */
type Cut = { src: string; at: number; next: number | null };
/** A cycle recited, one syllable to each beat, with the beat length it was recited at. */
export type Recital = { beat: number; cuts: Cut[] };

const cutsOf = (t: Theka, count = t.onsets.length): Cut[] => t.onsets.slice(0, count).map((at, i) => ({ src: t.src, at, next: t.onsets[i + 1] ?? null }));
const RECITALS: Record<string, Recital[]> = Object.fromEntries(Object.entries(THEKAS).map(([tala, list]) => [tala, list.map((t) => ({ beat: t.beat, cuts: cutsOf(t) }))]));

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
    const cuts = angas.flatMap((a) => (a === "Laghu" ? cutsOf(own) : cutsOf(four, a === "Druta" ? 2 : 1)));
    const beats = angas.map((a) => (a === "Laghu" ? own.beat : four.beat));
    solluMade.set(key, (made = [{ beat: beats.reduce((x, y) => x + y, 0) / beats.length, cuts }]));
  }
  return made;
}

/** The recital nearest in tempo to a beat of `beatS` seconds. */
const nearest = (list: Recital[], beatS: number) => list.reduce((a, b) => (Math.abs(Math.log(b.beat / beatS)) < Math.abs(Math.log(a.beat / beatS)) ? b : a));

/** Whether a recital plays at a beat of `beatS` seconds, or it is too fast and only the drum plays. */
export const voiceAt = (list: Recital[] | null, beatS: number) => Boolean(list) && beatS >= FASTEST_BEAT && nearest(list!, beatS).beat / beatS <= MOST_SQUEEZE;

/** Whether the recited theka plays at a beat of `beatS` seconds, or it is too fast and only the tabla plays. */
export const thekaVoiceAt = (tala: string, beatS: number) => voiceAt(thekaRecitals(tala), beatS);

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
 */
function squeeze(input: Float32Array[], rate: number, ratio: number): Float32Array[] {
  const n = input[0].length;
  const size = Math.round(rate * 0.03) & ~1;
  const hop = size / 2;
  const tolerance = Math.round(rate * 0.008);
  const outLength = Math.floor(n / ratio);
  const output = input.map(() => new Float32Array(outLength + size));
  const window = new Float32Array(size);
  for (let i = 0; i < size; i++) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size);
  const x = input[0];
  let previous = 0;
  for (let k = 0; k * hop < outLength; k++) {
    let from = Math.min(Math.round(k * hop * ratio), Math.max(0, n - size));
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
 * than a twentieth of the stretch's loudest, plus a short tail. Silence after a syllable needs no
 * shortening, only the syllable itself.
 */
function soundEnd(buffer: AudioBuffer, from: number, to: number) {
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
  while (last > 0 && levels[last] < loudest / 20) last--;
  return Math.min(to, from + (last + 1) * 0.01 + 0.04);
}

/** Where each syllable's sound ends, found once per recording and syllable. */
const ends = new WeakMap<AudioBuffer, Map<number, number>>();

/** Shortened syllables, made once for each recording, beat and amount. */
const squeezed = new WeakMap<AudioContext, Map<string, AudioBuffer>>();

/** Plays a recited theka or sollukattu in step with the metronome, a syllable on each beat. */
export class ThekaPlayer {
  /** The recording for the cycle now playing, picked at its sam (null when too fast to recite). */
  private cycle: Recital | null = null;
  /** Whether that choice has been made yet: it is made at sam, or on the next beat when Tatkar is picked part-way through a cycle. */
  private decided = false;
  private playing = new Set<{ source: AudioBufferSourceNode; gain: GainNode }>();

  constructor(private ctx: AudioContext) {}

  /**
   * Called for every beat as it is scheduled, `time` being when the beat falls. Plays that beat's
   * syllable at its natural speed. Returns false when no recording is ready. `quick` (Gati, where a
   * syllable gets only part of a beat) always recites, shortening each syllable as much as it needs.
   */
  beat(list: Recital[], beatIndex: number, time: number, beatS: number, quick = false): boolean {
    // Decided at each sam, so the voice never drops out part-way through a cycle; on the first beat
    // after the voice is picked, so it joins from that beat's syllable rather than waiting for sam;
    // and on the next beat when the tala changes.
    if (beatIndex === 0 || !this.decided || (this.cycle && !list.includes(this.cycle))) {
      this.cycle = quick || voiceAt(list, beatS) ? nearest(list, beatS) : null;
      this.decided = true;
    }
    const recital = this.cycle;
    const cut = recital?.cuts[beatIndex];
    const buffer = cut && ready.get(this.ctx)?.get(cut.src);
    if (!recital || !cut || !buffer || !list.includes(recital)) return false;
    // From just before this syllable to just before the next one (the last runs to the end of the file).
    const from = cut.at - PRE;
    const to = Math.min(buffer.duration, (cut.next ?? buffer.duration + PRE) - PRE);
    // A syllable whose sound runs past the beat is shortened to fit it, keeping its pitch (in steps of
    // 5%, so each shortened syllable is made once). The silence after the sound is left out first.
    let known = ends.get(buffer);
    if (!known) ends.set(buffer, (known = new Map()));
    if (!known.has(cut.at)) known.set(cut.at, soundEnd(buffer, from, to));
    const sounding = known.get(cut.at)! - from;
    const ratio = sounding > beatS * 1.02 ? Math.min(MAX_SQUEEZE, Math.ceil((sounding / beatS) * 20) / 20) : 1;
    let clip = buffer;
    let offset = from;
    if (ratio > 1) {
      let cache = squeezed.get(this.ctx);
      if (!cache) squeezed.set(this.ctx, (cache = new Map()));
      const key = `${cut.src}|${cut.at}|${ratio}`;
      let made = cache.get(key);
      if (!made) {
        const rate = buffer.sampleRate;
        const a = Math.round(from * rate);
        const b = Math.round((from + sounding) * rate);
        const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c).subarray(a, b));
        const out = squeeze(channels, rate, ratio);
        made = this.ctx.createBuffer(out.length, out[0].length, rate);
        out.forEach((ch, c) => made!.getChannelData(c).set(ch));
        cache.set(key, made);
      }
      clip = made;
      offset = 0;
    }
    // It plays until the next beat, or its own end (before the recording's next syllable) if that comes first.
    const length = Math.min(ratio > 1 ? clip.duration : to - from, beatS);
    let at = time - PRE;
    const late = this.ctx.currentTime - at;
    if (late > 0) {
      at += late;
      offset += late;
    }
    const end = time - PRE + length;
    if (end - at <= 0.01) return true;
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    source.buffer = clip;
    source.connect(gain).connect(this.ctx.destination);
    const fade = Math.min(FADE, length / 4);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(1, at + FADE_IN);
    gain.gain.setValueAtTime(1, Math.max(at + FADE_IN, end - fade));
    gain.gain.linearRampToValueAtTime(0, end);
    source.start(at, offset, end - at + 0.005);
    const node = { source, gain };
    this.playing.add(node);
    source.onended = () => this.playing.delete(node);
    return true;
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
