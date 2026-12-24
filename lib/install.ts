import { track } from "@/lib/analytics";

/**
 * Installing the site as an app on a phone or computer: which way this browser can do it, and whether it's done.
 * Browser only. The pop-up is components/InstallApp.tsx.
 */

/** Chrome and Edge, and Samsung Internet on Android, send this when the site can be installed and isn't yet. */
export type InstallPromptEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

declare global {
  interface Window {
    /** Kept by the script in components/InstallApp.tsx, as the event can come before React starts. */
    __installPrompt?: InstallPromptEvent;
  }
}

/** Sent on window when __installPrompt changes. */
export const PROMPT_EVENT = "navaras:installprompt";

/**
 * prompt: a button opens the browser's own install box.
 * ios / android-menu: the visitor adds it from the browser's menu, so they get the steps.
 * in-app: Instagram's or Facebook's built-in browser, which can't install; the site must be opened in the real one.
 */
export type InstallWay = "prompt" | "ios" | "android-menu" | "in-app";

const INSTALLED = "navaras:installed";
const COUNTED = "navaras:install-counted";
const SNOOZED = "navaras:install-snoozed-until";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

// Storage throws when the visitor has blocked it.
const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
};

export const markInstalled = () => write(INSTALLED, "1");
export const snooze = () => write(SNOOZED, String(Date.now() + SNOOZE_MS));
export const isSnoozed = () => Number(read(SNOOZED)) > Date.now();

/** Opened from the home screen, not in a browser tab. */
export const inApp = () => matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isAndroid = () => /Android/i.test(navigator.userAgent);
// An iPad calls itself a Mac, but no Mac has a touch screen.
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const onComputer = () => !isAndroid() && !isIos();

/**
 * Counts an install in Analytics as pwa_install, once per device. Called when the browser reports the
 * install, and when the app is opened: an iPhone reports nothing, so its first opening is what counts.
 */
export function countInstall() {
  if (read(COUNTED)) return;
  write(COUNTED, "1");
  // With storage blocked every opening would count again, so none does.
  if (!read(COUNTED)) return;
  void track("pwa_install", { platform: isAndroid() ? "android" : isIos() ? "ios" : "computer" });
}

/** How this visitor can install the app; null when they have it or their browser can't. */
export function installWay(): InstallWay | null {
  if (inApp()) return null;
  const ua = navigator.userAgent;
  const android = isAndroid();
  const ios = isIos();

  if (window.__installPrompt) {
    // Only sent while the app isn't on this device, so an earlier install has since been removed.
    write(INSTALLED, null);
    return "prompt";
  }
  // On a computer only the browsers that send the event can install it from a button.
  if (read(INSTALLED) || onComputer()) return null;
  if (/Instagram|FBAN|FBAV|FB_IAB|\bLine\/|GSA\//.test(ua) || (android ? /; wv\)/.test(ua) : !/Safari\//.test(ua))) return "in-app";
  if (ios) return "ios";
  // Firefox never sends the event. In the others, no event means the app is already installed (or can't be).
  return /Firefox\//.test(ua) ? "android-menu" : null;
}
