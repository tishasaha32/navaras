/** Google Analytics, through Firebase. Browser only. Firebase is loaded on demand so it stays out of the pages' main bundle. */

let starting: Promise<void> | undefined;

/** Starts Analytics, which counts page views by itself. Safe to call more than once. */
export const startAnalytics = () =>
  (starting ??= (async () => {
    const [{ app }, { getAnalytics, isSupported }] = await Promise.all([import("@/lib/firebase"), import("firebase/analytics")]);
    if (await isSupported()) getAnalytics(app);
  })());

/** Records something a visitor did. Never throws: a blocked or failed count must not break the page. */
export async function track(event: string, details: Record<string, string>) {
  try {
    await startAnalytics();
    const [{ app }, { getAnalytics, isSupported, logEvent }] = await Promise.all([import("@/lib/firebase"), import("firebase/analytics")]);
    if (await isSupported()) logEvent(getAnalytics(app), event, details);
  } catch {}
}
