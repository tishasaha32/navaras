import { create, json, learnerId, list } from "@/lib/learner/abhyas-store";

export const dynamic = "force-dynamic";

/** The learner's whole journal, newest first. */
export async function GET(req: Request) {
  const uid = await learnerId(req);
  if (uid instanceof Response) return uid;
  try {
    return json({ entries: await list(uid) });
  } catch (e) {
    console.error(e);
    return json({ error: "Your journal couldn't be loaded. Please try again." }, 500);
  }
}

/** Adds an entry. */
export async function POST(req: Request) {
  const uid = await learnerId(req);
  if (uid instanceof Response) return uid;
  try {
    const out = await create(uid, await req.json().catch(() => null));
    return typeof out === "string" ? json({ error: out }, 400) : json({ entry: out }, 201);
  } catch (e) {
    console.error(e);
    return json({ error: "That entry couldn't be saved. Please try again." }, 500);
  }
}
