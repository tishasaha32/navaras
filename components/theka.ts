/**
 * Recorded tabla thekas, played under Tatkar. Each file holds one cycle, cut so its sam falls
 * LEAD seconds in, then a short ring-out. A tala can have recordings at several tempos; the one
 * nearest the metronome's beat is used, sped up or slowed to fit, so the pitch moves least.
 */
type Theka = {
  src: string;
  /** One beat of the recording, in seconds. */
  beat: number;
  /** Where its sam stroke falls, when not at LEAD (a soft grace stroke can come just before). */
  sam?: number;
};

const LEAD = 0.05;
/** How long the end of one cycle rings on under the next one's sam. */
const RING = 0.4;

export const THEKAS: Record<string, Theka[]> = {
  Dadra: [{ src: "/sounds/theka/dadra.m4a", beat: 1.115 }],
  Kaharva: [{ src: "/sounds/theka/kaharva.m4a", beat: 1.093 }],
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

  /** Lets the cycle playing at `time` ring out briefly, then stops it. */
  private fadeOut(time: number) {
    const was = this.current;
    if (!was) return;
    this.current = null;
    const at = Math.max(time, this.ctx.currentTime);
    was.gain.gain.setValueAtTime(1, at);
    was.gain.gain.linearRampToValueAtTime(0, at + RING);
    was.source.stop(at + RING + 0.05);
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
