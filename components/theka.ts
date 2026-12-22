/**
 * The theka recited aloud (Navaras's own recordings), played under Tatkar along with the tabla.
 * Each file holds one cycle, cut so its sam falls LEAD seconds in. The Teentaal ones are cut just
 * before the next cycle's dha, so the recitation never runs into the metronome's sam. A tala can
 * have recordings at several tempos; the one nearest the metronome's beat is used, sped up or
 * slowed to fit, so the pitch moves least.
 */
type Theka = {
  src: string;
  /** One beat of the recording, in seconds. */
  beat: number;
  /** Where its sam stroke falls, when not at LEAD (a soft grace stroke can come just before). */
  sam?: number;
};

const LEAD = 0.05;
/**
 * The old cycle fades out over this long just before the new one's sam, in case its recording runs
 * on into the next cycle: only one dha is heard there.
 */
const FADE = 0.05;

export const THEKAS: Record<string, Theka[]> = {
  Dadra: [{ src: "/sounds/theka/dadra.m4a", beat: 1.115 }],
  Rupak: [{ src: "/sounds/theka/rupak.m4a", beat: 0.942 }],
  Kaharva: [{ src: "/sounds/theka/kaharva.m4a", beat: 1.093 }],
  Jhaptaal: [{ src: "/sounds/theka/jhaptaal.m4a", beat: 0.912 }],
  Ektaal: [{ src: "/sounds/theka/ektaal.m4a", beat: 1.02 }],
  Chautaal: [{ src: "/sounds/theka/chautaal.m4a", beat: 1.074 }],
  Deepchandi: [{ src: "/sounds/theka/deepchandi.m4a", beat: 1.14 }],
  Dhamaar: [{ src: "/sounds/theka/dhamaar.m4a", beat: 1.24 }],
  "Pancham Sawari": [{ src: "/sounds/theka/pancham-sawari.m4a", beat: 1.142 }],
  Tilwada: [{ src: "/sounds/theka/tilwada.m4a", beat: 1.184 }],
  Teentaal: [
    { src: "/sounds/theka/teentaal-vilambit.m4a", beat: 0.92 },
    { src: "/sounds/theka/teentaal-madhya.m4a", beat: 0.5, sam: 0.09 },
    { src: "/sounds/theka/teentaal-drut.m4a", beat: 0.293 },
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

/** Plays a tala's theka in step with the metronome, one cycle at a time. */
export class ThekaPlayer {
  private current: { source: AudioBufferSourceNode; gain: GainNode; theka: Theka } | null = null;

  constructor(private ctx: AudioContext) {}

  /**
   * Called for every beat as it is scheduled. On sam a new cycle starts; on every beat the speed
   * is set so the recording's next beat lands on the metronome's next beat, even as the tempo changes.
   * Returns false when no recording is ready, so the caller can sound the beat another way.
   */
  beat(tala: string, beatIndex: number, time: number, beatS: number): boolean {
    const list = THEKAS[tala];
    if (!list) return false;
    if (beatIndex === 0) {
      const theka = nearest(list, beatS);
      const buffer = ready.get(this.ctx)?.get(theka.src);
      this.fadeOut(time);
      if (!buffer) return false;
      const source = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      source.buffer = buffer;
      source.playbackRate.setValueAtTime(theka.beat / beatS, time);
      source.connect(gain).connect(this.ctx.destination);
      source.start(time, theka.sam ?? LEAD);
      this.current = { source, gain, theka };
      return true;
    }
    if (!this.current) return false;
    this.current.source.playbackRate.setValueAtTime(this.current.theka.beat / beatS, time);
    return true;
  }

  /** Fades out the cycle playing now so it is silent by `time`, the next sam, then stops it. */
  private fadeOut(time: number) {
    const was = this.current;
    if (!was) return;
    this.current = null;
    const from = Math.max(time - FADE, this.ctx.currentTime);
    was.gain.gain.setValueAtTime(1, from);
    was.gain.gain.linearRampToValueAtTime(0, Math.max(time, from + 0.01));
    was.source.stop(Math.max(time, from + 0.01) + 0.02);
  }

  /** Stops at once (the player was stopped or the tala changed). */
  stop() {
    const was = this.current;
    this.current = null;
    if (!was) return;
    const now = this.ctx.currentTime;
    was.gain.gain.cancelScheduledValues(now);
    was.gain.gain.setValueAtTime(was.gain.gain.value, now);
    was.gain.gain.linearRampToValueAtTime(0, now + 0.08);
    was.source.stop(now + 0.1);
  }
}
