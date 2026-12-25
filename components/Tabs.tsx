"use client";

import { createContext, useId, useRef, useState } from "react";

/** Lets what is inside the tabs hold them still: a playing metronome locks them until it is stopped. */
export const TabsLock = createContext<((locked: boolean) => void) | null>(null);

/**
 * Tabs of any content, added in the lesson editor. Every panel stays mounted (just hidden), so
 * choices made inside one, like a metronome's tāla, survive switching tabs. The same pill tabs
 * serve the Hub lessons and the metronome page.
 */
export default function Tabs({ tabs, id: givenId }: { tabs: { title: string; content: React.ReactNode }[]; id?: string }) {
  const [active, setActive] = useState(0);
  const [locked, setLocked] = useState(false);
  // A given id (from the lesson text) is the same on the server and in the browser; useId is the fallback.
  const fallbackId = useId();
  const id = givenId ?? fallbackId;
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (i: number) => {
    const next = (i + tabs.length) % tabs.length;
    setActive(next);
    buttons.current[next]?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (locked) return;
    const keys: Record<string, number> = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: tabs.length - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    select(keys[e.key]);
  };

  return (
    <div className="tabs">
      <div
        className="tabs__list"
        role="tablist"
        onKeyDown={onKeyDown}
        // A mouse wheel turns the row sideways when it has more tabs than fit.
        onWheel={(e) => {
          const list = e.currentTarget;
          if (list.scrollWidth <= list.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
          // At either end, the page scrolls as usual.
          const atEnd = e.deltaY > 0 ? list.scrollLeft + list.clientWidth >= list.scrollWidth - 1 : list.scrollLeft <= 0;
          if (atEnd) return;
          list.scrollLeft += e.deltaY;
        }}
      >
        {tabs.map((t, i) => (
          <button
            key={i}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-controls={`${id}-panel-${i}`}
            aria-selected={i === active}
            tabIndex={i === active ? 0 : -1}
            className="tabs__tab"
            disabled={locked && i !== active}
            onClick={(e) => {
              setActive(i);
              // A tab that is partly out of view slides into view.
              e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
            }}
          >
            {t.title || `Tab ${i + 1}`}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={i} role="tabpanel" id={`${id}-panel-${i}`} aria-labelledby={`${id}-tab-${i}`} className="tabs__panel" hidden={i !== active}>
          <TabsLock.Provider value={setLocked}>{t.content}</TabsLock.Provider>
        </div>
      ))}
    </div>
  );
}
