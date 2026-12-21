import { json, learnerId, remove, update, validId } from "@/lib/learner/abhyas-store";

type Params = { params: Promise<{ id: string }> };

/** Changes an entry. */
export async function PUT(req: Request, { params }: Params) {
  const { id } = await params;
  const uid = await learnerId(req);
  if (uid instanceof Response) return uid;
  if (!validId(id)) return json({ error: "That entry wasn't found." }, 404);
  try {
    const out = await update(uid, id, await req.json().catch(() => null));
    if (out === null) return json({ error: "That entry wasn't found." }, 404);
    return typeof out === "string" ? json({ error: out }, 400) : json({ entry: out });
  } catch (e) {
    console.error(e);
    return json({ error: "That change couldn't be saved. Please try again." }, 500);
  }
}

/** Deletes an entry. */
export async function DELETE(req: Request, { params }: Params) {
  const { id } = await params;
  const uid = await learnerId(req);
  if (uid instanceof Response) return uid;
  if (!validId(id)) return json({ ok: true });
  try {
    await remove(uid, id);
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: "That entry couldn't be deleted. Please try again." }, 500);
  }
}
