"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loginHref } from "@/components/hub/HubBar";
import { useLearner } from "@/components/hub/LearnerProvider";
import { Toran } from "@/components/ui";
import { abhyas } from "@/lib/learner/abhyas-client";
import { ABHYAS_PATH, FEELINGS, byDay, duration, shift, today, type Entry, type EntryInput } from "@/lib/learner/journal";

const MINUTES = [15, 30, 45, 60, 90];

const blank = (): EntryInput => ({ date: today(), minutes: 30, feel: 0, notes: "", next: "" });

const dateOf = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const monthName = (s: string) => dateOf(s).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const longDate = (s: string) => dateOf(s).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** The journal page: what the learner practised, day by day. */
export default function Abhyas() {
  const { ready, learner } = useLearner();
  const params = useSearchParams();
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState<{ id: string | null; draft: EntryInput } | null>(null);
  const [toDelete, setToDelete] = useState<Entry | null>(null);
  /** The days being looked at: the cards, the chart and the list all follow it. */
  const [range, setRangeState] = useState<Range>(() => preset("7"));
  /** How many of the range's entries the list shows; View more adds another page. */
  const [count, setCount] = useState(PAGE);
  const setRange = (r: Range) => {
    setRangeState(r);
    setCount(PAGE);
  };
  const prefilled = useRef(false);

  const load = useCallback(() => {
    setLoadError("");
    abhyas
      .list()
      .then(setEntries)
      .catch((e: Error) => setLoadError(e.message));
  }, []);

  useEffect(() => {
    if (learner) load();
    else setEntries(null);
  }, [learner, load]);

  // Coming from the metronome: open a new entry with its time, tala and tempo filled in.
  useEffect(() => {
    if (!learner || prefilled.current || !params.get("new")) return;
    prefilled.current = true;
    const draft = blank();
    const tala = (params.get("tala") ?? "").slice(0, 80);
    const bpm = Math.round(Number(params.get("bpm")) || 0);
    if (tala) draft.notes = `${tala} with the metronome${bpm > 0 && bpm <= 400 ? ` at ${bpm} beats a minute` : ""}. `;
    const mins = Math.round(Number(params.get("minutes")) || 0);
    if (mins > 0) draft.minutes = Math.min(600, mins);
    setEditing({ id: null, draft });
  }, [learner, params]);

  if (!ready) return <section className="hero-section" style={{ minHeight: 600 }} aria-busy="true" />;

  if (!learner) {
    return (
      <section className="hero-section" style={{ padding: "clamp(64px, 10vw, 104px) clamp(16px, 5vw, 32px)" }}>
        <Toran />
        <div className="container section-head" style={{ gap: 18 }}>
          <p className="eyebrow">Abhyas · अभ्यास</p>
          <h1 className="display" style={{ fontSize: "clamp(34px, 4vw, 52px)" }}>
            Your practice journal
          </h1>
          <p className="muted" style={{ fontSize: 17, maxWidth: 580 }}>
            For every dancer, in any style. Write down what you practised each day, how it went and what to work on next, and watch your streak
            grow. It’s free, and only you can see it.
          </p>
          <div className="btn-row" style={{ justifyContent: "center" }}>
            <Link href={loginHref(`${ABHYAS_PATH}${params.toString() ? `?${params}` : ""}`)} className="btn btn--primary">
              Log in to start
            </Link>
            <Link href="/tala-metronome" className="btn btn--outline">
              Open the metronome
            </Link>
          </div>
          <SamplePreview />
        </div>
      </section>
    );
  }

  const list = entries ?? [];
  const lastNext = list.find((e) => e.next)?.next;
  const inRange = list.filter((e) => e.date >= range.from && e.date <= range.to);
  const stats = rangeStats(inRange, range);
  // Months are totalled over the whole range, but only the first `count` entries are listed.
  const months: { name: string; items: Entry[]; all: Entry[] }[] = [];
  inRange.forEach((e, i) => {
    const name = monthName(e.date);
    if (months[months.length - 1]?.name !== name) months.push({ name, items: [], all: [] });
    const m = months[months.length - 1];
    m.all.push(e);
    if (i < count) m.items.push(e);
  });

  /** A new entry, on the given day or else the latest day not noted yet (one entry a day). */
  const startNew = (date?: string) => {
    const taken = new Set(list.map((e) => e.date));
    setEditing({ id: null, draft: { ...blank(), date: date && !taken.has(date) ? date : freeDay(taken) } });
  };
  const saved = (e: Entry) => {
    setEntries((prev) => {
      const rest = (prev ?? []).filter((x) => x.id !== e.id);
      return [...rest, e].sort((a, b) => (a.date === b.date ? b.created - a.created : a.date < b.date ? 1 : -1));
    });
    setEditing(null);
  };
  const deleted = (id: string) => {
    setEntries((prev) => (prev ?? []).filter((x) => x.id !== id));
    setToDelete(null);
    // An entry deleted while open in the form closes the form too.
    setEditing((ed) => (ed?.id === id ? null : ed));
  };

  return (
    <>
      <section className="hero-section" style={{ padding: "clamp(56px, 9vw, 88px) clamp(16px, 5vw, 32px) 28px" }}>
        <Toran />
        <div className="container" style={{ display: "flex", flexDirection: "column", gap: 26 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "flex-end", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span className="eyebrow">Abhyas · अभ्यास</span>
              <h1 className="display" style={{ fontSize: "clamp(36px, 4.2vw, 54px)" }}>
                My practice journal
              </h1>
              <span className="muted" style={{ fontSize: 17 }}>
                {list.length ? "Every session you’ve noted, newest first." : "Note what you practised today, and come back tomorrow."}
              </span>
            </div>
            <div className="btn-row">
              <button type="button" className="btn btn--primary" onClick={() => startNew()} disabled={!entries}>
                + Add practice
              </button>
            </div>
          </div>

          <div className="abh-top" data-loading={!entries || undefined} aria-busy={!entries}>
            <div className="abh-stats">
              <Stat
                label="Day streak"
                value={`${stats.streak} ${stats.streak === 1 ? "day" : "days"}`}
                sub={stats.bestDay ? `Best day: ${dayMonth(stats.bestDay)} · ${duration(stats.bestMins)}` : "No practice in these days"}
                hot={stats.streak > 0}
              />
              <Stat label={rangeLabel(range)} value={`${stats.days} of ${stats.span}`} sub={`${stats.span === 1 ? "Day" : "Days"} practised`} />
              <Stat
                label="Total time"
                value={duration(stats.total)}
                sub={!stats.days ? "Nothing noted yet" : stats.span === 1 ? "Practised on this day" : `About ${duration(Math.round(stats.total / stats.days))} a practice day`}
              />
              <Stat label="Sessions" value={String(stats.sessions)} sub={sessionsSub(range)} />
            </div>
            <Practice entries={list} range={range} onRange={setRange} />
          </div>

          {lastNext && !editing && (
            <div className="abh-next">
              <span className="label" style={{ color: "var(--gold-soft)" }}>
                Last time you said, work on
              </span>
              <p>{lastNext}</p>
            </div>
          )}
        </div>
      </section>

      <section className="container abh-body">
        {editing && (
          <EntryForm
            key={editing.id ?? "new"}
            id={editing.id}
            initial={editing.draft}
            onCancel={() => setEditing(null)}
            onSaved={saved}
            entryOn={(date) => list.find((e) => e.date === date)}
            onOpen={(e) => setEditing({ id: e.id, draft: e })}
          />
        )}

        {loadError ? (
          <div className="ml-panel" role="alert" style={{ alignItems: "flex-start" }}>
            <strong>{loadError}</strong>
            <button type="button" className="btn btn--outline btn--sm" onClick={load}>
              Try again
            </button>
          </div>
        ) : !entries ? (
          <div className="abh-list" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="abh-entry abh-entry--skel" />
            ))}
          </div>
        ) : !list.length ? (
          !editing && (
            <div className="abh-empty">
              <h2 className="display">Your first entry</h2>
              <p className="muted">Write down what you practised today, even if it was only ten minutes of footwork. Small, steady practice is what Abhyas means.</p>
              <button type="button" className="btn btn--primary" onClick={() => startNew()}>
                + Add today’s practice
              </button>
            </div>
          )
        ) : (
          <>
            {!inRange.length && !editing && (
              <div className="abh-empty abh-empty--small">
                <p className="muted">No practice noted {range.from === range.to ? "on this day" : "in these days"}.</p>
                <button type="button" className="btn btn--primary btn--sm" onClick={() => startNew(range.from === range.to ? range.from : undefined)}>
                  + Add practice
                </button>
              </div>
            )}
            {months.map((m) => (
              <div key={m.name} className="abh-month">
                <h2 className="abh-month__head">
                  <span>{m.name}</span>
                  <span className="muted">
                    {m.all.length} {m.all.length === 1 ? "session" : "sessions"} · {duration(m.all.reduce((a, e) => a + e.minutes, 0))}
                  </span>
                </h2>
                <div className="abh-list">
                  {m.items.map((e) => (
                    <EntryCard key={e.id} e={e} onEdit={() => setEditing({ id: e.id, draft: e })} onDelete={() => setToDelete(e)} />
                  ))}
                </div>
              </div>
            ))}
            {inRange.length > count && (
              <div className="abh-more">
                <span className="muted">
                  Showing {count} of {inRange.length} entries
                </span>
                <button type="button" className="btn btn--outline" onClick={() => setCount((c) => c + PAGE)}>
                  View more
                </button>
              </div>
            )}
          </>
        )}
      </section>
      {toDelete && <ConfirmDelete key={toDelete.id} entry={toDelete} onClose={() => setToDelete(null)} onDeleted={deleted} />}
    </>
  );
}

