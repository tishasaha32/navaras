/**
 * Abhyas, the learner's practice journal: one entry per practice session.
 * Shared by the page (components/abhyas) and the API that stores entries (app/api/abhyas).
 */

export const ABHYAS_PATH = "/abhyas";

export const FEELINGS = ["Tough", "Okay", "Good", "Great", "Wonderful"] as const;

export type Entry = {
  id: string;
  /** The day practised, as YYYY-MM-DD in the learner's own time zone. */
  date: string;
  minutes: number;
  /** 1 (tough) to 5 (wonderful). Older entries may have 0. */
  feel: number;
  /** What the dancer practised, in their own words. */
  notes: string;
  /** What to work on next time. */
  next: string;
  created: number;
  updated: number;
};

export type EntryInput = Omit<Entry, "id" | "created" | "updated">;

export const LIMITS = { notes: 4000, next: 1000, minutes: 600 };
/** Most entries kept per learner; plenty for years of daily practice. */
export const MAX_ENTRIES = 3000;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v: unknown, min: number, max: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
};

/** Cleans what the page sent, or returns a message saying what's wrong. */
export function cleanEntry(raw: unknown): EntryInput | string {
  if (!raw || typeof raw !== "object") return "Nothing to save.";
  const r = raw as Record<string, unknown>;
  const date = typeof r.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : "";
  if (!date || Number.isNaN(Date.parse(date))) return "Choose the day you practised.";
  const minutes = int(r.minutes, 0, LIMITS.minutes);
  if (minutes < 1) return "Add how many minutes you practised.";
  const notes = str(r.notes, LIMITS.notes);
  if (!notes) return "Write what you practised today.";
  const feel = int(r.feel, 0, 5);
  if (feel < 1) return "Choose how your practice went.";
  const next = str(r.next, LIMITS.next);
  if (!next) return "Write what to work on next time.";
  return {
    date,
    minutes,
    feel,
    notes,
    next,
  };
}

/** Today as YYYY-MM-DD in the browser's time zone. */
export function today(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** The day before or after a YYYY-MM-DD date. */
export function shift(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  return today(new Date(y, m - 1, d + days));
}

/** Minutes practised on each day. */
export function byDay(entries: Entry[]) {
  const days = new Map<string, number>();
  for (const e of entries) days.set(e.date, (days.get(e.date) ?? 0) + e.minutes);
  return days;
}

export function journalStats(entries: Entry[], now = today()) {
  const days = byDay(entries);
  // A streak still counts if today hasn't been practised yet.
  let streak = 0;
  for (let d = days.has(now) ? now : shift(now, -1); days.has(d); d = shift(d, -1)) streak++;
  let best = 0;
  let run = 0;
  let prev = "";
  for (const d of [...days.keys()].sort()) {
    run = prev && shift(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  // The week starts on Monday.
  const [y, m, dd] = now.split("-").map(Number);
  const weekStart = shift(now, -((new Date(y, m - 1, dd).getDay() + 6) % 7));
  const week = entries.filter((e) => e.date >= weekStart && e.date <= now).reduce((a, e) => a + e.minutes, 0);
  const total = entries.reduce((a, e) => a + e.minutes, 0);
  return { streak, best, week, total, sessions: entries.length, days: days.size };
}

/** "1 h 20 min", "45 min". */
export function duration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
}
