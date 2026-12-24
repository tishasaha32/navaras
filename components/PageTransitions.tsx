"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { HUB_PATH } from "@/lib/content/hub";
import PageSkeleton from "./PageSkeleton";

/** Quick off the mark, long to settle: how a phone moves its screens. */
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const SLIDE_MS = 460;
/** A page that isn't here by now shows its shapes instead. Below what a finger notices as a delay. */
const WAIT_MS = 140;
/** The click led nowhere: the old page comes back. */
const GIVE_UP_MS = 15000;
/** Addresses that aren't pages of the site, or have their own way of opening. */
const NOT_A_PAGE = /^\/(admin|api|images|uploads|videos|og|coming-soon)(\/|$)|\.\w+$/;

type Way = "forward" | "back";

const root = () => document.documentElement;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = () => window.innerWidth <= 900;
/** How far a page moves, as a part of the screen: a phone's goes a long way, a computer's only a little. */
const reach = (onPhone: number, onComputer: number) => window.innerWidth * (phone() ? onPhone : onComputer);
const depth = (path: string) => path.split("/").filter(Boolean).length;
const pageParts = () => [...document.querySelectorAll<HTMLElement>("main, .site-footer")];

/** Where a page sits along the top menu, left to right: home first, pages that aren't in it after the rest, login last. */
function menuPlace(path: string) {
  if (path === "/") return -1;
  if (path === `${HUB_PATH}/login`) return 1000;
  const menu = menuPages();
  // A lesson belongs to the Hub's link, but My learning, whose address also starts with the Hub's, has its own.
  const under = menu.filter((m) => path === m || path.startsWith(`${m}/`)).sort((a, b) => b.length - a.length)[0];
  return under ? menu.indexOf(under) : 500;
}
const menuPages = () => [...document.querySelectorAll<HTMLAnchorElement>(".nav-links > a:not(.btn)")].map((a) => a.pathname);

/**
 * Which side the next page comes from. Between pages of the top menu it is the side its link is on:
 * from the right (forward) for one further right, from the left (back) for one further left.
 * Elsewhere, up a level or to an earlier chapter is back, and everything else is forward.
 */
function wayTo(from: string, to: string, byMenu: boolean): Way {
  const menu = ["/", ...menuPages()];
  if (byMenu || (menu.includes(from) && menu.includes(to))) {
    const [a, b] = [menuPlace(from), menuPlace(to)];
    if (a !== b) return b < a ? "back" : "forward";
  }
  const chapters = [...document.querySelectorAll<HTMLAnchorElement>("main .reader-aside a")].map((a) => a.pathname);
  const [a, b] = [chapters.indexOf(from), chapters.indexOf(to)];
  if (a >= 0 && b >= 0) return b < a ? "back" : "forward";
  return depth(to) < depth(from) ? "back" : "forward";
}

/**
 * Moves between pages the way an app does. The new page pushes the old one aside under a header that
 * stays put (a view transition, styled in app/globals.css); a section's picture grows from its card
 * into its page. If the page isn't here at once, its shapes slide in instead and the page fades in
 * over them. Browsers without view transitions slide one page out, then the other in.
 *
 * Only the page's own address counts: tabs and filters kept in ?… or #… don't move anything.
 */
