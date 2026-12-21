"use client";

import { useEffect, useRef, useState } from "react";

/** More slides than this and the dots become one sliding row of this many, with a count beside them. */
const WINDOW = 7;
/** Width of one dot's button, matching .carousel__dot in app/globals.css. */
const DOT = 22;

/** Slides in a scroll-snapping track, so they swipe on touch screens without any script. */
export default function Carousel({ slides, ratio }: { slides: React.ReactNode[]; ratio?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: i * el.clientWidth, behavior: reduced ? "auto" : "smooth" });
  };

  // A slide with more text below what shows gets a soft fade at its foot, so readers know to scroll it.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const items = [...el.children] as HTMLElement[];
    const check = (s: HTMLElement) => {
      s.toggleAttribute("data-more", s.scrollHeight - s.clientHeight - s.scrollTop > 6);
    };
    const onScroll = (e: Event) => check(e.currentTarget as HTMLElement);
    const sizes = new ResizeObserver(() => items.forEach(check));
    items.forEach((s) => {
      s.addEventListener("scroll", onScroll, { passive: true });
      sizes.observe(s);
      // Pictures arriving change the height too.
      s.querySelectorAll("img").forEach((img) => img.addEventListener("load", () => check(s)));
    });
    items.forEach(check);
    return () => {
      sizes.disconnect();
      items.forEach((s) => s.removeEventListener("scroll", onScroll));
    };
  }, [slides.length]);

  const many = slides.length > WINDOW;
  // The run of dots in view keeps the current one in the middle, except near either end.
  const first = many ? Math.min(Math.max(index - Math.floor(WINDOW / 2), 0), slides.length - WINDOW) : 0;
  const last = first + WINDOW - 1;

  return (
    <div className="carousel" data-ratio={ratio} role="group" aria-roledescription="carousel" aria-label="Carousel">
      <div
        ref={track}
        className="carousel__track"
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {slides.map((slide, i) => (
          <div key={i} className="carousel__slide" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`}>
            {slide}
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="carousel__nav">
          <button type="button" className="carousel__arrow" aria-label="Previous slide" disabled={index === 0} onClick={() => go(index - 1)}>
            ←
          </button>
          <div className="carousel__middle">
            <div className={many ? "carousel__dots carousel__dots--window" : "carousel__dots"} style={many ? { width: WINDOW * DOT } : undefined}>
              <div className="carousel__dots-row" style={many ? { transform: `translateX(${-first * DOT}px)` } : undefined}>
                {slides.map((_, i) => {
                  // Dots at the edge of the run shrink when more lie beyond them.
                  const edge = many && ((i === first && first > 0) || (i === last && last < slides.length - 1));
                  const outside = many && (i < first || i > last);
                  return (
                    <button
                      key={i}
                      type="button"
                      className="carousel__dot"
                      data-edge={edge || undefined}
                      tabIndex={outside ? -1 : undefined}
                      aria-hidden={outside || undefined}
                      aria-label={`Go to slide ${i + 1}`}
                      aria-current={i === index ? "true" : undefined}
                      onClick={() => go(i)}
                    />
                  );
                })}
              </div>
            </div>
            {many && (
              <span className="carousel__count" aria-live="polite">
                {index + 1} / {slides.length}
              </span>
            )}
          </div>
          <button type="button" className="carousel__arrow" aria-label="Next slide" disabled={index === slides.length - 1} onClick={() => go(index + 1)}>
            →
          </button>
        </div>
      )}
    </div>
  );
}
