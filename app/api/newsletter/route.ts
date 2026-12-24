import { setSubscription } from "@/lib/content/subscribers";
import { adminAuth } from "@/lib/firebase-admin";
import { json, learnerId } from "@/lib/learner/abhyas-store";

export const dynamic = "force-dynamic";

/** Saves the newsletter choice made on the login page, for the address of the account that logged in. */
export async function POST(req: Request) {
  const uid = await learnerId(req);
  if (uid instanceof Response) return uid;
  const body = (await req.json().catch(() => null)) as { subscribe?: unknown; chosen?: unknown } | null;
  if (typeof body?.subscribe !== "boolean") return json({ error: "Say whether to subscribe." }, 400);
  try {
    const { email } = await adminAuth().getUser(uid);
    if (!email) return json({ subscribed: false });
    return json({ subscribed: await setSubscription(email, body.subscribe, body.chosen === true) });
  } catch (e) {
    console.error("Saving the newsletter choice failed", e);
    return json({ error: "Your newsletter choice couldn't be saved." }, 500);
  }
}