export default function PageTransitions() {
  const pathname = usePathname();
  const router = useRouter();
  /** The page whose shapes are showing. */
  const [waiting, setWaiting] = useState<string | null>(null);
  const cover = useRef<HTMLDivElement>(null);

  const last = useRef(pathname);
  const way = useRef<Way>("forward");
  /** Set while a view transition holds the screen until the new page is in place. */
  const arrive = useRef<(() => void) | null>(null);
  const view = useRef<ViewTransition | null>(null);
  const moving = useRef<Animation[]>([]);
  const timers = useRef<number[]>([]);
  /** The phone's own swipe back has already moved the page. */
  const swiped = useRef(false);

  useEffect(() => {
    const settle = () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      moving.current.forEach((a) => a.cancel());
      moving.current = [];
      arrive.current?.();
      arrive.current = null;
      delete root().dataset.moving;
      setWaiting(null);
    };

    const leave = (x: number) => {
      root().dataset.moving = "";
      moving.current = pageParts().map((el) =>
        el.animate([{}, { opacity: 0.25, transform: `translateX(${x}px)` }], { duration: 240, easing: "ease-in", fill: "forwards" }),
      );
    };

    /** The page is taking its time: its shapes slide in over the old page. */
    const showShapes = (path: string) => {
      const release = arrive.current;
      arrive.current = null;
      flushSync(() => setWaiting(path));
      view.current?.skipTransition();
      release?.();
      if (calm()) return;
      const sign = way.current === "back" ? -1 : 1;
      cover.current?.animate([{ transform: `translateX(${sign * (phone() ? 100 : 12)}%)`, opacity: phone() ? 1 : 0 }, { opacity: 1, offset: 0.3 }, { transform: "none", opacity: 1 }], {
        duration: SLIDE_MS,
        easing: EASE,
      });
      if (!moving.current.length) leave(-sign * reach(0.14, 0.04));
    };

    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      if (!link?.href || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      const to = new URL(link.href);
      if (to.origin !== location.origin || to.pathname === location.pathname || NOT_A_PAGE.test(to.pathname)) return;

      settle();
      way.current = wayTo(location.pathname, to.pathname, Boolean(link.closest(".site-header")));
      swiped.current = false;
      const startWaiting = () => {
        timers.current = [window.setTimeout(() => showShapes(to.pathname), WAIT_MS), window.setTimeout(settle, GIVE_UP_MS)];
      };
      if (calm()) return startWaiting();
      if (!document.startViewTransition) {
        startWaiting();
        leave((way.current === "back" ? 1 : -1) * reach(0.12, 0.04));
        return;
      }

      // The link's own click handler still runs (menus close); going there is left to us, as the
      // browser must have its picture of the old page before anything changes.
      e.preventDefault();
      root().dataset.nav = way.current;
      const picture = link.querySelector<HTMLElement>(".sec-tile__media");
      picture?.style.setProperty("view-transition-name", "section-picture");
      const arrived = new Promise<void>((done) => (arrive.current = done));
      const v = document.startViewTransition(() => {
        // Another link was pressed in the meantime.
        if (view.current !== v) return;
        startWaiting();
        router.push(to.pathname + to.search + to.hash);
        return arrived;
      });
      view.current = v;
      v.ready.catch(() => {});
      v.updateCallbackDone.catch(() => {});
      v.finished
        .catch(() => {})
        .finally(() => {
          picture?.style.removeProperty("view-transition-name");
          if (view.current !== v) return;
          view.current = null;
          delete root().dataset.nav;
        });
    };

    const onPop = (e: PopStateEvent) => {
      view.current?.skipTransition();
      // The browser's own back, except between pages of the menu, which keep their sides.
      const menu = ["/", ...menuPages()];
      const [from, to] = [last.current, location.pathname];
      way.current = menu.includes(from) && menu.includes(to) ? wayTo(from, to, true) : "back";
      swiped.current = Boolean(e.hasUAVisualTransition);
    };
    // Back to a page the browser kept as it was left, halfway off.
    const onShow = (e: PageTransitionEvent) => e.persisted && settle();

    // Capture: before the link's own handler, which would change the page at once.
    window.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop, true);
    window.addEventListener("pageshow", onShow);
    return () => {
      settle();
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop, true);
      window.removeEventListener("pageshow", onShow);
    };
  }, [router]);

  // The page arriving, before it is first painted.
  useLayoutEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    moving.current.forEach((a) => a.cancel());
    moving.current = [];
    delete root().dataset.moving;
    const from = way.current === "back" ? -1 : 1;
    way.current = "forward";

    // Its shapes are already in place: they fade to show it.
    const shapes = cover.current;
    if (shapes) {
      document.querySelector("main .page-skel")?.getAnimations().forEach((a) => a.finish());
      const fade = shapes.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm() ? 0 : 260, easing: "ease-out", fill: "forwards" });
      fade.finished.then(() => setWaiting(null)).catch(() => {});
      return;
    }

    // The browser takes its picture of the new page once this has run.
    if (arrive.current) {
      const picture = document.querySelector<HTMLElement>("main .sec-over__media");
      picture?.style.setProperty("view-transition-name", "section-picture");
      void view.current?.finished.catch(() => {}).finally(() => picture?.style.removeProperty("view-transition-name"));
      arrive.current();
      arrive.current = null;
      return;
    }

    if (calm() || swiped.current) return;
    root().dataset.moving = "";
    const x = from * reach(0.5, 0.1);
    const enter = pageParts().map((el) =>
      el.animate([{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, offset: 0.5 }, { opacity: 1, transform: "none" }], { duration: SLIDE_MS, easing: EASE }),
    );
    moving.current = enter;
    Promise.all(enter.map((a) => a.finished)).then(
      () => moving.current === enter && delete root().dataset.moving,
      () => {},
    );
  }, [pathname]);

  // Where the page itself holds shapes (while it learns who is logged in, say), what replaces them fades in.
  useEffect(() => {
    const main = document.querySelector("main");
    if (!main || calm()) return;
    let had = Boolean(main.querySelector(".page-skel"));
    const watch = new MutationObserver(() => {
      const has = Boolean(main.querySelector(".page-skel"));
      if (had && !has) main.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });
      had = has;
    });
    watch.observe(main, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [pathname]);

  return (
    <>
      <div className="page-progress" data-on={waiting ? "" : undefined} aria-hidden="true" />
      {waiting && (
        <div ref={cover} className="page-cover">
          <PageSkeleton path={waiting} />
        </div>
      )}
    </>
  );
}
