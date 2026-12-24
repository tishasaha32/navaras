"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { HUB_PATH } from "@/lib/content/hub";
import { PROMPT_EVENT, countInstall, inApp, installWay, isSnoozed, markInstalled, onComputer, snooze, type InstallWay } from "@/lib/install";

/** Sent on window by the footer's button to open the pop-up. */
const OPEN_EVENT = "navaras:install-open";
/** Sent on window once the app is installed, so the footer's button goes too. */
const DONE_EVENT = "navaras:install-done";

/** How long someone looks at the site, over all its pages, before the pop-up offers itself. */
const WAIT_SECONDS = 25;
/** Chrome on Android makes its offer while someone is tapping or scrolling: a tap meant for the page mustn't close the pop-up. */
const SETTLE_MS = 1000;
const SEEN_KEY = "navaras:install-seconds";

/** The opening or a page change playing, practising, watching, typing, or something already open: the pop-up waits. */
function busy() {
  if (document.querySelector("html[data-intro], html[data-moving], dialog[open], .practice-pop, .metronome__play[aria-pressed='true'], [aria-expanded='true']")) return true;
  if (document.activeElement?.matches("input, textarea, select, iframe, [contenteditable='true']")) return true;
  return [...document.querySelectorAll<HTMLMediaElement>("audio, video")].some((m) => !m.paused && !m.muted);
}

/** Keeps the browser's install event; it can come before React starts, so this is a plain script. */
const KEEP_PROMPT = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__installPrompt=e;dispatchEvent(new Event("${PROMPT_EVENT}"))})`;

/** Offers visitors Navaras as an app on their phone or computer (lib/install.ts decides who can). */
export default function InstallApp() {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const openedAt = useRef(0);
  const [way, setWay] = useState<InstallWay | null>(null);
  const [computer, setComputer] = useState(false);
  const onLogin = usePathname() === `${HUB_PATH}/login`;

  useEffect(() => {
    // Not in development: the offline page would hide a stopped dev server.
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    if (inApp()) countInstall();
    const open = () => {
      const now = installWay();
      if (!now || dialog.current?.open) return;
      setWay(now);
      setComputer(onComputer());
      dialog.current?.showModal();
      openedAt.current = Date.now();
    };
    const installed = () => {
      markInstalled();
      countInstall();
      window.__installPrompt = undefined;
      dialog.current?.close();
      window.dispatchEvent(new Event(DONE_EVENT));
    };
    window.addEventListener(OPEN_EVENT, open);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener(OPEN_EVENT, open);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  useEffect(() => {
    if (onLogin) return;
    let seconds = 0;
    try {
      seconds = Number(sessionStorage.getItem(SEEN_KEY)) || 0;
    } catch {}
    const timer = setInterval(() => {
      if (document.hidden) return;
      seconds += 1;
      try {
        sessionStorage.setItem(SEEN_KEY, String(seconds));
      } catch {}
      if (seconds < WAIT_SECONDS || isSnoozed() || busy()) return;
      window.dispatchEvent(new Event(OPEN_EVENT));
    }, 1000);
    return () => clearInterval(timer);
  }, [onLogin]);

  const close = () => dialog.current?.close();

  const install = async () => {
    const event = window.__installPrompt;
    if (!event) return close();
    // The browser lets each event be used once; it sends a new one if the app can still be installed.
    window.__installPrompt = undefined;
    close();
    try {
      await event.prompt();
    } catch {}
    window.dispatchEvent(new Event(PROMPT_EVENT));
  };

  const added = () => {
    markInstalled();
    window.dispatchEvent(new Event(DONE_EVENT));
    close();
  };

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: KEEP_PROMPT }} />
      <dialog
        ref={dialog}
        className="install-pop"
        aria-labelledby={titleId}
        // However it closes, it stays away for a while.
        onClose={snooze}
        // A tap on the dimmed page behind it.
        onClick={(e) => e.target === e.currentTarget && Date.now() - openedAt.current > SETTLE_MS && close()}
      >
        <div className="install-pop__card">
          <button type="button" className="practice-pop__close" aria-label="Close" onClick={close}>
            ×
          </button>
          <div className="install-pop__head">
            <img src="/icons/maskable-192.png" alt="" width={68} height={68} className="install-pop__icon" />
            <div>
              <p className="practice-pop__kicker">Get the app</p>
              <h2 id={titleId} className="practice-pop__title">
                Add Navaras to your {computer ? "computer" : "phone"}
              </h2>
            </div>
          </div>
          <p className="practice-pop__text">The metronome, the Hub and your practice journal, {computer ? "in a window of their own, one click away" : "one tap away on your home screen"}. It’s free and takes almost no space.</p>
          {way && <Steps way={way} />}
          <div className="practice-pop__actions">
            {way === "prompt" ? (
              <button type="button" className="btn btn--primary btn--sm" onClick={() => void install()}>
                Install app
              </button>
            ) : (
              way !== "in-app" && (
                <button type="button" className="btn btn--primary btn--sm" onClick={added}>
                  I’ve added it
                </button>
              )
            )}
            <button type="button" className="btn btn--outline btn--sm" onClick={close}>
              Not now
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

function Steps({ way }: { way: InstallWay }) {
  if (way === "prompt") return null;
  const steps: Record<Exclude<InstallWay, "prompt">, ReactNode[]> = {
    ios: [
      <>
        Tap <b>Share</b> <ShareIcon /> in your browser. If you don’t see it, tap <b>•••</b> first.
      </>,
      <>
        Scroll down and tap <b>Add to Home Screen</b>.
      </>,
      <>
        Tap <b>Add</b>.
      </>,
    ],
    "android-menu": [
      <>
        Tap the browser’s menu <b>⋮</b>.
      </>,
      <>
        Tap <b>Install</b> or <b>Add to Home screen</b>.
      </>,
    ],
    "in-app": [
      <>
        Tap the <b>•••</b> or <b>⋮</b> menu on this screen.
      </>,
      <>
        Choose <b>Open in browser</b>, then add Navaras from there.
      </>,
    ],
  };
  return (
    <ol className="install-pop__steps">
      {steps[way].map((step, i) => (
        <li key={i}>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}

function ShareIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2" />
    </svg>
  );
}

/** The footer's way back to the pop-up after "Not now". Only there while the app can be installed. */
export function InstallButton() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const check = () => setShow(installWay() !== null);
    check();
    const events = [PROMPT_EVENT, DONE_EVENT];
    events.forEach((e) => window.addEventListener(e, check));
    return () => events.forEach((e) => window.removeEventListener(e, check));
  }, []);
  if (!show) return null;
  return (
    <button type="button" className="btn btn--saffron btn--sm install-btn" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      Get the app
    </button>
  );
}
