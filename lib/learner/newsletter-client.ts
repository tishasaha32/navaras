import { auth } from "@/lib/firebase";

/** Whether the login page's newsletter box starts ticked for someone who hasn't chosen before. */
const TICKED_BY_DEFAULT = true;

/** Set on this device when the box was left unticked, so it starts that way next time. */
const DECLINED = "navaras:newsletter-declined";

export function newsletterStart(): boolean {
  try {
    if (localStorage.getItem(DECLINED)) return false;
  } catch {}
  return TICKED_BY_DEFAULT;
}

/**
 * Saves the choice for whoever has just logged in. `chosen` says they pressed the box themselves,
 * rather than leaving it as it was. A failure is only logged: it must never get in the way of logging in.
 */
export async function saveNewsletterChoice(subscribe: boolean, chosen: boolean) {
  try {
    if (subscribe) localStorage.removeItem(DECLINED);
    else localStorage.setItem(DECLINED, "1");
  } catch {}
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) return;
    const res = await fetch("/api/newsletter", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ subscribe, chosen }),
    });
    if (!res.ok) throw new Error(`Newsletter choice not saved (${res.status}).`);
  } catch (e) {
    console.error(e);
  }
}
