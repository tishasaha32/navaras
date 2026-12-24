"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** A page that isn't there by now gets the bar across the top. */
const SLOW_MS = 220;
/** The click led nowhere (cancelled, or a download): the page comes back. */
const GIVE_UP_MS = 12000;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Phones slide further, as apps do. */
const distance = () => (window.innerWidth <= 900 ? Math.round(window.innerWidth * 0.28) : 72);
const depth = (path: string) => path.split("/").filter(Boolean).length;
const pageParts = () => [...document.querySelectorAll<HTMLElement>("main, .site-footer")];

/**
 * Moves between pages the way an app does: the old page slides off as soon as a link is pressed and
 * the new one slides in from the other side, under a header that stays put. Going up a level, or
 * back in the browser, runs the other way. Only the page's own address counts: tabs and filters
 * kept in ?… or #… don't move anything.
 */
export default function PageTransitions() {
  const pathname = usePathname();
  const last = useRef(pathname);
  const running = useRef<Animation[]>([]);
  const back = useRef(false);
  const timers = useRef<number[]>([]);
  const [slow, setSlow] = useState(false);

  // The page being left.
  useEffect(() => {
    const reset = () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      running.current.forEach((a) => a.cancel());
      running.current = [];
      setSlow(false);
    };

    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      if (!link?.href || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      const to = new URL(link.href);
      if (to.origin !== location.origin || to.pathname === location.pathname) return;

      reset();
      back.current = depth(to.pathname) < depth(location.pathname);
      timers.current = [window.setTimeout(() => setSlow(true), SLOW_MS), window.setTimeout(reset, GIVE_UP_MS)];
      if (calm()) return;
      const x = (back.current ? 1 : -1) * distance() * 0.5;
      document.documentElement.dataset.moving = "";
      running.current = pageParts().map((el) =>
        el.animate([{ opacity: 1, transform: "none" }, { opacity: 0.25, transform: `translateX(${x}px)` }], {
          duration: 200,
          easing: "ease-in",
          fill: "forwards",
        }),
      );
    };
    const onPop = () => {
      back.current = true;
    };
    // Back to a page the browser kept as it was left, halfway off.
    const onShow = (e: PageTransitionEvent) => e.persisted && reset();

    // Capture: links handle their own clicks, and some close menus as they do.
    window.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    window.addEventListener("pageshow", onShow);
    return () => {
      reset();
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);

  // The page arriving, before it is first painted.
  useLayoutEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    running.current.forEach((a) => a.cancel());
    running.current = [];
    setSlow(false);
    const from = (back.current ? -1 : 1) * distance();
    back.current = false;
    const root = document.documentElement;
    if (calm()) return;

    root.dataset.moving = "";
    const enter = pageParts().map((el) =>
      el.animate([{ opacity: 0, transform: `translateX(${from}px)` }, { opacity: 1, offset: 0.6 }, { opacity: 1, transform: "none" }], {
        duration: 460,
        easing: EASE,
      }),
    );
    running.current = enter;
    Promise.all(enter.map((a) => a.finished)).then(
      () => running.current === enter && delete root.dataset.moving,
      () => {},
    );

    // When only the grey shapes are here yet, the real page fades in over them once it comes.
    const main = document.querySelector("main");
    if (!main?.querySelector(".page-skel")) return;
    const watch = new MutationObserver(() => {
      if (main.querySelector(".page-skel")) return;
      watch.disconnect();
      main.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 320, easing: "ease-out" });
    });
    watch.observe(main, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [pathname]);

  return <div className="page-progress" data-on={slow || undefined} aria-hidden="true" />;
}
