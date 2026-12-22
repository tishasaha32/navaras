/**
 * The theka recited aloud (Navaras's own recordings), played under Tatkar along with the tabla.
 * Each file holds one cycle. The voice is never sped up or slowed down, which would change its
 * pitch: instead each beat's syllable is played at its natural speed, starting on its beat, and
 * cut off gently at the next beat when the tempo is faster than the recording. A tala can have
 * recordings at several tempos; the one nearest the metronome's beat is used, so the least is cut.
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
/** A syllable cut short at the next beat fades out over this long. */
const FADE = 0.03;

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

/** The recording nearest in tempo to a beat of `beatS` seconds. */
const nearest = (list: Theka[], beatS: number) => list.reduce((a, b) => (Math.abs(Math.log(b.beat / beatS)) < Math.abs(Math.log(a.beat / beatS)) ? b : a));

/** The tempo a tala's slowest recording was played at, rounded to whole beats a minute. */
export const thekaBpm = (tala: string) => {
  const list = THEKAS[tala];
  return list ? Math.round(60 / list[0].beat) : null;
};

const buffers = new WeakMap<AudioContext, Map<string, Promise<AudioBuffer | null>>>();
/** Recordings already decoded, for the scheduler, which can't wait. */
const ready = new WeakMap<AudioContext, Map<string, AudioBuffer>>();

/** Loads a tala's recordings once per audio context; a file that fails to load is skipped. */
export async function loadTheka(ctx: AudioContext, tala: string): Promise<void> {
  let cache = buffers.get(ctx);
  if (!cache) buffers.set(ctx, (cache = new Map()));
  await Promise.all(
    (THEKAS[tala] ?? []).map((t) => {
      let job = cache.get(t.src);
      if (!job) {
        job = fetch(t.src)
          .then(async (res) => (res.ok ? ctx.decodeAudioData(await res.arrayBuffer()) : null))
          .catch(() => null)
          .then((buffer) => {
            if (buffer) {
              if (!ready.has(ctx)) ready.set(ctx, new Map());
              ready.get(ctx)!.set(t.src, buffer);
            }
            return buffer;
          });
        cache.set(t.src, job);
      }
      return job;
    }),
  );
}

/** Plays a tala's recited theka in step with the metronome, a syllable on each beat. */
export class ThekaPlayer {
  /** The recording for the cycle now playing, picked at its sam. */
  private cycle: Theka | null = null;
  private playing = new Set<{ source: AudioBufferSourceNode; gain: GainNode }>();

  constructor(private ctx: AudioContext) {}

  /**
   * Called for every beat as it is scheduled, `time` being when the beat falls. Plays that beat's
   * syllable at its natural speed. Returns false when no recording is ready.
   */
  beat(tala: string, beatIndex: number, time: number, beatS: number): boolean {
    const list = THEKAS[tala];
    if (!list) return false;
    if (beatIndex === 0) this.cycle = nearest(list, beatS);
    const theka = this.cycle;
    const buffer = theka && ready.get(this.ctx)?.get(theka.src);
    if (!theka || !buffer || !list.includes(theka)) return false;
    const onset = theka.onsets[beatIndex];
    if (onset === undefined) return false;
    // From just before this syllable to just before the next one (the last runs to the end of the file).
    const from = onset - PRE;
    const to = Math.min(buffer.duration, (theka.onsets[beatIndex + 1] ?? buffer.duration + PRE) - PRE);
    // Faster than the recording, the syllable is cut where the next beat's begins.
    const length = Math.min(to - from, beatS);
    let at = time - PRE;
    let offset = from;
    const late = this.ctx.currentTime - at;
    if (late > 0) {
      at += late;
      offset += late;
    }
    if (length - (offset - from) <= 0.01) return true;
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    source.buffer = buffer;
    source.connect(gain).connect(this.ctx.destination);
    const end = time - PRE + length;
    const fade = Math.min(FADE, length / 3);
    gain.gain.setValueAtTime(1, at);
    gain.gain.setValueAtTime(1, Math.max(at, end - fade));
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
