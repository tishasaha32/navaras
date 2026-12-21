
import { adminAuth, firebaseEnabled, firestore } from "@/lib/firebase-admin";
import { MAX_ENTRIES, cleanEntry, type Entry } from "@/lib/learner/journal";

/**
 * Abhyas entries live at learners/{uid}/abhyas/{id}. Only this server reads and writes them (with the
 * service account), after checking the learner's Firebase ID token, so the security rules need no change.
 */
const entries = (uid: string) => firestore().collection("learners").doc(uid).collection("abhyas");

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

/** The learner's id from the "Authorization: Bearer <ID token>" header, or a response to send back. */
export async function learnerId(req: Request): Promise<string | Response> {
  if (!firebaseEnabled) return json({ error: "Saving is not set up here." }, 503);
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return json({ error: "Please log in." }, 401);
  try {
    return (await adminAuth().verifyIdToken(token)).uid;
  } catch {
    return json({ error: "Please log in again." }, 401);
  }
}

export async function list(uid: string): Promise<Entry[]> {
  const snap = await entries(uid).orderBy("date", "desc").limit(MAX_ENTRIES).get();
  return snap.docs.map((d) => ({ ...(d.data() as Omit<Entry, "id">), id: d.id }));
}

/** The journal keeps one entry a day. */
export const ONE_A_DAY = "You’ve already noted practice for this day. Edit that entry instead.";

/** Whether another entry already has this day. */
async function dayTaken(uid: string, date: string, except?: string) {
  const snap = await entries(uid).where("date", "==", date).limit(2).get();
  return snap.docs.some((d) => d.id !== except);
}

export async function create(uid: string, raw: unknown): Promise<Entry | string> {
  const input = cleanEntry(raw);
  if (typeof input === "string") return input;
  if (await dayTaken(uid, input.date)) return ONE_A_DAY;
  const count = (await entries(uid).count().get()).data().count;
  if (count >= MAX_ENTRIES) return "Your journal is full. Delete some old entries to add new ones.";
  const now = Date.now();
  const ref = await entries(uid).add({ ...input, created: now, updated: now });
  return { ...input, id: ref.id, created: now, updated: now };
}

export async function update(uid: string, id: string, raw: unknown): Promise<Entry | string | null> {
  const input = cleanEntry(raw);
  if (typeof input === "string") return input;
  const ref = entries(uid).doc(id);
  const snap = await ref.get();
  if (!snap.exists) return null;
  if (await dayTaken(uid, input.date, id)) return ONE_A_DAY;
  const now = Date.now();
  await ref.update({ ...input, updated: now });
  return { ...input, id, created: (snap.data() as Entry).created, updated: now };
}

export async function remove(uid: string, id: string) {
  await entries(uid).doc(id).delete();
}

/** Ids are Firestore's own 20-character ones. */
export const validId = (id: string) => /^[A-Za-z0-9]{1,40}$/.test(id);