function Stat({ label, value, sub, hot }: { label: string; value: string; sub: string; hot?: boolean }) {
  return (
    <div className="ml-stat abh-stat" data-hot={hot || undefined}>
      <span className="label">{label}</span>
      <strong className="abh-stat__value">{value}</strong>
      <span className="muted" style={{ fontSize: 13 }}>
        {sub}
      </span>
    </div>
  );
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const short = (mins: number) => duration(mins).replace(" min", "m").replace(" h", "h");
const level = (m: number) => (m === 0 ? 0 : m < 20 ? 1 : m < 45 ? 2 : m < 90 ? 3 : 4);

/** A span of days, both ends included, as YYYY-MM-DD. */
type Range = { from: string; to: string };

/** Entries listed at first, and added by each View more. */
const PAGE = 5;

const PRESETS = [
  { id: "1", label: "Today", days: 1 },
  { id: "7", label: "Last 7 days", days: 7 },
  { id: "10", label: "Last 10 days", days: 10 },
  { id: "30", label: "Last month", days: 30 },
] as const;

/** The last N days ending today. "Last month" is the last 30 days. */
function preset(id: (typeof PRESETS)[number]["id"]): Range {
  const now = today();
  const days = PRESETS.find((p) => p.id === id)!.days;
  return { from: shift(now, 1 - days), to: now };
}

const daysIn = (r: Range) => {
  const out: string[] = [];
  for (let d = r.from; d <= r.to && out.length < 400; d = shift(d, 1)) out.push(d);
  return out;
};

const dayMonth = (s: string) => dateOf(s).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
/** The preset a range matches, if any. */
function presetOf(r: Range) {
  return PRESETS.find((p) => {
    const x = preset(p.id);
    return x.from === r.from && x.to === r.to;
  });
}

/** "Last 7 days", "Today", or the dates of a range picked by hand. */
function rangeLabel(r: Range) {
  const p = presetOf(r);
  if (p) return p.label;
  return r.from === r.to ? dayMonth(r.from) : `${dayMonth(r.from)} – ${dayMonth(r.to)}`;
}

function sessionsSub(r: Range) {
  const p = presetOf(r);
  if (p?.id === "1") return "Entries today";
  if (p) return `Entries in the ${p.label.toLowerCase()}`;
  return r.from === r.to ? "Entries on this day" : "Entries in these days";
}

/** The cards' numbers for the entries in a range. */
function rangeStats(entries: Entry[], r: Range) {
  const days = byDay(entries);
  const span = daysIn(r);
  let streak = 0;
  let run = 0;
  for (const d of span) {
    run = days.has(d) ? run + 1 : 0;
    streak = Math.max(streak, run);
  }
  let bestDay = "";
  let bestMins = 0;
  for (const [d, m] of days) {
    if (m > bestMins || (m === bestMins && d > bestDay)) {
      bestDay = d;
      bestMins = m;
    }
  }
  return {
    streak,
    bestDay,
    bestMins,
    span: span.length,
    days: days.size,
    total: entries.reduce((a, e) => a + e.minutes, 0),
    sessions: entries.length,
  };
}

/**
 * The learner's practice over a span of days: pick Today, the last 7 or 10 days, the last month,
 * or any From and To dates, then see it as bars or on a calendar (where a tap on two days picks the span).
 */
function Practice({ entries, range: r, onRange }: { entries: Entry[]; range: Range; onRange: (r: Range) => void }) {
  const now = today();
  const [view, setView] = useState<"bars" | "month">("bars");
  const days = byDay(entries);
  const span = daysIn(r);
  const mins = span.map((d) => days.get(d) ?? 0);
  const active = presetOf(r)?.id;

  const setFrom = (from: string) => from && onRange({ from: from > now ? now : from, to: from > r.to ? from : r.to });
  const setTo = (to: string) => to && onRange({ from: to < r.from ? to : r.from, to: to > now ? now : to });

  return (
    <div className="abh-week">
      <div className="abh-range" role="group" aria-label="Days to show">
        {PRESETS.map((p) => (
          <button key={p.id} type="button" className="abh-range__chip" aria-pressed={active === p.id} onClick={() => onRange(preset(p.id))}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="abh-range__dates">
        <label>
          From
          <input type="date" value={r.from} max={now} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <span aria-hidden="true">→</span>
        <label>
          To
          <input type="date" value={r.to} max={now} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>

      <div className="abh-week__head">
        <span className="abh-week__sum">
          {mins.filter(Boolean).length} of {span.length} {span.length === 1 ? "day" : "days"} · {duration(mins.reduce((a, m) => a + m, 0))}
        </span>
        <div className="abh-week__tabs" role="tablist" aria-label="Practice view">
          <button type="button" role="tab" aria-selected={view === "bars"} onClick={() => setView("bars")}>
            Bars
          </button>
          <button type="button" role="tab" aria-selected={view === "month"} onClick={() => setView("month")}>
            Calendar
          </button>
        </div>
      </div>

      {view === "bars" ? (
        span.length > 31 ? (
          <p className="abh-week__note">
            That’s {span.length} days, too many to show as bars.{" "}
            <button type="button" onClick={() => setView("month")}>
              See them on the calendar
            </button>
          </p>
        ) : (
          <Bars span={span} days={days} now={now} onPick={(d) => onRange({ from: d, to: d })} />
        )
      ) : (
        <MonthGrid range={r} days={days} now={now} onRange={onRange} />
      )}
    </div>
  );
}

function Bars({ span, days, now, onPick }: { span: string[]; days: Map<string, number>; now: string; onPick: (d: string) => void }) {
  const most = Math.max(60, ...span.map((d) => days.get(d) ?? 0));
  const many = span.length > 10;
  return (
    <ol className="abh-week__days" data-many={many || undefined} style={{ gridTemplateColumns: `repeat(${span.length}, minmax(0, 1fr))` }}>
      {span.map((date) => {
        const mins = days.get(date) ?? 0;
        const day = dateOf(date);
        return (
          <li key={date} data-today={date === now || undefined}>
            <button type="button" onClick={() => onPick(date)} aria-label={`${longDate(date)}: ${mins ? duration(mins) : "no practice"}`}>
              <span className="abh-week__tip" aria-hidden="true">
                {mins ? duration(mins) : "No practice"}
                <small>{dateOf(date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</small>
              </span>
              <span className="abh-week__track" aria-hidden="true">
                <span className="abh-week__bar" style={{ height: mins ? `${Math.max(10, (mins / most) * 100)}%` : 0 }} />
              </span>
              <span className="abh-week__day" aria-hidden="true">
                {!many && <b>{day.toLocaleDateString("en-IN", { weekday: "short" })}</b>}
                {day.getDate()}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** "2026-12" → the month before or after. */
function addMonth(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** A month at a time. The first tap picks the start day, the second the end day. */
function MonthGrid({ range, days, now, onRange }: { range: Range; days: Map<string, number>; now: string; onRange: (r: Range) => void }) {
  const [month, setMonth] = useState(range.to.slice(0, 7));
  const [start, setStart] = useState<string | null>(null);
  /** Set while a tap here changes the range, so the month stays where the learner is looking. */
  const tapped = useRef(false);
  // A range picked with the presets or the From/To boxes turns to the month it ends in.
  useEffect(() => {
    if (tapped.current) tapped.current = false;
    else {
      setStart(null);
      setMonth(range.to.slice(0, 7));
    }
  }, [range.from, range.to]);
  const [y, m] = month.split("-").map(Number);
  const count = new Date(y, m, 0).getDate();
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const cells: (string | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  const name = new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  const tap = (date: string) => {
    tapped.current = true;
    if (!start) {
      setStart(date);
      onRange({ from: date, to: date });
    } else {
      onRange(date < start ? { from: date, to: start } : { from: start, to: date });
      setStart(null);
    }
  };

  return (
    <div className="abh-cal">
      <div className="abh-month-nav">
        <button type="button" onClick={() => setMonth(addMonth(month, -1))} aria-label="Previous month">
          ‹
        </button>
        <b>{name}</b>
        <button type="button" onClick={() => setMonth(addMonth(month, 1))} disabled={month >= now.slice(0, 7)} aria-label="Next month">
          ›
        </button>
      </div>
      <p className="abh-cal__hint" aria-live="polite">
        {start ? `Now tap the end day (start: ${dayMonth(start)})` : "Tap a start day, then an end day"}
      </p>
      <div className="abh-cal__head" aria-hidden="true">
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="abh-cal__grid">
        {cells.map((date, i) => {
          if (!date) return <span key={`x${i}`} />;
          const mins = days.get(date) ?? 0;
          const inRange = date >= range.from && date <= range.to;
          return (
            <button
              key={date}
              type="button"
              className="abh-cal__day"
              data-level={level(mins)}
              data-today={date === now || undefined}
              data-range={inRange ? (date === range.from && date === range.to ? "one" : date === range.from ? "start" : date === range.to ? "end" : "in") : undefined}
              aria-pressed={inRange}
              disabled={date > now}
              onClick={() => tap(date)}
              aria-label={`${longDate(date)}: ${mins ? duration(mins) : "no practice"}`}
            >
              <span>{Number(date.slice(8))}</span>
              {mins > 0 && <small>{short(mins)}</small>}
            </button>
          );
        })}
      </div>
      <div className="abh-cal__key" aria-hidden="true">
        Less
        {[1, 2, 3, 4].map((l) => (
          <i key={l} data-level={l} />
        ))}
        More
      </div>
    </div>
  );
}

function EntryCard({ e, onEdit, onDelete }: { e: Entry; onEdit?: () => void; onDelete?: () => void }) {
  const d = dateOf(e.date);
  return (
    <article className="abh-entry">
      <div className="abh-entry__date" title={longDate(e.date)}>
        <strong>{d.getDate()}</strong>
        <span>{d.toLocaleDateString("en-IN", { weekday: "short" })}</span>
      </div>
      <div className="abh-entry__main">
        <div className="abh-entry__meta">
          <span className="abh-badge abh-badge--time">{duration(e.minutes)}</span>
          {e.feel > 0 && (
            <span className="abh-badge" data-feel={e.feel}>
              {FEELINGS[e.feel - 1]}
            </span>
          )}
        </div>
        {e.notes && <p className="abh-entry__notes">{e.notes}</p>}
        {e.next && (
          <p className="abh-entry__nextline">
            <span>Next time:</span> {e.next}
          </p>
        )}
      </div>
      {onEdit && onDelete && (
        <div className="abh-entry__actions">
          <button type="button" className="btn btn--outline btn--sm abh-entry__edit" onClick={onEdit} aria-label={`Edit the entry for ${longDate(e.date)}`}>
            Edit
          </button>
          <button type="button" className="btn btn--sm abh-entry__del" onClick={onDelete} aria-label={`Delete the entry for ${longDate(e.date)}`}>
            Delete
          </button>
        </div>
      )}
    </article>
  );
}

/** The latest day, from today back, that isn't in `taken`. */
function freeDay(taken: Set<string>) {
  let day = today();
  for (let i = 0; i < 400 && taken.has(day); i++) day = shift(day, -1);
  return day;
}

/**
 * The form's day: a calendar where days already noted (and days still to come) can't be picked,
 * since the journal keeps one entry a day.
 */
function DayPicker({ value, isTaken, onChange }: { value: string; isTaken: (date: string) => boolean; onChange: (date: string) => void }) {
  const now = today();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(value.slice(0, 7));
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const [y, m] = month.split("-").map(Number);
  const count = new Date(y, m, 0).getDate();
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const cells: (string | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];

  return (
    <div className="abh-daypick" ref={box}>
      <button
        type="button"
        className="abh-daypick__btn"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby="abh-day abh-day-value"
        onClick={() => {
          setMonth(value.slice(0, 7));
          setOpen((o) => !o);
        }}
      >
        <span id="abh-day-value">{longDate(value)}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="abh-daypick__pop" role="dialog" aria-label="Choose the day">
          <div className="abh-month-nav">
            <button type="button" onClick={() => setMonth(addMonth(month, -1))} aria-label="Previous month">
              ‹
            </button>
            <b>{new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</b>
            <button type="button" onClick={() => setMonth(addMonth(month, 1))} disabled={month >= now.slice(0, 7)} aria-label="Next month">
              ›
            </button>
          </div>
          <div className="abh-cal__head" aria-hidden="true">
            {WEEKDAYS.map((d) => (
              <span key={d}>{d.slice(0, 2)}</span>
            ))}
          </div>
          <div className="abh-daypick__grid">
            {cells.map((date, i) => {
              if (!date) return <span key={`x${i}`} />;
              const taken = isTaken(date);
              return (
                <button
                  key={date}
                  type="button"
                  className="abh-daypick__day"
                  data-taken={taken || undefined}
                  data-today={date === now || undefined}
                  aria-pressed={date === value}
                  disabled={taken || date > now}
                  title={taken ? "Already noted" : undefined}
                  aria-label={`${longDate(date)}${taken ? ", already noted" : ""}`}
                  onClick={() => {
                    onChange(date);
                    setOpen(false);
                  }}
                >
                  {Number(date.slice(8))}
                </button>
              );
            })}
          </div>
          <p className="abh-daypick__key">
            <i aria-hidden="true" /> Already noted, so it can’t be picked
          </p>
        </div>
      )}
    </div>
  );
}

function EntryForm({
  id,
  initial,
  onCancel,
  onSaved,
  entryOn,
  onOpen,
}: {
  id: string | null;
  initial: EntryInput;
  onCancel: () => void;
  onSaved: (e: Entry) => void;
  /** The entry already noted on a day, if any. */
  entryOn: (date: string) => Entry | undefined;
  onOpen: (e: Entry) => void;
}) {
  const [d, setD] = useState<EntryInput>({ ...blank(), ...initial });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ref = useRef<HTMLFormElement>(null);
  const set = <K extends keyof EntryInput>(k: K, v: EntryInput[K]) => setD((p) => ({ ...p, [k]: v }));
  /** Another entry on the chosen day: the journal keeps one a day. */
  const other = entryOn(d.date);
  const clash = other && other.id !== id ? other : undefined;
  /** Days that already have an entry, apart from the one being edited. */
  const isTaken = (date: string) => {
    const e = entryOn(date);
    return !!e && e.id !== id;
  };
  const dayPicked = useRef(false);
  // A new entry opened on a day that turns out to be noted (say, from the metronome) moves to a free day.
  const clashDay = clash?.date;
  useEffect(() => {
    if (id || !clashDay || dayPicked.current) return;
    let day = today();
    for (let i = 0; i < 400 && entryOn(day); i++) day = shift(day, -1);
    setD((p) => ({ ...p, date: day }));
  }, [id, clashDay, entryOn]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    el.querySelector<HTMLTextAreaElement>("textarea")?.focus({ preventScroll: true });
  }, []);

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError("");
    if (clash) return;
    if (!d.feel) {
      setError("Choose how your practice went.");
      ref.current?.querySelector<HTMLButtonElement>("[aria-labelledby='abh-feel'] button")?.focus();
      return;
    }
    setBusy(true);
    try {
      onSaved(id ? await abhyas.save(id, d) : await abhyas.add(d));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <form ref={ref} className="abh-form" onSubmit={submit}>
      <div className="abh-form__head">
        <h2 className="display">{id ? "Edit entry" : "Add practice"}</h2>
        <button type="button" className="abh-form__close" onClick={onCancel} aria-label="Close without saving">
          ×
        </button>
      </div>

      <div className="abh-form__row">
        <div className="field" style={{ flex: "1 1 220px" }}>
          <span id="abh-day">Day</span>
          <DayPicker
            value={d.date}
            isTaken={isTaken}
            onChange={(date) => {
              dayPicked.current = true;
              set("date", date);
            }}
          />
        </div>
        <div className="field" style={{ flex: "3 1 320px" }}>
          <span id="abh-min">Minutes practised</span>
          <div className="abh-form__mins" role="group" aria-labelledby="abh-min">
            {MINUTES.map((m) => (
              <button key={m} type="button" className="chip" aria-pressed={d.minutes === m} onClick={() => set("minutes", m)}>
                {duration(m)}
              </button>
            ))}
            <input type="number" inputMode="numeric" min={1} max={600} value={d.minutes || ""} onChange={(e) => set("minutes", Number(e.target.value))} aria-label="Minutes" className="abh-form__num" required />
          </div>
        </div>
      </div>
      {clash && (
        <div className="abh-clash" role="alert">
          <span>
            You’ve already noted practice for <b>{longDate(clash.date)}</b> ({duration(clash.minutes)}). Each day has one entry, so add to that one
            instead, or pick another day.
          </span>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => onOpen(clash)}>
            Edit that entry
          </button>
        </div>
      )}

      <label className="field">
        What did you practise today?
        <textarea
          rows={5}
          maxLength={4000}
          value={d.notes}
          required
          placeholder="e.g. Warm-up, footwork in three speeds, then the first half of my new piece. Corrections from my teacher: keep the arms higher."
          onChange={(e) => set("notes", e.target.value)}
        />
      </label>

      <div className="field">
        <span id="abh-feel">How did it go?</span>
        <div className="abh-form__chips" role="group" aria-labelledby="abh-feel">
          {FEELINGS.map((f, i) => (
            <button key={f} type="button" className="chip" aria-pressed={d.feel === i + 1} onClick={() => set("feel", i + 1)}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        Next time, work on
        <textarea rows={2} maxLength={1000} required value={d.next} placeholder="e.g. Practise the ending slowly, then at full speed" onChange={(e) => set("next", e.target.value)} />
      </label>

      {error && (
        <p role="alert" style={{ color: "var(--rose-deep)", fontWeight: 600 }}>
          {error}
        </p>
      )}
      <div className="abh-form__foot">
        <button type="submit" className="btn btn--primary" disabled={busy || !!clash}>
          {busy ? "Saving…" : id ? "Save changes" : "Save entry"}
        </button>
        <button type="button" className="btn btn--outline" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>

  );
}

/** Asks before an entry is deleted, showing which one. */
function ConfirmDelete({ entry, onClose, onDeleted }: { entry: Entry; onClose: () => void; onDeleted: (id: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const del = async () => {
    setDeleting(true);
    setError("");
    try {
      await abhyas.remove(entry.id);
      onDeleted(entry.id);
    } catch (e) {
      setError((e as Error).message);
      setDeleting(false);
    }
  };

  return (
    <dialog
      ref={ref}
      className="abh-confirm"
      aria-labelledby="abh-confirm-title"
      aria-describedby="abh-confirm-text"
      onClose={onClose}
      onCancel={(e) => deleting && e.preventDefault()}
      // A click on the dimmed backdrop closes it, as Esc does.
      onClick={(e) => !deleting && e.target === e.currentTarget && ref.current?.close()}
    >
      <div className="abh-confirm__box">
        <span className="abh-confirm__icon" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
          </svg>
        </span>
        <h2 id="abh-confirm-title" className="display">
          Delete this entry?
        </h2>
        <div className="abh-confirm__entry">
          <strong>
            {longDate(entry.date)} · {duration(entry.minutes)}
          </strong>
          {entry.notes && <span>{entry.notes.length > 140 ? `${entry.notes.slice(0, 137).trimEnd()}…` : entry.notes}</span>}
        </div>
        <p id="abh-confirm-text" className="muted">
          It will be removed from your journal, your streak and your totals. This can’t be undone.
        </p>
        {error && (
          <p role="alert" style={{ color: "var(--rose-deep)", fontWeight: 600 }}>
            {error}
          </p>
        )}
        <div className="abh-confirm__foot">
          <button type="button" className="btn btn--outline" onClick={() => ref.current?.close()} disabled={deleting} autoFocus>
            Keep it
          </button>
          <button type="button" className="btn abh-confirm__delete" onClick={del} disabled={deleting}>
            {deleting ? "Deleting…" : "Yes, delete it"}
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** A made-up entry, so visitors who aren't logged in can see what a journal looks like. */
function SamplePreview() {
  const sample = useMemo<Entry>(
    () => ({
      id: "sample",
      date: today(),
      minutes: 45,
      feel: 4,
      notes: "Warm-up and stretching, footwork in three speeds, then the first half of my new piece. The ending still feels rushed.",
      next: "Practise the ending slowly, then at full speed.",
      created: 0,
      updated: 0,
    }),
    [],
  );
  return (
    <div className="abh-sample" aria-label="An example entry">
      <span className="label">An example entry</span>
      <EntryCard e={sample} />
    </div>
  );
}
